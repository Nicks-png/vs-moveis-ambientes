import Link from "next/link";
import {
  Bed,
  UtensilsCrossed,
  Sofa,
  BookOpen,
  Baby,
  PackageOpen,
  Sparkles,
  LayoutGrid,
  type LucideIcon,
} from "lucide-react";
import type { Ambiente } from "@/lib/types";

const ICONS: Record<string, LucideIcon> = {
  dormitorio: Bed,
  cozinha: UtensilsCrossed,
  sala: Sofa,
  escritorio: BookOpen,
  infantil: Baby,
  kits: PackageOpen,
  utilidades: Sparkles,
};

export function AmbienteCard({ ambiente }: { ambiente: Ambiente }) {
  const Icon = ICONS[ambiente.slug] ?? LayoutGrid;

  return (
    <Link
      href={`/produtos?ambiente=${ambiente.slug}`}
      className="group flex flex-col items-center gap-3 rounded-xl border bg-card p-6 text-center transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
        <Icon size={20} strokeWidth={1.75} />
      </span>
      <span className="font-medium">{ambiente.nome}</span>
    </Link>
  );
}
