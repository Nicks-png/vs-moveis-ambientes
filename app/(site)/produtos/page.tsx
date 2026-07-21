import { getAmbientes, getCategorias, getProdutos } from "@/lib/queries";
import { ProductCard } from "@/components/catalog/ProductCard";
import Link from "next/link";
import { cn } from "@/lib/utils";

type SearchParams = { ambiente?: string; categoria?: string };

export default async function ProdutosPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { ambiente, categoria } = await searchParams;

  const [ambientes, categorias, produtos] = await Promise.all([
    getAmbientes(),
    getCategorias(),
    getProdutos({ ambienteSlug: ambiente, categoriaSlug: categoria }),
  ]);

  const categoriasDoAmbiente = ambiente
    ? categorias.filter((c) => c.ambiente?.slug === ambiente)
    : categorias;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-semibold">Catálogo</h1>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          href="/produtos"
          className={cn(
            "rounded-full border px-4 py-1.5 text-sm",
            !ambiente && !categoria ? "border-foreground bg-foreground text-background" : "hover:bg-muted"
          )}
        >
          Todos
        </Link>
        {ambientes.map((a) => (
          <Link
            key={a.id}
            href={`/produtos?ambiente=${a.slug}`}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm",
              ambiente === a.slug ? "border-foreground bg-foreground text-background" : "hover:bg-muted"
            )}
          >
            {a.nome}
          </Link>
        ))}
      </div>

      {categoriasDoAmbiente.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2 text-sm text-muted-foreground">
          {categoriasDoAmbiente.map((c) => (
            <Link
              key={c.id}
              href={`/produtos?categoria=${c.slug}`}
              className={cn(
                "rounded-full px-3 py-1 hover:bg-muted",
                categoria === c.slug && "bg-muted font-medium text-foreground"
              )}
            >
              {c.nome}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {produtos.map((produto) => (
          <ProductCard key={produto.id} produto={produto} />
        ))}
      </div>

      {produtos.length === 0 && (
        <p className="mt-12 text-center text-muted-foreground">
          Nenhum produto encontrado nessa categoria ainda.
        </p>
      )}
    </div>
  );
}
