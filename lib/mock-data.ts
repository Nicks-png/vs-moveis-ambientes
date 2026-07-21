import type { Ambiente, Categoria, Produto } from "@/lib/types";

// Dados de exemplo usados como fallback local antes do Supabase estar
// configurado/populado — nunca usados se a consulta real retornar algo.

export const mockAmbientes: Ambiente[] = [
  { id: "amb-dormitorio", nome: "Dormitório", slug: "dormitorio", ordem: 1, created_at: "" },
  { id: "amb-sala", nome: "Sala", slug: "sala", ordem: 2, created_at: "" },
  { id: "amb-cozinha", nome: "Cozinha", slug: "cozinha", ordem: 3, created_at: "" },
];

export const mockCategorias: Categoria[] = [
  {
    id: "cat-guarda-roupas",
    ambiente_id: "amb-dormitorio",
    nome: "Guarda-Roupas",
    slug: "guarda-roupas",
    ordem: 1,
    created_at: "",
    ambiente: mockAmbientes[0],
  },
  {
    id: "cat-sofas",
    ambiente_id: "amb-sala",
    nome: "Sofás",
    slug: "sofas",
    ordem: 1,
    created_at: "",
    ambiente: mockAmbientes[1],
  },
];

export const mockProdutos: Produto[] = [
  {
    id: "prod-evolution",
    categoria_id: "cat-guarda-roupas",
    nome: "Evolution 2.4 6 Portas Reflecta",
    descricao:
      "Guarda-roupa amplo com portas em vidro reflecta, iluminação interna em LED e colmeia central.",
    diferenciais: [
      "Puxadores ecológicos",
      "Colmeia central",
      "Iluminação interna em LED",
      "Cabideiro de alumínio",
      "Portas em vidro reflecta",
      "Rodapé inteligente",
    ],
    dimensoes: { altura: "2,33m", largura: "2,31m", profundidade: "0,56m" },
    preco: null,
    mostrar_preco: false,
    imagens: [],
    slug: "evolution-2-4-6-portas-reflecta",
    ativo: true,
    destaque: true,
    created_at: "",
    updated_at: "",
    categoria: mockCategorias[0],
    variantes: [
      { id: "v1", produto_id: "prod-evolution", nome: "Castanho/Nude", codigo: "63870", imagem: null, ordem: 1, created_at: "" },
      { id: "v2", produto_id: "prod-evolution", nome: "Freijó/Sued", codigo: "64110", imagem: null, ordem: 2, created_at: "" },
    ],
  },
];
