import { readFileSync } from "fs";
import path from "path";
import { supabaseAdmin } from "./supabase-admin";

type CategoriasConfig = {
  ambientes: { slug: string; nome: string; ordem: number }[];
  categorias: {
    slug: string;
    nome: string;
    ambiente: string;
    pdf_pages: [number, number][];
    layout_family: string | null;
  }[];
};

async function main() {
  const configPath = path.resolve(
    __dirname,
    "../pdf-extraction/config/categorias.json"
  );
  const config: CategoriasConfig = JSON.parse(readFileSync(configPath, "utf-8"));

  console.log(`Semeando ${config.ambientes.length} ambientes...`);
  const { error: ambientesError } = await supabaseAdmin
    .from("ambientes")
    .upsert(
      config.ambientes.map((a) => ({ nome: a.nome, slug: a.slug, ordem: a.ordem })),
      { onConflict: "slug" }
    );
  if (ambientesError) throw ambientesError;

  const { data: ambientesRows, error: fetchError } = await supabaseAdmin
    .from("ambientes")
    .select("id, slug");
  if (fetchError) throw fetchError;

  const ambienteIdBySlug = new Map(ambientesRows!.map((a) => [a.slug, a.id]));

  console.log(`Semeando ${config.categorias.length} categorias...`);
  const categoriasPayload = config.categorias.map((c, i) => {
    const ambienteId = ambienteIdBySlug.get(c.ambiente);
    if (!ambienteId) throw new Error(`Ambiente '${c.ambiente}' não encontrado para categoria '${c.slug}'`);
    return { nome: c.nome, slug: c.slug, ambiente_id: ambienteId, ordem: i };
  });

  const { error: categoriasError } = await supabaseAdmin
    .from("categorias")
    .upsert(categoriasPayload, { onConflict: "slug" });
  if (categoriasError) throw categoriasError;

  console.log("Pronto. Ambientes e categorias semeados.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
