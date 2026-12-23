create table users (
  id          uuid primary key default gen_random_uuid(),
  code_hash   text not null unique,
  public_id   text not null unique check (public_id ~ '^[a-z0-9_]{3,20}$'),
  nickname    text not null check (char_length(nickname) between 1 and 20),
  bio         text not null default '' check (char_length(bio) <= 150),
  link        text not null default '' check (char_length(link) <= 200),
  created_at  timestamptz not null default now()
);

create table sessions (
  token_hash  text primary key,
  user_id     uuid not null references users (id) on delete cascade,
  expires_at  timestamptz not null
);
create index sessions_user_id_idx on sessions (user_id);

-- 코드 추측을 막기 위한 입장 실패 기록
create table entry_attempts (
  id          bigint generated always as identity primary key,
  ip_hash     text not null,
  created_at  timestamptz not null default now()
);
create index entry_attempts_ip_idx on entry_attempts (ip_hash, created_at);

-- 모든 접근은 앱 서버를 거친다. 정책 없이 RLS를 켜서 Supabase 공개 API를 막는다.
alter table users enable row level security;
alter table sessions enable row level security;
alter table entry_attempts enable row level security;
