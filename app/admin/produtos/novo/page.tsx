import { createServerSupabaseClient } from "@/lib/supabase-server";
import { ProductForm } from "@/components/admin/ProductForm";
import type { Categoria } from "@/lib/types";

export default async function NovoProdutoPage() {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase.from("categorias").select("*, ambiente:ambientes(*)").order("ordem");
  const categorias = (data ?? []) as unknown as Categoria[];

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold">Novo produto</h1>
      <ProductForm categorias={categorias} />
    </div>
  );
}
