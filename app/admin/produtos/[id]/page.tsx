import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { ProductForm } from "@/components/admin/ProductForm";
import type { Categoria, Produto } from "@/lib/types";

export default async function EditarProdutoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const [{ data: produto }, { data: categoriasData }] = await Promise.all([
    supabase
      .from("produtos")
      .select("*, categoria:categorias(*, ambiente:ambientes(*)), variantes:produto_variantes(*)")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("categorias").select("*, ambiente:ambientes(*)").order("ordem"),
  ]);

  if (!produto) notFound();

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold">Editar produto</h1>
      <ProductForm
        produto={produto as unknown as Produto}
        categorias={(categoriasData ?? []) as unknown as Categoria[]}
      />
    </div>
  );
}
