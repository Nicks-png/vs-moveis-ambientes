import Link from "next/link";
import { AdminLogout } from "@/components/admin/AdminLogout";
import { Logo } from "@/components/layout/Logo";

const NAV = [
  { href: "/admin/produtos", label: "Produtos" },
  { href: "/admin/categorias", label: "Categorias" },
  { href: "/admin/leads", label: "Leads" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 border-r bg-muted/20 p-4">
        <div className="mb-6 px-2">
          <Logo variant="compact" />
          <p className="mt-1 text-xs text-muted-foreground">Admin</p>
        </div>
        <nav className="space-y-1">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block rounded-md px-2 py-1.5 text-sm hover:bg-muted"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-6 space-y-2 border-t pt-4">
          <Link href="/" className="block px-2 text-xs text-muted-foreground hover:underline">
            &larr; Ver site
          </Link>
          <AdminLogout />
        </div>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
