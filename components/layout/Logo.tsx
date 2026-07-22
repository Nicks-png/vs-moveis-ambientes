import { cn } from "@/lib/utils";

export function Logo({
  variant = "full",
  className,
}: {
  variant?: "full" | "compact";
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-baseline gap-1.5 whitespace-nowrap", className)}>
      <span className="text-lg font-extrabold tracking-tight leading-none">VS</span>
      <span
        className={cn(
          "font-medium leading-none text-muted-foreground",
          variant === "compact" ? "text-xs" : "text-sm"
        )}
      >
        Móveis{variant === "full" && " & Ambientes"}
      </span>
    </span>
  );
}
