"""
Stage 3 — gera uma página HTML autocontida (imagens embutidas em base64) pra
revisar visualmente uma categoria extraída antes de rodar o seed no Supabase.

Uso:
  python common/review_html.py <categoria_slug>
"""

import sys
import json
import base64
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUTPUT_DIR = ROOT / "output"


def img_to_b64(path: Path):
    if not path.exists():
        return None
    return base64.b64encode(path.read_bytes()).decode("ascii")


def main():
    if len(sys.argv) < 2:
        print("Uso: python common/review_html.py <categoria_slug>")
        sys.exit(1)

    slug = sys.argv[1]
    data_path = OUTPUT_DIR / f"{slug}.json"
    produtos = json.loads(data_path.read_text(encoding="utf-8"))

    cards = []
    for p in produtos:
        imgs_html = "".join(
            f'<img src="data:image/png;base64,{img_to_b64(OUTPUT_DIR / img)}" />'
            for img in p["imagens"]
        )
        dims = p["dimensoes"] or {}
        dims_html = (
            ", ".join(f"{k}: {v}" for k, v in dims.items())
            if dims else '<span class="warn">sem dimensões</span>'
        )
        diffs_html = "".join(f"<li>{d}</li>" for d in p["diferenciais"]) or '<li class="warn">nenhum</li>'
        variantes_html = "".join(
            f"<li>{v['nome']} — {v['codigo']}</li>" for v in p["variantes"]
        ) or '<li class="warn">nenhuma</li>'
        warnings_html = (
            f'<p class="warn">⚠ {", ".join(p["extraction_warnings"])}</p>'
            if p["extraction_warnings"] else ""
        )

        cards.append(f"""
        <div class="card">
          <div class="imgs">{imgs_html}</div>
          <div class="info">
            <p class="breadcrumb">{p['ambiente_label']} / {p['categoria_label']} — pág. {p['source_pdf_page']}</p>
            <h2>{p['nome']}</h2>
            {warnings_html}
            <p><strong>Dimensões:</strong> {dims_html}</p>
            <p><strong>Diferenciais:</strong></p>
            <ul>{diffs_html}</ul>
            <p><strong>Variantes:</strong></p>
            <ul>{variantes_html}</ul>
          </div>
        </div>
        """)

    html = f"""<!doctype html>
<html><head><meta charset="utf-8"><title>Revisão — {slug}</title>
<style>
  body {{ font-family: system-ui, sans-serif; background: #0f0f12; color: #eee; padding: 24px; }}
  h1 {{ font-size: 20px; }}
  .card {{ display: flex; gap: 20px; background: #1a1a1f; border-radius: 10px; padding: 16px; margin-bottom: 20px; }}
  .imgs {{ display: flex; flex-wrap: wrap; gap: 6px; max-width: 340px; }}
  .imgs img {{ max-width: 160px; max-height: 160px; object-fit: cover; border-radius: 6px; background: #fff; }}
  .info {{ flex: 1; }}
  .breadcrumb {{ color: #888; font-size: 12px; text-transform: uppercase; margin: 0 0 4px; }}
  h2 {{ margin: 0 0 8px; font-size: 18px; }}
  ul {{ margin: 4px 0 12px; padding-left: 20px; font-size: 13px; color: #ccc; }}
  .warn {{ color: #ffb347; font-weight: 600; }}
</style></head>
<body>
  <h1>{slug} — {len(produtos)} produtos extraídos</h1>
  {''.join(cards)}
</body></html>"""

    out_path = OUTPUT_DIR / f"review_{slug}.html"
    out_path.write_text(html, encoding="utf-8")
    print(f"Revisão salva em {out_path}")


if __name__ == "__main__":
    main()
