alter table users add column if not exists password_hash text;
create table if not exists pairing_codes (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references organizations(id) on delete cascade,
 code_hash text not null unique,
 expires_at timestamptz not null,
 used_at timestamptz,
 created_at timestamptz not null default now()
);
create table if not exists device_tokens (
 id uuid primary key default gen_random_uuid(),
 gateway_id uuid not null references gateways(id) on delete cascade,
 token_hash text not null unique,
 revoked_at timestamptz,
 created_at timestamptz not null default now()
);
create index if not exists pairing_org_idx on pairing_codes(organization_id,expires_at);
alter table pairing_codes enable row level security;
alter table device_tokens enable row level security;
create policy pairing_tenant_isolation on pairing_codes using (organization_id::text = current_setting('app.organization_id',true));
create policy tokens_tenant_isolation on device_tokens using (gateway_id in (select id from gateways where organization_id::text = current_setting('app.organization_id',true)));
