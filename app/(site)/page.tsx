import Link from "next/link";
import Image from "next/image";
import { Factory, MessageCircle, Search, Truck, MessagesSquare, Sparkles } from "lucide-react";
import { getAmbientes, getProdutos } from "@/lib/queries";
import { ProductCard } from "@/components/catalog/ProductCard";
import { AmbienteCard } from "@/components/catalog/AmbienteCard";
import { Button } from "@/components/ui/button";

const VALOR_ITEMS = [
  { icon: Factory, label: "Direto de fábrica, sem intermediário" },
  { icon: MessagesSquare, label: "Atendimento personalizado pelo WhatsApp" },
];

const PASSOS = [
  {
    icon: Search,
    titulo: "Escolha no catálogo",
    texto: "Navegue por ambiente ou categoria e encontre a peça certa pra sua casa.",
  },
  {
    icon: MessageCircle,
    titulo: "Peça o orçamento",
    texto: "Preencha o formulário do produto — a conversa continua no WhatsApp.",
  },
  {
    icon: Truck,
    titulo: "Receba direto de fábrica",
    texto: "Sem loja física no meio do caminho, sem custo de intermediário.",
  },
];

export default async function HomePage() {
  const [ambientes, produtos] = await Promise.all([getAmbientes(), getProdutos()]);

  const destaques = produtos.filter((p) => p.destaque);
  const vitrine = (destaques.length > 0 ? destaques : produtos).slice(0, 4);
  const colagem = vitrine.filter((p) => p.imagens?.[0]).slice(0, 2);

  // Se toda a vitrine vem da mesma categoria (catálogo ainda em montagem),
  // é mais honesto nomear a seção do que fingir uma curadoria variada que
  // ainda não existe.
  const categoriasNaVitrine = new Set(vitrine.map((p) => p.categoria?.slug));
  const categoriaUnica = categoriasNaVitrine.size === 1 ? vitrine[0]?.categoria : null;

  return (
    <div>
      <div className="border-b bg-secondary/50">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-2 px-4 py-3 text-sm font-medium">
          {VALOR_ITEMS.map(({ icon: Icon, label }) => (
            <span key={label} className="flex items-center gap-2">
              <Icon size={16} className="text-primary" />
              {label}
            </span>
          ))}
          {produtos.length > 0 && (
            <span className="flex items-center gap-2">
              <Sparkles size={16} className="text-primary" />
              {produtos.length} modelos no catálogo
            </span>
          )}
        </div>
      </div>

      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="blob-accent -right-24 -top-24 h-80 w-80" />
        <div className="blob-accent -bottom-32 left-1/3 h-72 w-72" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-2 md:items-center md:py-24">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary-foreground/70">
              VS Móveis & Ambientes
            </p>
            <h1 className="mt-3 max-w-md text-4xl font-extrabold tracking-tight sm:text-5xl">
              Móveis pra cada ambiente da sua casa
            </h1>
            <p className="mt-4 max-w-md text-primary-foreground/80">
              Dormitório, sala, cozinha e muito mais — direto de fábrica, com atendimento
              personalizado pra encontrar a peça certa pra você.
            </p>
            <Button asChild size="lg" variant="secondary" className="mt-6">
              <Link href="/produtos">Ver catálogo completo</Link>
            </Button>
          </div>

          {colagem.length > 0 && (
            <div className="relative mx-auto flex w-full max-w-sm items-center justify-center py-6">
              {colagem.map((produto, i) => (
                <div
                  key={produto.id}
                  className="relative aspect-[4/5] w-48 shrink-0 overflow-hidden rounded-xl border-4 border-background bg-background shadow-xl sm:w-56"
                  style={{
                    transform: i === 0 ? "rotate(-6deg) translateX(12px)" : "rotate(5deg) translateX(-12px)",
                    zIndex: i,
                  }}
                >
                  <Image
                    src={produto.imagens[0]}
                    alt={produto.nome}
                    fill
                    priority={i === 0}
                    className="object-contain p-2"
                    sizes="(max-width: 640px) 12rem, 14rem"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {ambientes.length > 0 && (
        <section className="bg-secondary/40">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 className="mb-6 text-xl font-bold tracking-tight">Navegue por ambiente</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {ambientes.map((ambiente) => (
                <AmbienteCard key={ambiente.id} ambiente={ambiente} />
              ))}
            </div>
          </div>
        </section>
      )}

      {vitrine.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 className="text-xl font-bold tracking-tight">
              {categoriaUnica ? `${categoriaUnica.nome} em destaque` : "Destaques"}
            </h2>
            <Link
              href={categoriaUnica ? `/produtos?categoria=${categoriaUnica.slug}` : "/produtos"}
              className="text-sm font-medium text-primary hover:underline"
            >
              Ver todos →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {vitrine.map((produto) => (
              <ProductCard key={produto.id} produto={produto} />
            ))}
          </div>
        </section>
      )}

      <section className="bg-secondary/40">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="mb-10 text-center text-xl font-bold tracking-tight">Como funciona</h2>
          <div className="grid gap-8 sm:grid-cols-3">
            {PASSOS.map(({ icon: Icon, titulo, texto }, i) => (
              <div key={titulo} className="text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Icon size={22} strokeWidth={1.75} />
                </span>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Passo {i + 1}
                </p>
                <h3 className="mt-1 font-semibold">{titulo}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="blob-accent -left-16 top-0 h-64 w-64" />
        <div className="relative mx-auto max-w-6xl px-4 py-16 text-center">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Pronto pra encontrar o móvel certo?
          </h2>
          <p className="mx-auto mt-3 max-w-md text-primary-foreground/80">
            Catálogo completo, direto de fábrica, com atendimento pra te ajudar a escolher.
          </p>
          <Button asChild size="lg" variant="secondary" className="mt-6">
            <Link href="/produtos">Ver catálogo completo</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
