import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { CategoriaForm } from "@/components/admin/CategoriaForm";
import type { Ambiente, Categoria } from "@/lib/types";

export default async function EditarCategoriaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const [{ data: categoria }, { data: ambientesData }] = await Promise.all([
    supabase.from("categorias").select("*").eq("id", id).maybeSingle(),
    supabase.from("ambientes").select("*").order("ordem"),
  ]);

  if (!categoria) notFound();

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold">Editar categoria</h1>
      <CategoriaForm categoria={categoria as Categoria} ambientes={(ambientesData ?? []) as Ambiente[]} />
    </div>
  );
}
