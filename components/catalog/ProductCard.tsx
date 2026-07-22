import Link from "next/link";
import Image from "next/image";
import type { Produto } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function ProductCard({ produto }: { produto: Produto }) {
  const imagem = produto.imagens?.[0];

  return (
    <Link href={`/produtos/${produto.slug}`} className="group">
      <Card className="h-full overflow-hidden py-0 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-lg">
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted">
          {imagem ? (
            <Image
              src={imagem}
              alt={produto.nome}
              fill
              className="object-contain p-3 transition-transform duration-500 group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, 25vw"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
              Sem imagem
            </div>
          )}
        </div>
        <CardContent className="p-4">
          {produto.categoria && (
            <Badge variant="secondary" className="mb-2">
              {produto.categoria.nome}
            </Badge>
          )}
          <h3 className="font-medium leading-snug transition-colors group-hover:text-primary">
            {produto.nome}
          </h3>
        </CardContent>
      </Card>
    </Link>
  );
}
