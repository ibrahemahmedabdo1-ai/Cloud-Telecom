-- Cloud Telecom multi-tenant PostgreSQL schema.
create extension if not exists pgcrypto;
create table if not exists organizations (
  id uuid primary key default gen_random_uuid(),
  company_code text not null unique default upper(substr(encode(gen_random_bytes(8),'hex'),1,10)),
  name text not null,
  country_code char(2),
  status text not null default 'pending' check (status in ('pending','active','suspended')),
  created_at timestamptz not null default now()
);
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null check (role in ('super_admin','company_admin','supervisor','agent')),
  status text not null default 'invited' check (status in ('invited','active','suspended')),
  created_at timestamptz not null default now()
);
create table if not exists gateways (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  device_label text not null,
  platform text not null default 'android',
  app_instance_id text unique,
  paired_at timestamptz,
  last_seen_at timestamptz,
  status text not null default 'unpaired' check (status in ('unpaired','online','offline','unsupported')),
  audio_bridge_status text not null default 'unavailable' check (audio_bridge_status in ('unavailable','pending_validation','certified')),
  created_at timestamptz not null default now()
);
create table if not exists company_numbers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  gateway_id uuid references gateways(id) on delete set null,
  e164_number text not null,
  country_code char(2) not null,
  number_type text not null default 'mobile' check (number_type in ('mobile','landline','virtual')),
  verification_status text not null default 'pending',
  created_at timestamptz not null default now(),
  unique (organization_id,e164_number)
);
create table if not exists call_sessions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  number_id uuid references company_numbers(id) on delete set null,
  gateway_id uuid references gateways(id) on delete set null,
  agent_id uuid references users(id) on delete set null,
  direction text not null default 'inbound' check (direction='inbound'),
  status text not null default 'created' check (status in ('created','queued','ringing','answered','held','completed','failed')),
  started_at timestamptz,
  answered_at timestamptz,
  ended_at timestamptz,
  end_reason text,
  created_at timestamptz not null default now()
);
create table if not exists audit_logs (
  id bigserial primary key,
  organization_id uuid references organizations(id) on delete set null,
  actor_user_id uuid references users(id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists users_org_idx on users(organization_id);
create index if not exists gateways_org_idx on gateways(organization_id);
create index if not exists calls_org_created_idx on call_sessions(organization_id,created_at desc);
alter table users enable row level security;
alter table gateways enable row level security;
alter table company_numbers enable row level security;
alter table call_sessions enable row level security;
alter table audit_logs enable row level security;
-- API must set app.organization_id within a transaction after authenticating the caller.
create policy users_tenant_isolation on users using (organization_id::text = current_setting('app.organization_id',true));
create policy gateways_tenant_isolation on gateways using (organization_id::text = current_setting('app.organization_id',true));
create policy numbers_tenant_isolation on company_numbers using (organization_id::text = current_setting('app.organization_id',true));
create policy calls_tenant_isolation on call_sessions using (organization_id::text = current_setting('app.organization_id',true));
create policy audit_tenant_isolation on audit_logs using (organization_id::text = current_setting('app.organization_id',true));
