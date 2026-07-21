"""
Stage 0 — inventário de imagens do catálogo inteiro.

Varre todas as páginas do PDF, agrupa imagens por xref (a mesma imagem
reaproveitada em várias páginas é candidata a ser marca/template, não foto
de produto), e gera:
  - output/inventory.json           (dados brutos por xref)
  - output/inventory_contact_sheet.html  (grade visual dos xrefs mais recorrentes,
                                           pra eu confirmar visualmente quais são
                                           realmente a marca do fabricante)

Uso:
  python common/inventory.py [caminho_do_pdf] [--min-count N]
"""

import sys
import json
import base64
from pathlib import Path

import fitz  # PyMuPDF

DEFAULT_PDF = r"F:\Cat_HIPER_2026_Interativo.pdf"
OUTPUT_DIR = Path(__file__).resolve().parent.parent / "output"


def build_inventory(pdf_path: str):
    doc = fitz.open(pdf_path)
    xref_info: dict[int, dict] = {}

    for page in doc:
        page_num = page.number + 1  # 1-indexed
        for img in page.get_images(full=True):
            xref = img[0]
            width, height = img[2], img[3]
            if xref not in xref_info:
                xref_info[xref] = {
                    "xref": xref,
                    "width": width,
                    "height": height,
                    "pages": [],
                    "rects": {},
                }
            entry = xref_info[xref]
            if page_num not in entry["pages"]:
                entry["pages"].append(page_num)
            rects = page.get_image_rects(xref)
            if rects:
                r = rects[0]
                entry["rects"][str(page_num)] = [round(r.x0, 1), round(r.y0, 1), round(r.x1, 1), round(r.y1, 1)]

    doc.close()
    return xref_info


def render_thumb_b64(doc, xref, max_dim=120):
    pix = fitz.Pixmap(doc, xref)
    if pix.n - pix.alpha >= 4:  # CMYK -> RGB
        pix = fitz.Pixmap(fitz.csRGB, pix)
    scale = max_dim / max(pix.width, pix.height)
    if scale < 1:
        mat = fitz.Matrix(scale, scale)
        pix = fitz.Pixmap(pix, 0) if pix.alpha else pix
        pix = fitz.Pixmap(pix)
        pix = pix.shrink((int(1 / scale)) or 1) if scale < 0.5 else pix
    png_bytes = pix.tobytes("png")
    return base64.b64encode(png_bytes).decode("ascii")


def main():
    args = sys.argv[1:]
    pdf_path = DEFAULT_PDF
    min_count = 2
    for i, a in enumerate(args):
        if a == "--min-count" and i + 1 < len(args):
            min_count = int(args[i + 1])
        elif not a.startswith("--"):
            pdf_path = a

    print(f"Abrindo {pdf_path} ...")
    doc = fitz.open(pdf_path)
    print(f"{doc.page_count} páginas.")

    xref_info = build_inventory(pdf_path)
    total_images = len(xref_info)
    recurring = {
        xref: info for xref, info in xref_info.items() if len(info["pages"]) >= min_count
    }
    unique = total_images - len(recurring)

    print(f"Total de imagens únicas (xrefs): {total_images}")
    print(f"Aparecem em 1 página só (prováveis fotos de produto): {unique}")
    print(f"Aparecem em >= {min_count} páginas (candidatas a marca/template): {len(recurring)}")

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    summary = {
        "pdf_path": pdf_path,
        "page_count": doc.page_count,
        "total_images": total_images,
        "unique_images": unique,
        "recurring_candidates": sorted(
            (
                {
                    "xref": xref,
                    "width": info["width"],
                    "height": info["height"],
                    "page_count": len(info["pages"]),
                    "pages": info["pages"][:10],
                    "sample_rect": next(iter(info["rects"].values()), None),
                }
                for xref, info in recurring.items()
            ),
            key=lambda x: -x["page_count"],
        ),
    }

    with open(OUTPUT_DIR / "inventory.json", "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)
    print(f"Salvo em {OUTPUT_DIR / 'inventory.json'}")

    # Contact sheet HTML dos candidatos recorrentes, pra revisão visual
    rows = []
    for cand in summary["recurring_candidates"]:
        try:
            thumb = render_thumb_b64(doc, cand["xref"])
        except Exception as e:
            thumb = None
        rows.append(
            f"""
            <div class="card">
              <img src="data:image/png;base64,{thumb}" alt="xref {cand['xref']}" />
              <p><strong>xref {cand['xref']}</strong></p>
              <p>{cand['width']}x{cand['height']}px</p>
              <p>{cand['page_count']} páginas</p>
              <p class="pages">ex: {', '.join(str(p) for p in cand['pages'][:5])}</p>
            </div>
            """ if thumb else ""
        )

    html = f"""<!doctype html>
<html><head><meta charset="utf-8"><title>Inventário — candidatos a exclusão</title>
<style>
  body {{ font-family: sans-serif; background: #111; color: #eee; padding: 20px; }}
  .grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 16px; }}
  .card {{ background: #222; border-radius: 8px; padding: 10px; text-align: center; font-size: 12px; }}
  .card img {{ max-width: 100%; max-height: 120px; background: #fff; border-radius: 4px; }}
  .pages {{ color: #999; }}
  h1 {{ font-size: 18px; }}
</style></head>
<body>
  <h1>{len(summary['recurring_candidates'])} imagens recorrentes (aparecem em &gt;= {min_count} páginas)</h1>
  <p>Revisar visualmente: marcar no <code>brand_exclude_xrefs.json</code> quais são realmente
     a logo/selo da Hiper Stok (excluir SEMPRE) vs. elementos de template genéricos
     (fundo/textura — excluir só da seleção de foto-herói, não são vazamento de marca).</p>
  <div class="grid">{''.join(rows)}</div>
</body></html>"""

    with open(OUTPUT_DIR / "inventory_contact_sheet.html", "w", encoding="utf-8") as f:
        f.write(html)
    print(f"Contact sheet salvo em {OUTPUT_DIR / 'inventory_contact_sheet.html'}")

    doc.close()


if __name__ == "__main__":
    main()
