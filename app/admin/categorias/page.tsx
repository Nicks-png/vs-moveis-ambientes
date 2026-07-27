import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { Button } from "@/components/ui/button";
import type { Ambiente, Categoria } from "@/lib/types";

export default async function AdminCategoriasPage() {
  const supabase = await createServerSupabaseClient();
  const [{ data: ambientes }, { data: categorias }, { data: contagens }] = await Promise.all([
    supabase.from("ambientes").select("*").order("ordem"),
    supabase.from("categorias").select("*").order("ordem"),
    supabase.from("produtos").select("categoria_id"),
  ]);

  const ambientesList = (ambientes ?? []) as Ambiente[];
  const categoriasList = (categorias ?? []) as Categoria[];

  const contagemPorCategoria = (contagens ?? []).reduce<Record<string, number>>((acc, p) => {
    acc[p.categoria_id] = (acc[p.categoria_id] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Ambientes e categorias ({categoriasList.length})</h1>
        <Button asChild>
          <Link href="/admin/categorias/nova">Nova categoria</Link>
        </Button>
      </div>

      <div className="space-y-6">
        {ambientesList.map((ambiente) => (
          <div key={ambiente.id}>
            <h2 className="font-medium">{ambiente.nome}</h2>
            <ul className="mt-2 divide-y rounded-md border">
              {categoriasList
                .filter((c) => c.ambiente_id === ambiente.id)
                .map((c) => (
                  <li key={c.id} className="flex items-center justify-between px-3 py-2 text-sm">
                    <span>
                      {c.nome}{" "}
                      <span className="text-muted-foreground">
                        ({contagemPorCategoria[c.id] ?? 0} produto{contagemPorCategoria[c.id] === 1 ? "" : "s"})
                      </span>
                    </span>
                    <Link href={`/admin/categorias/${c.id}`} className="hover:underline">
                      Editar
                    </Link>
                  </li>
                ))}
              {categoriasList.filter((c) => c.ambiente_id === ambiente.id).length === 0 && (
                <li className="px-3 py-2 text-sm text-muted-foreground">Nenhuma categoria neste ambiente.</li>
              )}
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
