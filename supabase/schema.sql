-- VS Móveis & Ambientes — schema inicial
-- Rodar no SQL editor do projeto Supabase.

create table if not exists public.ambientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  slug text unique not null,
  ordem int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.categorias (
  id uuid primary key default gen_random_uuid(),
  ambiente_id uuid not null references public.ambientes(id) on delete restrict,
  nome text not null,
  slug text unique not null,
  ordem int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists categorias_ambiente_id_idx on public.categorias(ambiente_id);

create table if not exists public.produtos (
  id uuid primary key default gen_random_uuid(),
  categoria_id uuid not null references public.categorias(id) on delete restrict,
  nome text not null,
  descricao text not null default '',
  diferenciais text[] not null default '{}',
  dimensoes jsonb,
  preco numeric(10,2),
  mostrar_preco boolean not null default false,
  imagens text[] not null default '{}',
  slug text unique not null,
  ativo boolean not null default true,
  destaque boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists produtos_categoria_id_idx on public.produtos(categoria_id);
create index if not exists produtos_ativo_idx on public.produtos(ativo);

create table if not exists public.produto_variantes (
  id uuid primary key default gen_random_uuid(),
  produto_id uuid not null references public.produtos(id) on delete cascade,
  nome text not null,
  codigo text not null,
  imagem text,
  ordem int not null default 0,
  created_at timestamptz not null default now(),
  unique (produto_id, codigo)
);
create index if not exists produto_variantes_produto_id_idx on public.produto_variantes(produto_id);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  produto_id uuid references public.produtos(id) on delete set null,
  produto_nome text not null,
  variante_nome text,
  nome text not null,
  telefone text not null,
  cidade text,
  tipo_cliente text not null default 'consumidor_final'
    check (tipo_cliente in ('consumidor_final', 'lojista_revendedor')),
  mensagem text,
  status text not null default 'novo'
    check (status in ('novo', 'em_contato', 'convertido', 'perdido')),
  created_at timestamptz not null default now()
);
create index if not exists leads_status_idx on public.leads(status);
create index if not exists leads_created_at_idx on public.leads(created_at desc);

-- Trigger simples pra manter updated_at em dia em produtos
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists produtos_set_updated_at on public.produtos;
create trigger produtos_set_updated_at
  before update on public.produtos
  for each row execute function public.set_updated_at();

-- RLS
alter table public.ambientes enable row level security;
create policy "Ambientes públicos" on public.ambientes for select using (true);
create policy "Admin CRUD ambientes" on public.ambientes for all using (auth.role() = 'authenticated');

alter table public.categorias enable row level security;
create policy "Categorias públicas" on public.categorias for select using (true);
create policy "Admin CRUD categorias" on public.categorias for all using (auth.role() = 'authenticated');

alter table public.produtos enable row level security;
create policy "Produtos visíveis publicamente" on public.produtos for select using (ativo = true);
create policy "Admin CRUD produtos" on public.produtos for all using (auth.role() = 'authenticated');

alter table public.produto_variantes enable row level security;
create policy "Variantes visíveis quando produto ativo" on public.produto_variantes for select
  using (exists (select 1 from public.produtos p where p.id = produto_variantes.produto_id and p.ativo = true));
create policy "Admin CRUD variantes" on public.produto_variantes for all using (auth.role() = 'authenticated');

alter table public.leads enable row level security;
create policy "Qualquer pessoa pode enviar lead" on public.leads for insert with check (true);
create policy "Admin lê leads" on public.leads for select using (auth.role() = 'authenticated');
create policy "Admin atualiza status de leads" on public.leads for update using (auth.role() = 'authenticated');

-- Storage
insert into storage.buckets (id, name, public)
values ('produtos', 'produtos', true)
on conflict (id) do nothing;

create policy "Imagens públicas" on storage.objects for select using (bucket_id = 'produtos');
create policy "Admin pode fazer upload" on storage.objects for insert
  with check (bucket_id = 'produtos' and auth.role() = 'authenticated');
create policy "Admin pode deletar imagens" on storage.objects for delete
  using (bucket_id = 'produtos' and auth.role() = 'authenticated');
