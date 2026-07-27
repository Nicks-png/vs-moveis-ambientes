"""
Stage 2 — extrator pro layout "hero_single" (um produto por página), que cobre a
maior parte do catálogo (confirmado via classify.py).

Sinais de posição/fonte validados manualmente na página piloto (Guarda-Roupas):
  - Título do produto: fonte "DolceVitaLight" (~27-32pt) — pode quebrar em vários
    spans quando o nome é longo, junta na ordem de leitura (y depois x).
  - Breadcrumb ambiente/categoria: "Belanosima-Regular" 24pt / 16pt no topo da página.
  - "DIFERENCIAIS": Belanosima-Regular ~18-24pt, cabeçalho fixo do bloco de bullets.
  - Bullets de diferenciais: fonte "MyriadPro-Regular" ~9pt.
  - Dimensão e variante de cor competem na MESMA fonte/tamanho (Belanosima-Regular
    11pt) — só dá pra separar por regex de conteúdo:
      dimensão:  ^\\d+,\\d+m$
      variante:  ^.+ - \\d{3,6}$   (nome do acabamento - código interno)

Fotos: exclui xrefs de marca (config/brand_exclude_xrefs.json), exclui imagens de
fundo full-bleed (>=60% da área da página) e ícones pequenos (< AREA_MIN), pega a
maior remanescente como foto-herói e até 3 outras como galeria secundária. Fotos
por variante NÃO são casadas automaticamente nesta v1 (a maioria dos produtos não
tem uma foto dedicada por variante na mesma página) — ficam nulas, dá pra completar
à mão no admin depois.

Uso:
  python common/extract_hero.py <categoria_slug> [--pages START-END] [--pdf caminho]
"""

import sys
import re
import json
from pathlib import Path

import fitz

from dimensoes import parse_dimensoes_fallback
from classify import classify_page

DEFAULT_PDF = r"F:\Cat_HIPER_2026_Interativo.pdf"
ROOT = Path(__file__).resolve().parent.parent
CONFIG_DIR = ROOT / "config"
OUTPUT_DIR = ROOT / "output"

TITLE_FONT = "DolceVitaLight"
BREADCRUMB_FONT_PREFIX = "Belanosima"  # cobre Belanosima-Regular e Belanosima-SemiBold
# páginas variam a fonte dos bullets de diferenciais entre lotes de diagramação
DIFERENCIAIS_FONTS = {"MyriadPro-Regular", "Roboto-SemiBold"}

DIM_RE = re.compile(r"^\d+,\d+m$")
VARIANTE_RE = re.compile(r"^(.+?)\s*-\s*(\d{3,6})$")

AREA_MIN = 15000  # abaixo disso é ícone/selo, não foto
BG_AREA_RATIO = 0.6  # rect que cobre >=60% da página é fundo decorativo
MAX_ASPECT_RATIO = 2.5  # tiras estreitas (ex: coluna de ícones de diferenciais) não são foto


def load_exclude_xrefs():
    data = json.loads((CONFIG_DIR / "brand_exclude_xrefs.json").read_text(encoding="utf-8"))
    return set(data["xrefs"])


def extract_title(spans):
    title_spans = [s for s in spans if s["font"] == TITLE_FONT]
    title_spans.sort(key=lambda s: (round(s["bbox"][1], 0), s["bbox"][0]))
    text = " ".join(s["text"].strip() for s in title_spans if s["text"].strip())
    return re.sub(r"\s+", " ", text).strip()


def extract_breadcrumb(spans):
    # restringe ao topo da página (y0 < 150) pra não pegar "DIFERENCIAIS", que usa
    # a mesma fonte/tamanho mas fica no meio da página
    crumbs = [
        s for s in spans
        if s["font"].startswith(BREADCRUMB_FONT_PREFIX) and s["size"] >= 15 and s["bbox"][1] < 150
    ]
    crumbs.sort(key=lambda s: s["size"], reverse=True)
    ambiente = crumbs[0]["text"].strip() if len(crumbs) > 0 else None
    categoria = crumbs[1]["text"].strip() if len(crumbs) > 1 else None
    return ambiente, categoria


