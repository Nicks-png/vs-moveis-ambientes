import Link from "next/link";
import Image from "next/image";
import type { Produto } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function ProductCard({ produto }: { produto: Produto }) {
  const imagem = produto.imagens?.[0];

  return (
    <Link href={`/produtos/${produto.slug}`}>
      <Card className="h-full overflow-hidden py-0 transition-shadow hover:shadow-md">
        <div className="relative aspect-[4/3] w-full bg-muted">
          {imagem ? (
            <Image
              src={imagem}
              alt={produto.nome}
              fill
              className="object-cover"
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
          <h3 className="font-medium leading-snug">{produto.nome}</h3>
        </CardContent>
      </Card>
    </Link>
  );
}
