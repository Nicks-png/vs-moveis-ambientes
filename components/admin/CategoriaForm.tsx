"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import type { Ambiente, Categoria } from "@/lib/types";

type Props = {
  categoria?: Categoria;
  ambientes: Ambiente[];
};

function slugify(str: string) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

export function CategoriaForm({ categoria, ambientes }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const [nome, setNome] = useState(categoria?.nome ?? "");
  const [slug, setSlug] = useState(categoria?.slug ?? "");
  const [slugTocado, setSlugTocado] = useState(!!categoria);
  const [ambienteId, setAmbienteId] = useState(categoria?.ambiente_id ?? "");
  const [ordem, setOrdem] = useState(categoria?.ordem?.toString() ?? "0");

  function handleNomeChange(value: string) {
    setNome(value);
    if (!slugTocado) setSlug(slugify(value));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nome || !slug || !ambienteId) {
      toast.error("Preencha nome, slug e ambiente");
      return;
    }
    setLoading(true);
    const supabase = createClient();

    const payload = {
      id: categoria?.id ?? crypto.randomUUID(),
      nome,
      slug,
      ambiente_id: ambienteId,
      ordem: parseInt(ordem) || 0,
    };

    const { error } = await supabase.from("categorias").upsert(payload);

    if (error) {
      toast.error(
        error.code === "23505" ? "Já existe uma categoria com esse slug" : "Erro ao salvar categoria"
      );
      setLoading(false);
      return;
    }

    toast.success(categoria ? "Categoria atualizada!" : "Categoria criada!");
    router.push("/admin/categorias");
    router.refresh();
  }

  async function handleDelete() {
    if (!categoria) return;
    if (!confirm(`Excluir a categoria "${categoria.nome}"? Só funciona se não houver produtos nela.`)) return;

    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.from("categorias").delete().eq("id", categoria.id);

    if (error) {
      toast.error(
        error.code === "23503"
          ? "Não dá pra excluir: ainda existem produtos cadastrados nessa categoria"
          : "Erro ao excluir categoria"
      );
      setLoading(false);
      return;
    }

    toast.success("Categoria excluída!");
    router.push("/admin/categorias");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-md space-y-6">
      <div className="space-y-2">
        <Label>Nome da categoria *</Label>
        <Input value={nome} onChange={(e) => handleNomeChange(e.target.value)} required />
      </div>

      <div className="space-y-2">
        <Label>Slug (usado na URL) *</Label>
        <Input
          value={slug}
          onChange={(e) => {
            setSlugTocado(true);
            setSlug(e.target.value);
          }}
          required
        />
      </div>

      <div className="space-y-2">
        <Label>Ambiente *</Label>
        <Select value={ambienteId} onValueChange={(v) => v && setAmbienteId(v)}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Selecione o ambiente" />
          </SelectTrigger>
          <SelectContent>
            {ambientes.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Ordem de exibição</Label>
        <Input type="number" value={ordem} onChange={(e) => setOrdem(e.target.value)} className="w-24" />
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={loading}>
          {loading ? "Salvando..." : categoria ? "Salvar alterações" : "Criar categoria"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/admin/categorias")}>
          Cancelar
        </Button>
        {categoria && (
          <Button type="button" variant="destructive" onClick={handleDelete} disabled={loading} className="ml-auto">
            Excluir
          </Button>
        )}
      </div>
    </form>
  );
}
