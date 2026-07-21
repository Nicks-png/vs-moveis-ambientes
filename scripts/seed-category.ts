import { readFileSync, existsSync } from "fs";
import path from "path";
import { supabaseAdmin } from "./supabase-admin";

type ExtractedProduto = {
  source_pdf_page: number;
  categoria_slug: string;
  nome: string;
  diferenciais: string[];
  dimensoes: Record<string, string> | null;
  variantes: { nome: string; codigo: string; imagem: string | null }[];
  imagens: string[];
  extraction_warnings: string[];
};

const OUTPUT_DIR = path.resolve(__dirname, "../pdf-extraction/output");
const BUCKET = "produtos";

function slugify(str: string) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

async function uploadImage(localPath: string, storagePath: string): Promise<string | null> {
  const fullPath = path.resolve(OUTPUT_DIR, localPath);
  if (!existsSync(fullPath)) {
    console.warn(`  imagem não encontrada: ${fullPath}`);
    return null;
  }
  const bytes = readFileSync(fullPath);
  const { error } = await supabaseAdmin.storage
    .from(BUCKET)
    .upload(storagePath, bytes, { contentType: "image/png", upsert: true });
  if (error) {
    console.warn(`  erro no upload de ${storagePath}: ${error.message}`);
    return null;
  }
  const { data } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(storagePath);
  return data.publicUrl;
}

function normalizeDimensoes(dims: Record<string, string> | null) {
  if (!dims) return null;
  if ("_raw" in dims) return null; // não rotulado — deixa vazio pro admin completar à mão
  return dims;
}

async function main() {
  const slug = process.argv[2];
  if (!slug) {
    console.error("Uso: npx tsx scripts/seed-category.ts <categoria_slug>");
    process.exit(1);
  }

  const dataPath = path.join(OUTPUT_DIR, `${slug}.json`);
  const produtos: ExtractedProduto[] = JSON.parse(readFileSync(dataPath, "utf-8"));
  console.log(`${produtos.length} produtos pra semear em '${slug}'`);

  const { data: categoria, error: categoriaError } = await supabaseAdmin
    .from("categorias")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (categoriaError) throw categoriaError;
  if (!categoria) {
    throw new Error(`Categoria '${slug}' não existe no banco — rode seed-categorias.ts primeiro`);
  }

  let ok = 0;
  for (const p of produtos) {
    const produtoSlug = `${slugify(p.nome)}-p${p.source_pdf_page}`;
    console.log(`- ${p.nome} (${produtoSlug})`);

    const imagens: string[] = [];
    for (let i = 0; i < p.imagens.length; i++) {
      const ext = path.extname(p.imagens[i]) || ".png";
      const storagePath = `${slug}/${produtoSlug}/foto-${i}${ext}`;
      const url = await uploadImage(p.imagens[i], storagePath);
      if (url) imagens.push(url);
    }

    const { data: produtoRow, error: produtoError } = await supabaseAdmin
      .from("produtos")
      .upsert(
        {
          categoria_id: categoria.id,
          nome: p.nome,
          descricao: "",
          diferenciais: p.diferenciais,
          dimensoes: normalizeDimensoes(p.dimensoes),
          imagens,
          slug: produtoSlug,
          ativo: true,
        },
        { onConflict: "slug" }
      )
      .select("id")
      .single();

    if (produtoError) {
      console.warn(`  erro ao salvar produto: ${produtoError.message}`);
      continue;
    }

    // o catálogo fonte ocasionalmente repete o mesmo código pra 2 nomes de
    // acabamento distintos (erro de digitação do fabricante, não é bug de
    // extração — confirmado no texto bruto do PDF) — dedup por código, mantendo
    // a primeira ocorrência, senão o upsert falha (ON CONFLICT não afeta a
    // mesma linha 2x no mesmo statement)
    const variantesUnicas = Array.from(
      new Map(p.variantes.map((v) => [v.codigo, v])).values()
    );

    if (variantesUnicas.length > 0) {
      const { error: variantesError } = await supabaseAdmin.from("produto_variantes").upsert(
        variantesUnicas.map((v) => ({
          produto_id: produtoRow.id,
          nome: v.nome,
          codigo: v.codigo,
          imagem: v.imagem,
        })),
        { onConflict: "produto_id,codigo" }
      );
      if (variantesError) console.warn(`  erro ao salvar variantes: ${variantesError.message}`);
    }

    ok++;
  }

  console.log(`Pronto. ${ok}/${produtos.length} produtos semeados em '${slug}'.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