def extract_diferenciais(spans):
    bullets = [
        s for s in spans
        if s["font"] in DIFERENCIAIS_FONTS
        and 7 <= s["size"] <= 11
        and not s["text"].strip().isdigit()  # exclui número de página (mesma fonte em algumas páginas)
    ]
    bullets.sort(key=lambda s: (round(s["bbox"][1], 0), s["bbox"][0]))
    return [re.sub(r"\s+", " ", s["text"]).strip() for s in bullets if s["text"].strip()]


def extract_dims_and_variantes(spans):
    # candidatos: família Belanosima, tamanho ~10-12 (dimensão e variante coexistem aqui,
    # regular ou semibold dependendo do lote de diagramação da página)
    candidates = [
        s for s in spans
        if s["font"].startswith(BREADCRUMB_FONT_PREFIX) and 9.5 <= s["size"] <= 12.5
    ]

    dims = []
    variantes = []
    for s in candidates:
        text = s["text"].strip()
        if DIM_RE.match(text):
            dims.append({"text": text, "bbox": s["bbox"]})
        else:
            m = VARIANTE_RE.match(text)
            if m:
                variantes.append({"nome": m.group(1).strip(), "codigo": m.group(2), "imagem": None})

    dimensoes = label_dimensions(dims)
    return dimensoes, variantes


def label_dimensions(dims):
    """Heurística: a medida isolada (cluster de y próprio) é a altura; entre as
    outras duas (mesmo cluster de y), a de menor x é profundidade e a de maior x
    é largura — validado na página piloto. Se vierem só 2 (ex: sofás, que não
    imprimem altura), assume que são o par profundidade/largura sem altura. Se
    não vier exatamente 2 ou 3, não arrisca rótulo e devolve a lista bruta."""
    if not dims:
        return None

    by_y = sorted(dims, key=lambda d: d["bbox"][1])
    clusters = []
    for d in by_y:
        if clusters and abs(d["bbox"][1] - clusters[-1][-1]["bbox"][1]) < 30:
            clusters[-1].append(d)
        else:
            clusters.append([d])

    if len(dims) == 3 and len(clusters) == 2 and len(clusters[0]) == 1 and len(clusters[1]) == 2:
        altura = clusters[0][0]["text"]
        par = sorted(clusters[1], key=lambda d: d["bbox"][0])
        return {"altura": altura, "profundidade": par[0]["text"], "largura": par[1]["text"]}

    if len(dims) == 2 and len(clusters) == 1:
        par = sorted(clusters[0], key=lambda d: d["bbox"][0])
        return {"profundidade": par[0]["text"], "largura": par[1]["text"]}

    # não bateu nenhum padrão esperado — devolve bruto
    return {"_raw": [d["text"] for d in dims]}


def extract_images(page, exclude_xrefs):
    page_area = page.rect.width * page.rect.height
    candidates = []
    for img in page.get_images(full=True):
        xref = img[0]
        if xref in exclude_xrefs:
            continue
        rects = page.get_image_rects(xref)
        if not rects:
            continue
        r = rects[0]
        w, h = r.x1 - r.x0, r.y1 - r.y0
        area = w * h
        if area >= BG_AREA_RATIO * page_area:
            continue  # fundo full-bleed
        if area < AREA_MIN:
            continue  # ícone/selo pequeno
        if w == 0 or h == 0 or max(w, h) / min(w, h) > MAX_ASPECT_RATIO:
            continue  # tira estreita (coluna de ícones, ribbon, etc.)
        candidates.append({"xref": xref, "rect": r, "area": area})

    candidates.sort(key=lambda c: -c["area"])
    return candidates


