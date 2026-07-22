import { notFound } from "next/navigation";
import Image from "next/image";
import { getProdutoBySlug } from "@/lib/queries";
import { QuoteDialog } from "@/components/leads/QuoteDialog";
import { Badge } from "@/components/ui/badge";

export default async function ProdutoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const produto = await getProdutoBySlug(slug);

  if (!produto) notFound();

  const imagem = produto.imagens?.[0];
  const dimensoes = produto.dimensoes
    ? Object.entries(produto.dimensoes).filter(([, v]) => v)
    : [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="grid gap-10 md:grid-cols-2">
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg bg-muted">
          {imagem ? (
            <Image
              src={imagem}
              alt={produto.nome}
              fill
              className="object-contain p-4"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
              Sem imagem
            </div>
          )}
        </div>

        <div>
          {produto.categoria && (
            <Badge variant="secondary" className="mb-3">
              {produto.categoria.ambiente?.nome} · {produto.categoria.nome}
            </Badge>
          )}
          <h1 className="text-2xl font-semibold">{produto.nome}</h1>

          {produto.descricao && (
            <p className="mt-4 text-muted-foreground">{produto.descricao}</p>
          )}

          {dimensoes.length > 0 && (
            <dl className="mt-6 grid grid-cols-3 gap-4 border-y py-4 text-sm">
              {dimensoes.map(([label, valor]) => (
                <div key={label}>
                  <dt className="capitalize text-muted-foreground">{label}</dt>
                  <dd className="font-medium">{valor}</dd>
                </div>
              ))}
            </dl>
          )}

          {produto.diferenciais?.length > 0 && (
            <div className="mt-6">
              <h2 className="font-medium">Diferenciais</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {produto.diferenciais.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
          )}

          {produto.variantes && produto.variantes.length > 0 && (
            <div className="mt-6">
              <h2 className="font-medium">Cores/acabamentos disponíveis</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {produto.variantes.map((v) => (
                  <span key={v.id} className="rounded-full border px-3 py-1 text-sm">
                    {v.nome}
                  </span>
                ))}
              </div>
            </div>
          )}

          {produto.mostrar_preco && produto.preco != null && (
            <p className="mt-6 text-xl font-semibold">
              {produto.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </p>
          )}

          <div className="mt-8">
            <QuoteDialog produtoId={produto.id} produtoNome={produto.nome} />
          </div>
        </div>
      </div>
    </div>
  );
}
