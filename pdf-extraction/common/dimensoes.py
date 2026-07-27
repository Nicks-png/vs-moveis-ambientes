"""
Parser de fallback para dimensões em texto rotulado — usado quando o método
posicional principal (3 números isolados perto uns dos outros, ver
extract_hero.label_dimensions) não encontra nada ou não bate o padrão de 3.

Cobre os formatos rotulados encontrados no catálogo, todos variações de
"rótulo: número m":
  - Flat, sem componente: "Medidas: A: 1,03m, L: 1,03m e P: 2,01m"
    (camas, colchões, alguns sofás) — funciona com "A/L/P" abreviado ou
    "Altura/Largura/Profundidade" por extenso, maiúsculo ou minúsculo.
  - Componente com cabeçalho próprio, ex. página de conjunto mesa+cadeiras:
    "Mesa:\\nAltura: 0,78m\\nLargura: 1,70m\\nProfundidade: 0,80m\\nCadeira:\\n..."
  - Componente repetido com valor direto (sem sub-rótulo A/L/P), ex. balcão
    com armário+peça inferior: "Armário: 0,44m ... Balcão: 0,81m ...
    Armário: 1,20m ... Balcão: 1,18m ..." — os valores de cada rótulo
    repetido são posicionais (1º=altura, 2º=largura, 3º=profundidade),
    seguindo a mesma ordem de leitura usada em todo o catálogo.

Uso típico: chamar como fallback quando `dimensoes` ficou None ou "_raw"
depois da extração posicional.
"""

import re

CANON = {
    "a": "altura", "altura": "altura",
    "l": "largura", "largura": "largura",
    "p": "profundidade", "profundidade": "profundidade",
}

_ORDEM = ("altura", "largura", "profundidade")

TOKEN_RE = re.compile(
    r'(?P<header>^[A-Za-zÀ-ÿ]+):\s*$'
    r'|(?P<label>[A-Za-zÀ-ÿ]+)\s*:\s*(?P<val>\d+,\d+)\s*m',
    re.MULTILINE,
)


def parse_dimensoes_fallback(texto: str):
    """Retorna um dict de dimensões rotuladas a partir de texto bruto, ou None
    se nenhum padrão reconhecido for encontrado.

    Formato de retorno:
      - {"altura": "1,03m", "largura": "1,03m", "profundidade": "2,01m"} pro
        caso flat (um único conjunto de medidas).
      - {"por_componente": {"Mesa": {...}, "Cadeira": {...}}} quando o texto
        descreve mais de um componente (conjuntos, balcão+armário etc).
    """
    componentes: dict[str, dict[str, str]] = {}
    soltos: dict[str, str] = {}
    atual = None

    for m in TOKEN_RE.finditer(texto):
        if m.group("header"):
            nome = m.group("header").strip().capitalize()
            atual = nome
            componentes.setdefault(nome, {})
            continue

        label = m.group("label").lower()
        val = m.group("val") + "m"
        canon = CANON.get(label)

        if canon:
            if atual is not None:
                componentes[atual][canon] = val
            else:
                soltos.setdefault(canon, val)
        else:
            nome = m.group("label").strip().capitalize()
            comp = componentes.setdefault(nome, {})
            vistos = [k for k in _ORDEM if k in comp]
            if len(vistos) < 3:
                comp[_ORDEM[len(vistos)]] = val
            atual = None

    if componentes and any(componentes.values()):
        return {"por_componente": componentes}
    if soltos:
        return soltos
    return None
