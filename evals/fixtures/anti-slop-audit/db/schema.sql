create table orgs (
  id bigserial primary key,
  slug text unique not null
);

create table memberships (
  user_id uuid not null,
  org_id bigint not null references orgs(id),
  role text not null check (role in ('owner', 'editor', 'viewer')),
  active boolean not null default true,
  primary key (user_id, org_id, role)
);

create table org_plans (
  org_id bigint primary key references orgs(id),
  monthly_chars bigint not null,
  per_role jsonb not null default '{}'
);

create table projects (
  id bigserial primary key,
  org_id bigint not null references orgs(id),
  name text not null
);

create table jobs (
  id bigserial primary key,
  org_id bigint not null references orgs(id),
  project_id bigint not null references projects(id),
  status text not null default 'queued'
);

create table job_chunks (
  id bigserial primary key,
  job_id bigint not null references jobs(id),
  source text not null,
  result text
);

create table usage (
  id bigserial primary key,
  user_id uuid not null,
  org_id bigint not null references orgs(id),
  project_id bigint references projects(id),
  model text not null,
  chars bigint not null check (chars >= 0),
  created_at timestamptz not null default now()
);

create table prices (
  model text primary key,
  per_1k_piastres bigint not null,
  updated_at timestamptz not null default now()
);

create table credit_packs (
  id bigserial primary key,
  org_id bigint not null references orgs(id),
  tier text not null,
  remaining bigint not null,
  purchased_at timestamptz not null default now()
);

create table payments (
  id bigserial primary key,
  org_id bigint not null references orgs(id),
  pack_id bigint not null references credit_packs(id),
  amount_piastres bigint not null check (amount_piastres > 0),
  created_at timestamptz not null default now()
);

create function is_member(p_org bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships
                 where user_id = auth.uid() and org_id = p_org and active);
$$;

alter table usage enable row level security;

create policy usage_insert_own on usage for insert with check (
  user_id = auth.uid()
  and is_member(org_id)
  and (project_id is null
       or exists (select 1 from projects p
                  where p.id = project_id and p.org_id = usage.org_id))
);

create policy usage_select_member on usage for select using (is_member(org_id));

create function usage_debit_credits() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_role text;
begin
  select role into v_role
    from memberships
   where user_id = new.user_id and org_id = new.org_id and active
   order by case role when 'owner' then 1 when 'viewer' then 2 else 3 end
   limit 1;

  update credit_packs
     set remaining = greatest(remaining - new.chars, 0)
   where id = (select id from credit_packs
                where org_id = new.org_id and tier = v_role and remaining > 0
                order by purchased_at limit 1);
  return new;
end;
$$;

create trigger usage_debit_credits after insert on usage
  for each row execute function usage_debit_credits();
