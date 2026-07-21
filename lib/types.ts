export type Ambiente = {
  id: string;
  nome: string;
  slug: string;
  ordem: number;
  created_at: string;
};

export type Categoria = {
  id: string;
  ambiente_id: string;
  nome: string;
  slug: string;
  ordem: number;
  created_at: string;
  ambiente?: Ambiente;
};

export type Dimensoes = {
  altura?: string;
  largura?: string;
  profundidade?: string;
  [key: string]: string | undefined;
};

export type Produto = {
  id: string;
  categoria_id: string;
  nome: string;
  descricao: string;
  diferenciais: string[];
  dimensoes: Dimensoes | null;
  preco: number | null;
  mostrar_preco: boolean;
  imagens: string[];
  slug: string;
  ativo: boolean;
  destaque: boolean;
  created_at: string;
  updated_at: string;
  categoria?: Categoria;
  variantes?: ProdutoVariante[];
};

export type ProdutoVariante = {
  id: string;
  produto_id: string;
  nome: string;
  codigo: string;
  imagem: string | null;
  ordem: number;
  created_at: string;
};

export type TipoCliente = "consumidor_final" | "lojista_revendedor";
export type LeadStatus = "novo" | "em_contato" | "convertido" | "perdido";

export type Lead = {
  id: string;
  produto_id: string | null;
  produto_nome: string;
  variante_nome: string | null;
  nome: string;
  telefone: string;
  cidade: string | null;
  tipo_cliente: TipoCliente;
  mensagem: string | null;
  status: LeadStatus;
  created_at: string;
};
