"""
Stage 1 — classifica o layout de cada página de cada categoria.

Regras:
  - table_reference: texto contém "ver na tabela" (repetido, sem dimensão/diferencial extraível)
  - multi_grid: mais de 1 span de título grande (>= 20pt) na página → múltiplos produtos
  - hero_single: exatamente 1 span de título grande → um produto por página (caso comum)
  - empty: nenhum span de título grande encontrado (página de abertura de seção, etc.)

Uso:
  python common/classify.py [caminho_do_pdf]
"""

import sys
import json
from pathlib import Path
from collections import Counter

import fitz

DEFAULT_PDF = r"F:\Cat_HIPER_2026_Interativo.pdf"
CONFIG_DIR = Path(__file__).resolve().parent.parent / "config"
OUTPUT_DIR = Path(__file__).resolve().parent.parent / "output"

# "DIFERENCIAIS" é o cabeçalho fixo de cada bloco de produto (fonte Belanosima-Regular).
# Título de produto usa a fonte DolceVitaLight mas quebra em múltiplos spans quando o
# nome é longo (ex: "KONRAD CANTO 3,25 DUPLO " + "MOLEJO  " são 2 spans, 1 produto só) —
# contar spans de título superestima. Contar "DIFERENCIAIS" é exato: 1 ocorrência por
# bloco de produto, validado em amostras de dormitório/sala/cozinha/utilidades.
PRODUCT_MARKER = "DIFERENCIAIS"


def classify_page(page) -> tuple[str, int]:
    text = page.get_text()
    if text.lower().count("ver na tabela") >= 2:
        return "table_reference", 0

    product_blocks = text.count(PRODUCT_MARKER)

    if product_blocks == 0:
        return "empty", product_blocks
    if product_blocks == 1:
        return "hero_single", product_blocks
    return "multi_grid", product_blocks


def main():
    pdf_path = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_PDF
    categorias = json.loads((CONFIG_DIR / "categorias.json").read_text(encoding="utf-8"))

    doc = fitz.open(pdf_path)
    results = {}

    for cat in categorias["categorias"]:
        slug = cat["slug"]
        page_classes = []
        for start, end in cat["pdf_pages"]:
            for pdf_page in range(start, end + 1):
                page = doc[pdf_page - 1]
                layout, spans = classify_page(page)
                page_classes.append({"pdf_page": pdf_page, "layout": layout, "title_spans": spans})

        counts = Counter(p["layout"] for p in page_classes)
        dominant = counts.most_common(1)[0][0] if counts else "empty"
        results[slug] = {
            "dominant_layout": dominant,
            "layout_counts": dict(counts),
            "pages": page_classes,
        }
        print(f"{slug:30s} -> {dominant:16s} {dict(counts)}")

    doc.close()
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT_DIR / "classification.json", "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    print(f"\nSalvo em {OUTPUT_DIR / 'classification.json'}")


if __name__ == "__main__":
    main()
