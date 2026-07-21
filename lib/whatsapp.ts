export const WHATSAPP_NUMBER = "5511995507194";

type LeadWhatsAppInput = {
  nome: string;
  telefone: string;
  cidade?: string | null;
  tipoCliente: "consumidor_final" | "lojista_revendedor";
  produtoNome?: string | null;
  varianteNome?: string | null;
  mensagem?: string | null;
};

export function buildWhatsAppLink(lead: LeadWhatsAppInput) {
  const lines = [
    `Olá, VS Móveis! Meu nome é ${lead.nome} e acabei de enviar um pedido de orçamento pelo site.`,
  ];

  if (lead.produtoNome) {
    lines.push(
      `Produto: ${lead.produtoNome}${lead.varianteNome ? ` (${lead.varianteNome})` : ""}`
    );
  }

  lines.push(`Telefone: ${lead.telefone}`);

  if (lead.cidade) lines.push(`Cidade: ${lead.cidade}`);

  lines.push(
    `Perfil: ${lead.tipoCliente === "lojista_revendedor" ? "Lojista/Revendedor" : "Consumidor final"}`
  );

  if (lead.mensagem) lines.push(`Mensagem: ${lead.mensagem}`);

  const text = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`;
}
