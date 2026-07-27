"""
Stage 2b — extrator pro layout "multi_grid" (2 produtos por página, layout em
2 colunas), confirmado em TODAS as 23 páginas multi_grid do catálogo (nenhuma
tem mais que 2 blocos "DIFERENCIAIS" — ver classify.py).

Dois sub-layouts:

1) Coluna dupla padrão — 2 produtos totalmente independentes lado a lado,
   cada um com seu próprio título (fonte DolceVitaLight). Detecção: existe
   um título de cada lado do ponto médio horizontal da página. Reaproveita
   as mesmas funções de extract_hero.py, só que com os spans/imagens
   filtrados pra cada metade.

2) "Conjunto" (mesa + cadeiras, só ocorre dentro de "mesas"/SALA DE JANTAR)
   — 1 produto combinado (ex: "Mesa Sintonia 1,70 c/6 Cadeiras Téssera") com
   2 blocos de diferenciais/dimensões (um por peça do conjunto). Detecção:
   só existe título de UM lado da página. Aqui não tentamos separar qual
   diferencial pertence a qual peça — o diferencial sai como lista única
   (mesa+cadeira juntos), e a dimensão sai via fallback de texto rotulado
   (common/dimensoes.py), que já separa em "por_componente" quando o PDF usa
   cabeçalho "Mesa:"/"Cadeira:" explícito. No formato inline sem cabeçalho
   (usado só em 2 páginas: Nevada/Montreal e outra semelhante), o fallback
   captura só o 1º conjunto de medidas — fica marcado em
   extraction_warnings pra revisão manual do 2º.

Página de fronteira entre 2 categorias (ex: pág. 160 tem Fruteira à esquerda
e Balcão à direita — layout_family multi_grid não respeita perfeitamente os
limites de pdf_pages de cada categoria): ver BOUNDARY_OVERRIDES.

Uso:
  python common/extract_grid.py <categoria_slug> [--pages START-END] [--pdf caminho]

O resultado é MESCLADO com output/<slug>.json existente (produtos com o
mesmo source_pdf_page+nome são substituídos, o resto é preservado) — rodar
depois de extract_hero.py pra completar as páginas hero_single da mesma
categoria com as páginas em grid.
"""

import sys
import json
from pathlib import Path

import fitz

from classify import classify_page
from dimensoes import parse_dimensoes_fallback
from extract_hero import (
    TITLE_FONT,
    extract_title,
    extract_breadcrumb,
    extract_diferenciais,
    extract_dims_and_variantes,
    extract_images,
    crop_image,
    load_exclude_xrefs,
)

DEFAULT_PDF = r"F:\Cat_HIPER_2026_Interativo.pdf"
ROOT = Path(__file__).resolve().parent.parent
CONFIG_DIR = ROOT / "config"
OUTPUT_DIR = ROOT / "output"

# páginas onde o layout de 2 colunas mistura produtos de 2 categorias
# diferentes — mantém só o lado que pertence à categoria sendo processada.
BOUNDARY_OVERRIDES = {
    ("fruteiras", 160): "left",       # esquerda = Régia (fruteira); direita = Viena (balcão)
    ("balcoes-pias", 160): "right",   # direita = Viena (balcão); esquerda fica pra fruteiras
}


def spans_in_half(spans, mid_x, side):
    if side == "left":
        return [s for s in spans if s["bbox"][0] < mid_x]
    return [s for s in spans if s["bbox"][0] >= mid_x]


def images_in_half(images, mid_x, side):
    def center_x(img):
        r = img["rect"]
        return (r.x0 + r.x1) / 2

    if side == "left":
        return [i for i in images if center_x(i) < mid_x]
    return [i for i in images if center_x(i) >= mid_x]


def build_produto(slug, pdf_page, spans, imagens_candidatas, exclude_xrefs, page, img_dir, extra_warnings=None):
    nome = extract_title(spans)
    if not nome:
        return None

    ambiente_label, categoria_label = extract_breadcrumb(spans)
    diferenciais = extract_diferenciais(spans)
    dimensoes, variantes = extract_dims_and_variantes(spans)
    # fallback de texto rotulado (quando aplicável) é aplicado pelo chamador,
    # que sabe se o texto pode ser isolado com segurança à metade da página.

    warnings = list(extra_warnings or [])
    if not imagens_candidatas:
        warnings.append("sem imagens candidatas")
    if dimensoes and "_raw" in dimensoes:
        warnings.append("dimensões não rotuladas automaticamente")
    if not diferenciais:
        warnings.append("sem diferenciais extraídos")

    imagem_paths = []
    for i, img in enumerate(imagens_candidatas[:4]):
        fname = f"p{pdf_page}_{i}_xref{img['xref']}.png"
        crop_image(page, img["rect"], img_dir / fname)
        imagem_paths.append(f"images/{slug}/{fname}")

    return {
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
    }


