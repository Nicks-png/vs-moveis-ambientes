import { WHATSAPP_NUMBER } from "@/lib/whatsapp";

export function Footer() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">VS Móveis &amp; Ambientes</p>
        <p className="mt-1">Móveis para todos os ambientes da sua casa, direto de fábrica.</p>
        <p className="mt-4">
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noreferrer"
            className="hover:underline"
          >
            WhatsApp: +55 11 99550-7194
          </a>
        </p>
        <p className="mt-6 text-xs">
          &copy; {new Date().getFullYear()} VS Móveis &amp; Ambientes. Imagens meramente
          ilustrativas.
        </p>
      </div>
    </footer>
  );
}
