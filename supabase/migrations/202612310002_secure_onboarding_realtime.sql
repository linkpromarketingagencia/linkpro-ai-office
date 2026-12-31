-- Secure onboarding and grants for the initial tenant schema.
revoke all on function public.is_org_member(uuid) from public, anon;
revoke all on function public.is_org_admin(uuid) from public, anon;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.is_org_admin(uuid) to authenticated;

create or replace function public.create_workspace(
  workspace_name text,
  workspace_slug text,
  first_project_name text
)
returns table (organization_id uuid, project_id uuid)
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
declare
  new_org_id uuid;
  new_project_id uuid;
  caller_id uuid := auth.uid();
begin
  if caller_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if nullif(trim(workspace_name), '') is null
     or nullif(trim(workspace_slug), '') is null
     or nullif(trim(first_project_name), '') is null then
    raise exception 'Workspace and project names are required' using errcode = '22023';
  end if;

  insert into public.organizations(name, slug)
  values (trim(workspace_name), lower(trim(workspace_slug)))
  returning id into new_org_id;

  insert into public.memberships(organization_id, user_id, role)
  values (new_org_id, caller_id, 'owner');

  insert into public.projects(organization_id, name, kind, created_by)
  values (new_org_id, trim(first_project_name), 'linkpro', caller_id)
  returning id into new_project_id;

  return query select new_org_id, new_project_id;
end;
$$;

revoke all on function public.create_workspace(text, text, text) from public, anon;
grant execute on function public.create_workspace(text, text, text) to authenticated;

alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.task_events;
alter publication supabase_realtime add table public.approvals;
