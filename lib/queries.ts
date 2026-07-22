import { createServerSupabaseClient } from "@/lib/supabase-server";
import { mockAmbientes, mockCategorias, mockProdutos } from "@/lib/mock-data";
import type { Produto } from "@/lib/types";

// mockAmbientes/mockCategorias/mockProdutos só entram quando a tabela está
// genuinamente vazia (projeto novo, Supabase ainda sem seed) — nunca em erro de
// query (timeout, fetch abortado por navegação rápida, etc.), senão um erro
// transitório vira silenciosamente "catálogo" fake pro visitante, e um lead
// pode ser enviado pra um produto que não existe no banco.

export async function getAmbientes() {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.from("ambientes").select("*").order("ordem");
  if (error) {
    console.error("getAmbientes: falha na consulta ao Supabase", error);
    return [];
  }
  if (!data || data.length === 0) return mockAmbientes;
  return data;
}

export async function getCategorias() {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("categorias")
    .select("*, ambiente:ambientes(*)")
    .order("ordem");
  if (error) {
    console.error("getCategorias: falha na consulta ao Supabase", error);
    return [];
  }
  if (!data || data.length === 0) return mockCategorias;
  return data;
}

export async function getProdutos(filtros?: { ambienteSlug?: string; categoriaSlug?: string }) {
  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from("produtos")
    .select("*, categoria:categorias(*, ambiente:ambientes(*)), variantes:produto_variantes(*)")
    .eq("ativo", true)
    .order("destaque", { ascending: false })
    .order("created_at", { ascending: false });

  const { data, error } = await query;
  if (error) {
    console.error("getProdutos: falha na consulta ao Supabase", error);
    return [];
  }
  if (!data || data.length === 0) return mockProdutos as Produto[];

  let produtos = data as unknown as Produto[];
  if (filtros?.categoriaSlug) {
    produtos = produtos.filter((p) => p.categoria?.slug === filtros.categoriaSlug);
  } else if (filtros?.ambienteSlug) {
    produtos = produtos.filter((p) => p.categoria?.ambiente?.slug === filtros.ambienteSlug);
  }
  return produtos;
}

export async function getProdutoBySlug(slug: string) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("produtos")
    .select("*, categoria:categorias(*, ambiente:ambientes(*)), variantes:produto_variantes(*)")
    .eq("slug", slug)
    .eq("ativo", true)
    .maybeSingle();

  if (error) {
    console.error("getProdutoBySlug: falha na consulta ao Supabase", error);
    return null;
  }
  if (!data) {
    return mockProdutos.find((p) => p.slug === slug) ?? null;
  }
  return data as unknown as Produto;
}
