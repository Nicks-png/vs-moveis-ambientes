"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import type { TipoCliente } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type LeadFormProps = {
  produtoId?: string;
  produtoNome?: string;
  varianteNome?: string;
  onSuccess?: () => void;
};

export function LeadForm({ produtoId, produtoNome, varianteNome, onSuccess }: LeadFormProps) {
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [cidade, setCidade] = useState("");
  const [tipoCliente, setTipoCliente] = useState<TipoCliente>("consumidor_final");
  const [mensagem, setMensagem] = useState("");
  const [empresa, setEmpresa] = useState(""); // honeypot — deve ficar sempre vazio
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);

    if (empresa) return; // honeypot preenchido = bot, aborta silenciosamente

    if (!nome.trim() || !telefone.trim()) {
      setErro("Preencha ao menos nome e telefone.");
      return;
    }

    setEnviando(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("leads").insert({
        produto_id: produtoId ?? null,
        produto_nome: produtoNome ?? "Consulta geral",
        variante_nome: varianteNome ?? null,
        nome,
        telefone,
        cidade: cidade || null,
        tipo_cliente: tipoCliente,
        mensagem: mensagem || null,
      });

      if (error) throw error;

      const link = buildWhatsAppLink({
        nome,
        telefone,
        cidade,
        tipoCliente,
        produtoNome,
        varianteNome,
        mensagem,
      });

      window.open(link, "_blank", "noopener,noreferrer");
      onSuccess?.();
    } catch {
      setErro("Não deu pra enviar agora. Tenta de novo em instantes.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {produtoNome && (
        <p className="text-sm text-muted-foreground">
          Orçamento para: <span className="font-medium text-foreground">{produtoNome}</span>
          {varianteNome ? ` — ${varianteNome}` : ""}
        </p>
      )}

      {/* honeypot — escondido de humanos, bots costumam preencher tudo */}
      <input
        type="text"
        value={empresa}
        onChange={(e) => setEmpresa(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      <div className="space-y-2">
        <Label htmlFor="nome">Nome*</Label>
        <Input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="telefone">Telefone/WhatsApp*</Label>
        <Input
          id="telefone"
          value={telefone}
          onChange={(e) => setTelefone(e.target.value)}
          placeholder="(11) 90000-0000"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="cidade">Cidade</Label>
        <Input id="cidade" value={cidade} onChange={(e) => setCidade(e.target.value)} />
      </div>

      <div className="space-y-2">
        <Label>Você é</Label>
        <Select value={tipoCliente} onValueChange={(v) => v && setTipoCliente(v as TipoCliente)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="consumidor_final">Cliente final</SelectItem>
            <SelectItem value="lojista_revendedor">Lojista/Revendedor</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="mensagem">Mensagem</Label>
        <Textarea
          id="mensagem"
          value={mensagem}
          onChange={(e) => setMensagem(e.target.value)}
          placeholder="Cor, quantidade, prazo, o que for importante"
          rows={3}
        />
      </div>

      {erro && <p className="text-sm text-destructive">{erro}</p>}

      <Button type="submit" className="w-full" disabled={enviando}>
        {enviando ? "Enviando..." : "Solicitar orçamento no WhatsApp"}
      </Button>
    </form>
  );
}
