-- Projects table
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  share_token text unique not null,
  dashboard_token text unique not null,
  title text not null,
  editor_name text,
  client_name text,
  video_url text not null,
  status text not null default 'active' check (status in ('active','submitted','archived')),
  created_at timestamptz not null default now(),
  submitted_at timestamptz
);

create index if not exists idx_projects_share_token on projects(share_token);
create index if not exists idx_projects_dashboard_token on projects(dashboard_token);

-- Comments table
create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  timestamp_seconds double precision,  -- null = general comment (no specific timestamp)
  comment_text text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_comments_project_id on comments(project_id);

-- Row Level Security: this MVP relies on token-secrecy (URLs act as bearer tokens),
-- and all DB access goes through Next.js server routes using the anon key.
-- For a stricter setup, disable anon access and use a service-role key on the server.
alter table projects enable row level security;
alter table comments enable row level security;

-- Permissive policies for MVP (server routes use anon key).
create policy "projects_all_anon" on projects for all using (true) with check (true);
create policy "comments_all_anon" on comments for all using (true) with check (true);
