import { createServerSupabaseClient } from "@/lib/supabase-server";
import type { Ambiente, Categoria } from "@/lib/types";

export default async function AdminCategoriasPage() {
  const supabase = await createServerSupabaseClient();
  const [{ data: ambientes }, { data: categorias }] = await Promise.all([
    supabase.from("ambientes").select("*").order("ordem"),
    supabase.from("categorias").select("*").order("ordem"),
  ]);

  const ambientesList = (ambientes ?? []) as Ambiente[];
  const categoriasList = (categorias ?? []) as Categoria[];

  return (
    <div>
      <h1 className="mb-2 text-xl font-semibold">Ambientes e categorias</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Gerenciamento completo (criar/editar/reordenar) chega na próxima etapa — por enquanto,
        esta é a lista atual cadastrada no banco.
      </p>

      <div className="space-y-6">
        {ambientesList.map((ambiente) => (
          <div key={ambiente.id}>
            <h2 className="font-medium">{ambiente.nome}</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {categoriasList
                .filter((c) => c.ambiente_id === ambiente.id)
                .map((c) => (
                  <li key={c.id} className="rounded-full border px-3 py-1 text-sm text-muted-foreground">
                    {c.nome}
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>

      {ambientesList.length === 0 && (
        <p className="text-muted-foreground">Nenhum ambiente cadastrado ainda.</p>
      )}
    </div>
  );
}
