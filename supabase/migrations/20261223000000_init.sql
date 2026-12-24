-- PAWS는 다른 앱과 Supabase 프로젝트를 함께 쓸 수 있도록 별도 스키마와 전용 계정으로 분리한다.
-- paws_app은 paws 스키마만 다룰 수 있다. 로그인은 실행 후 비밀번호를 정해 따로 켠다(README 참고).
create schema paws;
create role paws_app nologin;
alter role paws_app set search_path = paws;
grant usage on schema paws to paws_app;
alter default privileges in schema paws grant select, insert, update, delete on tables to paws_app;

create table paws.users (
  id          uuid primary key default gen_random_uuid(),
  code_hash   text not null unique,
  public_id   text not null unique check (public_id ~ '^[a-z0-9_]{3,20}$'),
  nickname    text not null check (char_length(nickname) between 1 and 20),
  bio         text not null default '' check (char_length(bio) <= 150),
  link        text not null default '' check (char_length(link) <= 200),
  created_at  timestamptz not null default now()
);

create table paws.sessions (
  token_hash  text primary key,
  user_id     uuid not null references paws.users (id) on delete cascade,
  expires_at  timestamptz not null
);
create index sessions_user_id_idx on paws.sessions (user_id);

-- 코드 추측을 막기 위한 입장 실패 기록
create table paws.entry_attempts (
  id          bigint generated always as identity primary key,
  ip_hash     text not null,
  created_at  timestamptz not null default now()
);
create index entry_attempts_ip_idx on paws.entry_attempts (ip_hash, created_at);

-- 모든 접근은 앱 서버를 거친다. RLS를 켜고 앱 계정에만 열어 Supabase 공개 API를 막는다.
alter table paws.users enable row level security;
alter table paws.sessions enable row level security;
alter table paws.entry_attempts enable row level security;
create policy app_only on paws.users to paws_app using (true) with check (true);
create policy app_only on paws.sessions to paws_app using (true) with check (true);
create policy app_only on paws.entry_attempts to paws_app using (true) with check (true);
