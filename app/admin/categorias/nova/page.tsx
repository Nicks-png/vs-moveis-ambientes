import { createServerSupabaseClient } from "@/lib/supabase-server";
import { CategoriaForm } from "@/components/admin/CategoriaForm";
import type { Ambiente } from "@/lib/types";

export default async function NovaCategoriaPage() {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase.from("ambientes").select("*").order("ordem");
  const ambientes = (data ?? []) as Ambiente[];

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold">Nova categoria</h1>
      <CategoriaForm ambientes={ambientes} />
    </div>
  );
}
