-- Sorteios da comunidade. Execute no SQL Editor do Supabase.
create table if not exists public.sorteios (
  id uuid primary key default gen_random_uuid(),
  criador_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  titulo text not null check (length(trim(titulo)) between 1 and 120),
  premio text not null check (length(trim(premio)) between 1 and 160),
  condicoes text not null check (length(trim(condicoes)) between 1 and 2000),
  descricao text not null default '' check (length(descricao) <= 2000),
  inicio timestamptz not null,
  fim timestamptz not null check (fim > inicio),
  ganhador_id uuid references auth.users(id) on delete set null,
  sorteado_em timestamptz,
  criado_em timestamptz not null default now()
);
create table if not exists public.sorteio_participantes (
  sorteio_id uuid not null references public.sorteios(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  criado_em timestamptz not null default now(),
  primary key (sorteio_id, usuario_id)
);
alter table public.sorteios enable row level security;
alter table public.sorteio_participantes enable row level security;
create policy "Sorteios visiveis" on public.sorteios for select to anon, authenticated using (fim > now() or criador_id = auth.uid());
create policy "Usuario cria sorteio" on public.sorteios for insert to authenticated with check (criador_id = auth.uid());
create policy "Criador edita sorteio" on public.sorteios for update to authenticated using (criador_id = auth.uid() and ganhador_id is null) with check (criador_id = auth.uid());
create policy "Usuario ve propria participacao" on public.sorteio_participantes for select to authenticated using (usuario_id = auth.uid());
create policy "Criador consulta participantes" on public.sorteio_participantes for select to authenticated using (exists (select 1 from public.sorteios s where s.id = sorteio_id and s.criador_id = auth.uid()));
create policy "Usuario participa autenticado" on public.sorteio_participantes for insert to authenticated with check (
  usuario_id = auth.uid() and exists (select 1 from public.sorteios s where s.id = sorteio_id and s.inicio <= now() and s.fim > now())
);
grant select on public.sorteios to anon, authenticated;
grant insert on public.sorteios to authenticated;
grant update (titulo, premio, condicoes, descricao, inicio, fim, ganhador_id, sorteado_em) on public.sorteios to authenticated;
grant select, insert on public.sorteio_participantes to authenticated;
