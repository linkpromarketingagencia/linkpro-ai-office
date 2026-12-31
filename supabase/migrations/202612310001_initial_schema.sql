-- LinkPro AI Office — initial multi-tenant schema
create extension if not exists pgcrypto;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table public.memberships (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member')),
  created_at timestamptz not null default now(),
  primary key (organization_id,user_id)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  kind text not null default 'independent' check (kind in ('linkpro','independent')),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.agent_definitions (
  id smallint primary key check (id between 1 and 12),
  agent_key text not null unique,
  display_name text not null,
  role text not null,
  specialty text not null,
  enabled boolean not null default true
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  parent_task_id uuid references public.tasks(id) on delete set null,
  assigned_agent_id smallint references public.agent_definitions(id),
  created_by uuid not null default auth.uid() references auth.users(id),
  title text not null,
  instructions text not null,
  status text not null default 'queued' check (status in ('queued','planning','working','waiting_approval','completed','failed','cancelled')),
  result jsonb,
  error_message text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);

create table public.task_events (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  action text not null,
  requested_by uuid not null references auth.users(id),
  approved_by uuid references auth.users(id),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.usage_records (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  provider text not null,
  model text,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  cost_usd numeric(12,6) not null default 0,
  created_at timestamptz not null default now()
);

create index tasks_org_project_created_idx on public.tasks(organization_id,project_id,created_at desc);
create index tasks_status_idx on public.tasks(status);
create index task_events_org_created_idx on public.task_events(organization_id,created_at desc);
create index approvals_org_status_idx on public.approvals(organization_id,status);

create or replace function public.is_org_member(target_org uuid)
returns boolean
language sql stable security definer
set search_path = ''
set row_security = off
as $$
  select exists (
    select 1 from public.memberships m
    where m.organization_id = target_org and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_org_admin(target_org uuid)
returns boolean
language sql stable security definer
set search_path = ''
set row_security = off
as $$
  select exists (
    select 1 from public.memberships m
    where m.organization_id = target_org and m.user_id = (select auth.uid()) and m.role in ('owner','admin')
  );
$$;

alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.projects enable row level security;
alter table public.agent_definitions enable row level security;
alter table public.tasks enable row level security;
alter table public.task_events enable row level security;
alter table public.approvals enable row level security;
alter table public.usage_records enable row level security;

create policy "members can view their organizations" on public.organizations
for select to authenticated using (public.is_org_member(id));

create policy "members can view memberships in their organizations" on public.memberships
for select to authenticated using (public.is_org_member(organization_id));

create policy "admins can manage memberships" on public.memberships
for all to authenticated using (public.is_org_admin(organization_id))
with check (public.is_org_admin(organization_id));

create policy "members can view projects" on public.projects
for select to authenticated using (public.is_org_member(organization_id));

create policy "admins can create projects" on public.projects
for insert to authenticated with check (public.is_org_admin(organization_id) and created_by = (select auth.uid()));

create policy "admins can update projects" on public.projects
for update to authenticated using (public.is_org_admin(organization_id))
with check (public.is_org_admin(organization_id));

create policy "admins can delete projects" on public.projects
for delete to authenticated using (public.is_org_admin(organization_id));

create policy "signed-in users can view agent catalog" on public.agent_definitions
for select to authenticated using (true);

create policy "members can view tasks" on public.tasks
for select to authenticated using (public.is_org_member(organization_id));

create policy "members can create tasks" on public.tasks
for insert to authenticated with check (
  public.is_org_member(organization_id)
  and created_by = (select auth.uid())
  and exists (select 1 from public.projects p where p.id = tasks.project_id and p.organization_id = tasks.organization_id)
);

create policy "admins can update tasks" on public.tasks
for update to authenticated using (public.is_org_admin(organization_id))
with check (public.is_org_admin(organization_id));

create policy "members can view task events" on public.task_events
for select to authenticated using (public.is_org_member(organization_id));

create policy "members can view approvals" on public.approvals
for select to authenticated using (public.is_org_member(organization_id));

create policy "members can request approvals" on public.approvals
for insert to authenticated with check (
  public.is_org_member(organization_id) and requested_by = (select auth.uid())
);

create policy "admins can decide approvals" on public.approvals
for update to authenticated using (public.is_org_admin(organization_id))
with check (public.is_org_admin(organization_id) and approved_by = (select auth.uid()));

create policy "admins can view usage" on public.usage_records
for select to authenticated using (public.is_org_admin(organization_id));

insert into public.agent_definitions(id,agent_key,display_name,role,specialty) values
(1,'director','Diretor','Diretor de operações','Coordenação e distribuição de tarefas'),
(2,'researcher','Espião','Pesquisador de mercado','Pesquisa de empresas e oportunidades'),
(3,'strategist','Estrategista','Estrategista','Planejamento e posicionamento'),
(4,'copywriter','Copywriter','Redator publicitário','Textos, campanhas e mensagens'),
(5,'video_editor','Editor de vídeo','Editor audiovisual','Roteiros e edição de vídeo'),
(6,'motion_designer','Motion designer','Motion designer','Animação e identidade em movimento'),
(7,'social_media','Social media','Gestor de redes sociais','Calendário editorial e comunidade'),
(8,'carousel_designer','Designer de carrossel','Designer de conteúdo','Carrosséis e peças para redes'),
(9,'web_designer','Designer de página','Web designer','Sites, landing pages e UX'),
(10,'traffic_manager','Gestor de tráfego','Especialista em mídia paga','Campanhas e análise de anúncios'),
(11,'sales','Comercial','Executivo comercial','Qualificação e relacionamento'),
(12,'it_engineer','Cara da TI','Engenheiro de tecnologia','Sistemas, integrações e suporte')
on conflict (id) do nothing;

-- Realtime publication is intentionally configured after project creation and schema verification.
