import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/">
          <Logo />
        </Link>
        <nav className="flex items-center gap-6 text-sm font-medium">
          <Link href="/produtos" className="hover:text-primary transition-colors">
            Catálogo
          </Link>
          <Link href="/sobre" className="hover:text-primary transition-colors">
            Sobre
          </Link>
        </nav>
      </div>
    </header>
  );
}
