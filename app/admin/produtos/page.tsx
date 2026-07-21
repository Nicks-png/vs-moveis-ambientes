import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleAtivo } from "@/components/admin/ToggleAtivo";
import type { Produto } from "@/lib/types";

export default async function AdminProdutosPage() {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("produtos")
    .select("*, categoria:categorias(*, ambiente:ambientes(*))")
    .order("created_at", { ascending: false });

  const produtos = (data ?? []) as unknown as Produto[];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Produtos ({produtos.length})</h1>
        <Button asChild>
          <Link href="/admin/produtos/novo">Novo produto</Link>
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>Categoria</TableHead>
            <TableHead>Visível</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {produtos.map((produto) => (
            <TableRow key={produto.id}>
              <TableCell className="font-medium">{produto.nome}</TableCell>
              <TableCell className="text-muted-foreground">
                {produto.categoria?.ambiente?.nome} · {produto.categoria?.nome}
              </TableCell>
              <TableCell>
                <ToggleAtivo produtoId={produto.id} ativo={produto.ativo} />
              </TableCell>
              <TableCell className="text-right">
                <Link href={`/admin/produtos/${produto.id}`} className="text-sm hover:underline">
                  Editar
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {produtos.length === 0 && (
        <p className="mt-8 text-center text-muted-foreground">Nenhum produto cadastrado ainda.</p>
      )}
    </div>
  );
}
