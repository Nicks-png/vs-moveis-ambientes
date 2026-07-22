"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/layout/Logo";

const NAV = [
  { label: "Catálogo", href: "/produtos" },
  { label: "Sobre", href: "/sobre" },
];

export function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(!isHome);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isHome) {
      setScrolled(true);
      return;
    }
    const heroEl = document.getElementById("hero");
    if (!heroEl) {
      setScrolled(false);
      return;
    }
    const headerHeight = headerRef.current?.offsetHeight ?? 72;
    const observer = new IntersectionObserver(
      ([entry]) => setScrolled(!entry.isIntersecting),
      { rootMargin: `-${headerHeight}px 0px 0px 0px`, threshold: 0 }
    );
    observer.observe(heroEl);
    return () => observer.disconnect();
  }, [isHome]);

  const transparent = isHome && !scrolled;

  return (
    <>
      <header
        ref={headerRef}
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
          transparent ? "bg-transparent" : "border-b bg-background/95 backdrop-blur"
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/">
            <Logo tone={transparent ? "claro" : "escuro"} />
          </Link>
          <nav className="flex items-center gap-6 text-sm font-medium">
            {NAV.map(({ label, href }) => (
              <Link
                key={href}
                href={href}
                className={`transition-colors ${
                  transparent ? "text-white/90 hover:text-white" : "text-foreground hover:text-primary"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {!isHome && <div className="h-[64px]" />}
    </>
  );
}
