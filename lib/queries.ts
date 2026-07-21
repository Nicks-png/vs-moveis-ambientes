import { createServerSupabaseClient } from "@/lib/supabase-server";
import { mockAmbientes, mockCategorias, mockProdutos } from "@/lib/mock-data";
import type { Produto } from "@/lib/types";

export async function getAmbientes() {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.from("ambientes").select("*").order("ordem");
  if (error || !data || data.length === 0) return mockAmbientes;
  return data;
}

export async function getCategorias() {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("categorias")
    .select("*, ambiente:ambientes(*)")
    .order("ordem");
  if (error || !data || data.length === 0) return mockCategorias;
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
  if (error || !data || data.length === 0) return mockProdutos as Produto[];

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

  if (error || !data) {
    return mockProdutos.find((p) => p.slug === slug) ?? null;
  }
  return data as unknown as Produto;
}
