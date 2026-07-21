import { createServerSupabaseClient } from "@/lib/supabase-server";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LeadStatusSelect } from "@/components/admin/LeadStatusSelect";
import type { Lead } from "@/lib/types";

export default async function AdminLeadsPage() {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase.from("leads").select("*").order("created_at", { ascending: false });
  const leads = (data ?? []) as Lead[];

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold">Leads ({leads.length})</h1>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>Telefone</TableHead>
            <TableHead>Produto</TableHead>
            <TableHead>Perfil</TableHead>
            <TableHead>Data</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.map((lead) => (
            <TableRow key={lead.id}>
              <TableCell className="font-medium">{lead.nome}</TableCell>
              <TableCell>{lead.telefone}</TableCell>
              <TableCell>
                {lead.produto_nome}
                {lead.variante_nome ? ` (${lead.variante_nome})` : ""}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {lead.tipo_cliente === "lojista_revendedor" ? "Lojista" : "Cliente final"}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {new Date(lead.created_at).toLocaleDateString("pt-BR")}
              </TableCell>
              <TableCell>
                <LeadStatusSelect leadId={lead.id} status={lead.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {leads.length === 0 && (
        <p className="mt-8 text-center text-muted-foreground">Nenhum lead recebido ainda.</p>
      )}
    </div>
  );
}
