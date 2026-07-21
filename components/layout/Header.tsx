import Link from "next/link";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          VS Móveis <span className="text-muted-foreground">&amp; Ambientes</span>
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/produtos" className="hover:underline">
            Catálogo
          </Link>
          <Link href="/sobre" className="hover:underline">
            Sobre
          </Link>
        </nav>
      </div>
    </header>
  );
}
