import Link from "next/link";
import { getAmbientes, getProdutos } from "@/lib/queries";
import { ProductCard } from "@/components/catalog/ProductCard";
import { Button } from "@/components/ui/button";

export default async function HomePage() {
  const [ambientes, produtos] = await Promise.all([
    getAmbientes(),
    getProdutos(),
  ]);

  const destaques = produtos.filter((p) => p.destaque).slice(0, 8);
  const vitrine = destaques.length > 0 ? destaques : produtos.slice(0, 8);

  return (
    <div>
      <section className="border-b bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Móveis pra cada ambiente da sua casa
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Dormitório, sala, cozinha e muito mais — direto de fábrica, com atendimento
            personalizado pra encontrar a peça certa pra você.
          </p>
          <Button asChild size="lg" className="mt-6">
            <Link href="/produtos">Ver catálogo completo</Link>
          </Button>
        </div>
      </section>

      {ambientes.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="mb-6 text-xl font-semibold">Navegue por ambiente</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {ambientes.map((ambiente) => (
              <Link
                key={ambiente.id}
                href={`/produtos?ambiente=${ambiente.slug}`}
                className="rounded-lg border p-6 text-center font-medium transition-colors hover:bg-muted"
              >
                {ambiente.nome}
              </Link>
            ))}
          </div>
        </section>
      )}

      {vitrine.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="mb-6 text-xl font-semibold">Destaques</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {vitrine.map((produto) => (
              <ProductCard key={produto.id} produto={produto} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
