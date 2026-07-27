"""
Stage 2c — extrator pro layout "table_reference" (bases-conjugados / Base Box),
a única categoria desse tipo no catálogo.

Investigação nas 3 páginas reais (114-116) mostrou que só a ÚLTIMA delas é de
fato "não extraível" (códigos só existem numa tabela renderizada como imagem
em outro lugar do catálogo físico, não como texto neste PDF). As outras 2 têm
título + lista de variantes em texto normal, só que sem bloco "DIFERENCIAIS"
(por isso classify.py marcava a categoria inteira como "empty"/"table_reference"
no agregado, mas por página o quadro é misto):

  - "Base Baú" (pág. 114): variantes no formato "Tamanho - Cor - código"
  - "Conjugado Ortopédico" (pág. 115): variantes no formato
    "Tamanho - dimensão - Cor - código"
  - "Casal e Solteiro" (pág. 116): sem nenhum código em texto, só 8 fotos de
    opções de estrutura com a legenda repetida "Códigos ver na tabela" — vira
    1 produto com as 8 fotos na galeria e SEM variantes (código é obrigatório
    e único no schema, não dá pra inventar um) — fica um aviso forte pedindo
    conferência manual da tabela do fabricante.

Uso:
  python common/extract_table.py <categoria_slug> [--pages START-END] [--pdf caminho]
"""

import re
import sys
import json
from pathlib import Path

import fitz

from extract_hero import TITLE_FONT, extract_title, extract_images, crop_image, load_exclude_xrefs

DEFAULT_PDF = r"F:\Cat_HIPER_2026_Interativo.pdf"
ROOT = Path(__file__).resolve().parent.parent
CONFIG_DIR = ROOT / "config"
OUTPUT_DIR = ROOT / "output"

VARIANTE_LINHA_RE = re.compile(r"^(\d{3,6})$")


def parse_variante_line(text: str):
    """'Casal - Bege - 63091' ou 'Casal - 138x45 - Marrom - 63708' -> variante.
    Divide por '-' tolerando espaçamento inconsistente do PDF fonte; a última
    parte precisa ser um código numérico de 3-6 dígitos."""
    partes = [p.strip() for p in text.split("-") if p.strip()]
    if len(partes) < 2 or not VARIANTE_LINHA_RE.match(partes[-1]):
        return None
    codigo = partes[-1]
    tamanho = partes[0]
    meio = " - ".join(partes[1:-1])
    nome = f"{tamanho} - {meio}" if meio else tamanho
    return {"nome": nome, "codigo": codigo, "imagem": None}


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

            texto = page.get_text()
            sem_codigo = texto.lower().count("ver na tabela") >= 2

            linhas_candidatas = [
                s["text"].strip() for s in spans
                if s["font"].startswith("Belanosima") and 9.5 <= s["size"] <= 12.5
            ]
            variantes = []
            if not sem_codigo:
                for linha in linhas_candidatas:
                    v = parse_variante_line(linha)
                    if v:
                        variantes.append(v)

            imagens = extract_images(page, exclude_xrefs)
            limite = len(imagens) if sem_codigo else 4

            warnings = []
            if sem_codigo:
                warnings.append(
                    "sem códigos extraíveis do PDF — catálogo só diz \"ver na tabela\"; "
                    "conferir tabela do fabricante e cadastrar variantes manualmente"
                )
            if not imagens:
                warnings.append("sem imagens candidatas")
            if not variantes and not sem_codigo:
                warnings.append("sem variantes extraídas")

            imagem_paths = []
            for i, img in enumerate(imagens[:limite]):
                fname = f"p{pdf_page}_{i}_xref{img['xref']}.png"
                crop_image(page, img["rect"], img_dir / fname)
                imagem_paths.append(f"images/{slug}/{fname}")

            produtos.append({
                "source_pdf_page": pdf_page,
                "categoria_slug": slug,
                "ambiente_label": None,
                "categoria_label": None,
                "nome": nome,
                "diferenciais": [],
                "dimensoes": None,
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
        print("Uso: python common/extract_table.py <categoria_slug> [--pages START-END] [--pdf caminho]")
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
