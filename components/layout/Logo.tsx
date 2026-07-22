import { cn } from "@/lib/utils";

export function Logo({
  variant = "full",
  tone = "escuro",
  className,
}: {
  variant?: "full" | "compact";
  /** "escuro" = texto padrão, pra fundo claro. "claro" = texto branco, pra header transparente sobre foto/hero. */
  tone?: "escuro" | "claro";
  className?: string;
}) {
  const claro = tone === "claro";
  return (
    <span className={cn("inline-flex items-baseline gap-1.5 whitespace-nowrap", className)}>
      <span
        className={cn(
          "text-lg font-extrabold tracking-tight leading-none",
          claro && "text-white"
        )}
      >
        VS
      </span>
      <span
        className={cn(
          "font-medium leading-none",
          claro ? "text-white/70" : "text-muted-foreground",
          variant === "compact" ? "text-xs" : "text-sm"
        )}
      >
        Móveis{variant === "full" && " & Ambientes"}
      </span>
    </span>
  );
}