def process_page_2col(slug, pdf_page, page, spans, exclude_xrefs, img_dir, mid_x):
    imagens_all = extract_images(page, exclude_xrefs)
    lados = ["left", "right"]

    override = BOUNDARY_OVERRIDES.get((slug, pdf_page))
    if override:
        lados = [override]

    produtos = []
    for lado in lados:
        spans_lado = spans_in_half(spans, mid_x, lado)
        imagens_lado = images_in_half(imagens_all, mid_x, lado)
        produto = build_produto(slug, pdf_page, spans_lado, imagens_lado, exclude_xrefs, page, img_dir)
        if produto is None:
            continue

        if produto["dimensoes"] is None or "_raw" in produto["dimensoes"]:
            # fallback de texto, escopado à metade: reconstrói o texto da
            # metade a partir dos próprios spans (preserva a ordem de leitura
            # aproximada por y depois x) em vez de usar page.get_text() inteiro,
            # senão o fallback bebe números da outra coluna.
            spans_ordenados = sorted(spans_lado, key=lambda s: (round(s["bbox"][1]), s["bbox"][0]))
            texto_lado = "\n".join(s["text"] for s in spans_ordenados)
            fallback = parse_dimensoes_fallback(texto_lado)
            if fallback:
                produto["dimensoes"] = fallback
                if "dimensões não rotuladas automaticamente" in produto["extraction_warnings"]:
                    produto["extraction_warnings"].remove("dimensões não rotuladas automaticamente")

        produtos.append(produto)

    return produtos


def process_page_conjunto(slug, pdf_page, page, spans, exclude_xrefs, img_dir):
    nome = extract_title(spans)
    if not nome:
        return []

    ambiente_label, categoria_label = extract_breadcrumb(spans)
    diferenciais = extract_diferenciais(spans)
    imagens = extract_images(page, exclude_xrefs)

    dimensoes = parse_dimensoes_fallback(page.get_text())
    warnings = ["produto tipo conjunto (mesa+cadeiras) — diferenciais combinam as 2 peças"]
    if dimensoes is None:
        warnings.append("dimensões não encontradas")
    elif "por_componente" not in dimensoes:
        warnings.append("só a 1ª peça do conjunto teve dimensão capturada — conferir a 2ª manualmente")
    if not imagens:
        warnings.append("sem imagens candidatas")

    _, variantes = extract_dims_and_variantes(spans)

    imagem_paths = []
    for i, img in enumerate(imagens[:4]):
        fname = f"p{pdf_page}_{i}_xref{img['xref']}.png"
        crop_image(page, img["rect"], img_dir / fname)
        imagem_paths.append(f"images/{slug}/{fname}")

    return [{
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
    }]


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

    novos_produtos = []
    for start, end in page_ranges:
        for pdf_page in range(start, end + 1):
            page = doc[pdf_page - 1]
            layout, _ = classify_page(page)
            if layout != "multi_grid":
                continue

            d = page.get_text("dict")
            spans = [
                {**span, "bbox": span["bbox"]}
                for block in d.get("blocks", [])
                for line in block.get("lines", [])
                for span in line.get("spans", [])
            ]

            mid_x = page.rect.width / 2
            titulos_esq = [s for s in spans if s["font"] == TITLE_FONT and s["bbox"][0] < mid_x]
            titulos_dir = [s for s in spans if s["font"] == TITLE_FONT and s["bbox"][0] >= mid_x]

            if titulos_esq and titulos_dir:
                produtos_pagina = process_page_2col(slug, pdf_page, page, spans, exclude_xrefs, img_dir, mid_x)
            else:
                produtos_pagina = process_page_conjunto(slug, pdf_page, page, spans, exclude_xrefs, img_dir)

            novos_produtos.extend(produtos_pagina)

    doc.close()

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    out_file = OUTPUT_DIR / f"{slug}.json"
    existentes = json.loads(out_file.read_text(encoding="utf-8")) if out_file.exists() else []

    # mescla: substitui produtos da mesma página+nome (re-execução idempotente),
    # preserva os que vieram de outras páginas (ex: as hero_single já extraídas)
    chaves_novas = {(p["source_pdf_page"], p["nome"]) for p in novos_produtos}
    combinados = [p for p in existentes if (p["source_pdf_page"], p["nome"]) not in chaves_novas]
    combinados.extend(novos_produtos)
    combinados.sort(key=lambda p: p["source_pdf_page"])

    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(combinados, f, ensure_ascii=False, indent=2)

    print(f"{len(novos_produtos)} produto(s) de grid extraído(s) de '{slug}' -> {out_file} ({len(combinados)} produtos no total)")
    warned = [p for p in novos_produtos if p["extraction_warnings"]]
    if warned:
        print(f"{len(warned)} produto(s) com avisos de extração (ver campo extraction_warnings)")

    return combinados


def main():
    args = sys.argv[1:]
    if not args:
        print("Uso: python common/extract_grid.py <categoria_slug> [--pages START-END] [--pdf caminho]")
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
