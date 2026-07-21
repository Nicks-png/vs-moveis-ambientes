"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { X, Upload, Plus } from "lucide-react";
import { toast } from "sonner";
import type { Categoria, Produto } from "@/lib/types";

type Props = {
  produto?: Produto;
  categorias: Categoria[];
};

type VarianteForm = {
  id?: string;
  nome: string;
  codigo: string;
  imagem: string | null;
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

export function ProductForm({ produto, categorias }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const [nome, setNome] = useState(produto?.nome ?? "");
  const [descricao, setDescricao] = useState(produto?.descricao ?? "");
  const [categoriaId, setCategoriaId] = useState(produto?.categoria_id ?? "");
  const [altura, setAltura] = useState(produto?.dimensoes?.altura ?? "");
  const [largura, setLargura] = useState(produto?.dimensoes?.largura ?? "");
  const [profundidade, setProfundidade] = useState(produto?.dimensoes?.profundidade ?? "");
  const [diferenciais, setDiferenciais] = useState(
    (produto?.diferenciais ?? []).join("\n")
  );
  const [preco, setPreco] = useState(produto?.preco?.toString() ?? "");
  const [mostrarPreco, setMostrarPreco] = useState(produto?.mostrar_preco ?? false);
  const [ativo, setAtivo] = useState(produto?.ativo ?? true);
  const [destaque, setDestaque] = useState(produto?.destaque ?? false);

  const [imagensExistentes, setImagensExistentes] = useState<string[]>(produto?.imagens ?? []);
  const [novosArquivos, setNovosArquivos] = useState<File[]>([]);

  const [variantes, setVariantes] = useState<VarianteForm[]>(
    (produto?.variantes ?? []).map((v) => ({
      id: v.id,
      nome: v.nome,
      codigo: v.codigo,
      imagem: v.imagem,
    }))
  );

  const ambientesAgrupados = categorias.reduce<Record<string, Categoria[]>>((acc, cat) => {
    const nomeAmbiente = cat.ambiente?.nome ?? "Outros";
    acc[nomeAmbiente] = acc[nomeAmbiente] ?? [];
    acc[nomeAmbiente].push(cat);
    return acc;
  }, {});

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const total = imagensExistentes.length + novosArquivos.length + files.length;
    if (total > 8) {
      toast.error("Máximo de 8 imagens por produto");
      return;
    }
    setNovosArquivos((prev) => [...prev, ...files]);
  }

  function removeExistente(url: string) {
    setImagensExistentes((prev) => prev.filter((u) => u !== url));
  }

  function removeNovo(i: number) {
    setNovosArquivos((prev) => prev.filter((_, idx) => idx !== i));
  }

  function addVariante() {
    setVariantes((prev) => [...prev, { nome: "", codigo: "", imagem: null }]);
  }

  function updateVariante(i: number, patch: Partial<VarianteForm>) {
    setVariantes((prev) => prev.map((v, idx) => (idx === i ? { ...v, ...patch } : v)));
  }

  function removeVariante(i: number) {
    setVariantes((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function uploadFiles(produtoId: string, files: File[], prefix: string) {
    const supabase = createClient();
    const urls: string[] = [];
    for (const file of files) {
      const ext = file.name.split(".").pop();
      const path = `${produtoId}/${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error } = await supabase.storage.from("produtos").upload(path, file, { upsert: false });
      if (error) {
        toast.error(`Erro ao enviar ${file.name}`);
        continue;
      }
      const { data: { publicUrl } } = supabase.storage.from("produtos").getPublicUrl(path);
      urls.push(publicUrl);
    }
    return urls;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nome || !categoriaId) {
      toast.error("Preencha nome e categoria");
      return;
    }
    setLoading(true);
    const supabase = createClient();

    try {
      const produtoId = produto?.id ?? crypto.randomUUID();
      const novasUrls = await uploadFiles(produtoId, novosArquivos, "foto");
      const todasImagens = [...imagensExistentes, ...novasUrls];

      const dimensoes =
        altura || largura || profundidade
          ? { altura: altura || undefined, largura: largura || undefined, profundidade: profundidade || undefined }
          : null;

      const payload = {
        id: produtoId,
        categoria_id: categoriaId,
        nome,
        descricao,
        diferenciais: diferenciais.split("\n").map((s) => s.trim()).filter(Boolean),
        dimensoes,
        preco: preco ? parseFloat(preco.replace(",", ".")) : null,
        mostrar_preco: mostrarPreco,
        imagens: todasImagens,
        slug: produto?.slug ?? slugify(nome) + "-" + produtoId.slice(0, 6),
        ativo,
        destaque,
      };

      const { error: produtoError } = await supabase.from("produtos").upsert(payload);
      if (produtoError) throw produtoError;

      // Variantes: remove as que sumiram do form, upsert o resto
      if (produto) {
        const idsAtuais = variantes.filter((v) => v.id).map((v) => v.id);
        await supabase
          .from("produto_variantes")
          .delete()
          .eq("produto_id", produtoId)
          .not("id", "in", `(${idsAtuais.length > 0 ? idsAtuais.join(",") : "00000000-0000-0000-0000-000000000000"})`);
      }

      const variantesValidas = variantes.filter((v) => v.nome && v.codigo);
      if (variantesValidas.length > 0) {
        const { error: variantesError } = await supabase.from("produto_variantes").upsert(
          variantesValidas.map((v) => ({
            id: v.id ?? crypto.randomUUID(),
            produto_id: produtoId,
            nome: v.nome,
            codigo: v.codigo,
            imagem: v.imagem,
          })),
          { onConflict: "produto_id,codigo" }
        );
        if (variantesError) throw variantesError;
      }

      toast.success(produto ? "Produto atualizado!" : "Produto criado!");
      router.push("/admin/produtos");
      router.refresh();
    } catch {
      toast.error("Erro ao salvar produto");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label>Nome do produto *</Label>
          <Input value={nome} onChange={(e) => setNome(e.target.value)} required />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label>Categoria *</Label>
          <Select value={categoriaId} onValueChange={(v) => v && setCategoriaId(v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Selecione a categoria" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(ambientesAgrupados).map(([ambiente, cats]) => (
                <SelectGroup key={ambiente}>
                  <SelectLabel>{ambiente}</SelectLabel>
                  {cats.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nome}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label>Descrição</Label>
          <Textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} rows={3} />
        </div>

        <div className="space-y-2">
          <Label>Altura</Label>
          <Input value={altura} onChange={(e) => setAltura(e.target.value)} placeholder="2,33m" />
        </div>
        <div className="space-y-2">
          <Label>Largura</Label>
          <Input value={largura} onChange={(e) => setLargura(e.target.value)} placeholder="2,31m" />
        </div>
        <div className="space-y-2">
          <Label>Profundidade</Label>
          <Input
            value={profundidade}
            onChange={(e) => setProfundidade(e.target.value)}
            placeholder="0,56m"
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label>Diferenciais (um por linha)</Label>
          <Textarea
            value={diferenciais}
            onChange={(e) => setDiferenciais(e.target.value)}
            rows={4}
          />
        </div>

        <div className="space-y-2">
          <Label>Preço (R$)</Label>
          <Input value={preco} onChange={(e) => setPreco(e.target.value)} placeholder="Opcional" />
        </div>
      </div>

      {/* Variantes */}
      <div className="space-y-2">
        <Label>Cores / acabamentos</Label>
        <div className="space-y-2">
          {variantes.map((v, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input
                placeholder="Nome (ex: Freijó/Sued)"
                value={v.nome}
                onChange={(e) => updateVariante(i, { nome: e.target.value })}
              />
              <Input
                placeholder="Código"
                value={v.codigo}
                onChange={(e) => updateVariante(i, { codigo: e.target.value })}
                className="w-32"
              />
              <Button type="button" variant="ghost" size="icon" onClick={() => removeVariante(i)}>
                <X size={16} />
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={addVariante}>
            <Plus size={14} className="mr-1" /> Adicionar variante
          </Button>
        </div>
      </div>

      {/* Imagens */}
      <div className="space-y-2">
        <Label>Fotos do produto (máx. 8)</Label>
        <div className="flex flex-wrap gap-2">
          {imagensExistentes.map((url) => (
            <div key={url} className="group relative h-20 w-20 overflow-hidden rounded-lg bg-secondary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => removeExistente(url)}
                className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"
              >
                <X size={16} className="text-white" />
              </button>
            </div>
          ))}
          {novosArquivos.map((file, i) => (
            <div key={i} className="group relative h-20 w-20 overflow-hidden rounded-lg bg-secondary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={URL.createObjectURL(file)} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => removeNovo(i)}
                className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"
              >
                <X size={16} className="text-white" />
              </button>
            </div>
          ))}
          {imagensExistentes.length + novosArquivos.length < 8 && (
            <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-border transition-colors hover:border-primary">
              <Upload size={16} className="text-muted-foreground/60" />
              <span className="text-[10px] text-muted-foreground/60">Foto</span>
              <input type="file" accept="image/*" multiple className="hidden" onChange={handleFileChange} />
            </label>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-6">
        <label className="flex cursor-pointer items-center gap-2">
          <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} className="h-4 w-4 accent-primary" />
          Visível no site
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <input type="checkbox" checked={destaque} onChange={(e) => setDestaque(e.target.checked)} className="h-4 w-4 accent-primary" />
          Destaque na home
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={mostrarPreco}
            onChange={(e) => setMostrarPreco(e.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          Mostrar preço no site
        </label>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={loading}>
          {loading ? "Salvando..." : produto ? "Salvar alterações" : "Criar produto"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/admin/produtos")}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