def crop_image(page, rect, out_path, scale=3):
    pix = page.get_pixmap(clip=rect, matrix=fitz.Matrix(scale, scale))
    pix.save(str(out_path))


def process_category(slug: str, pdf_path: str, page_override=None):
    categorias = json.loads((CONFIG_DIR / "categorias.json").read_text(encoding="utf-8"))
    cat = next((c for c in categorias["categorias"] if c["slug"] == slug), None)
    if not cat:
        print(f"Categoria '{slug}' não encontrada em categorias.json")
        sys.exit(1)

    exclude_xrefs = load_exclude_xrefs()
    doc = fitz.open(pdf_path)

    page_ranges = page_override if page_override else cat["pdf_pages"]
    img_dir = OUTPUT_DIR / "images" / slug
    img_dir.mkdir(parents=True, exist_ok=True)

    produtos = []
    for start, end in page_ranges:
        for pdf_page in range(start, end + 1):
            page = doc[pdf_page - 1]
            layout, _ = classify_page(page)
            if layout != "hero_single":
                continue  # multi_grid fica pro extract_grid.py, table_reference pro extract_table.py

            d = page.get_text("dict")
            spans = [
                {**span, "bbox": span["bbox"]}
                for block in d.get("blocks", [])
                for line in block.get("lines", [])
                for span in line.get("spans", [])
            ]

            nome = extract_title(spans)
            if not nome:
                continue

            ambiente_label, categoria_label = extract_breadcrumb(spans)
            diferenciais = extract_diferenciais(spans)
            dimensoes, variantes = extract_dims_and_variantes(spans)
            if dimensoes is None or "_raw" in dimensoes:
                fallback = parse_dimensoes_fallback(page.get_text())
                if fallback:
                    dimensoes = fallback
            imagens = extract_images(page, exclude_xrefs)

            warnings = []
            if not imagens:
                warnings.append("sem imagens candidatas")
            if dimensoes and "_raw" in dimensoes:
                warnings.append("dimensões não rotuladas automaticamente")
            if not diferenciais:
                warnings.append("sem diferenciais extraídos")

            imagem_paths = []
            for i, img in enumerate(imagens[:4]):
                fname = f"p{pdf_page}_{i}_xref{img['xref']}.png"
                crop_image(page, img["rect"], img_dir / fname)
                imagem_paths.append(f"images/{slug}/{fname}")

            produtos.append({
                "source_pdf_page": pdf_page,
                "categoria_slug": slug,
                "ambiente_label": ambiente_label,
                "categoria_label": categoria_label,
                "nome": nome,
                "diferenciais": diferenciais,
                "dimensoes": dimensoes,
                "variantes": variantes,
                "imagens": imagem_paths,
                "extraction_warnings": warnings,
            })

    doc.close()

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    out_file = OUTPUT_DIR / f"{slug}.json"
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(produtos, f, ensure_ascii=False, indent=2)

    print(f"{len(produtos)} produtos extraídos de '{slug}' -> {out_file}")
    warned = [p for p in produtos if p["extraction_warnings"]]
    if warned:
        print(f"{len(warned)} produto(s) com avisos de extração (ver campo extraction_warnings)")

    return produtos


def main():
    args = sys.argv[1:]
    if not args:
        print("Uso: python common/extract_hero.py <categoria_slug> [--pages START-END] [--pdf caminho]")
        sys.exit(1)

    slug = args[0]
    pdf_path = DEFAULT_PDF
    page_override = None

    i = 1
    while i < len(args):
        if args[i] == "--pages" and i + 1 < len(args):
            start, end = args[i + 1].split("-")
            page_override = [[int(start), int(end)]]
            i += 2
        elif args[i] == "--pdf" and i + 1 < len(args):
            pdf_path = args[i + 1]
            i += 2
        else:
            i += 1

    process_category(slug, pdf_path, page_override)


if __name__ == "__main__":
    main()
