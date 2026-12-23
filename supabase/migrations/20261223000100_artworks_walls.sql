create table artworks (
  id            uuid primary key,
  user_id       uuid not null references users (id) on delete cascade,
  title         text not null default '' check (char_length(title) <= 60),
  description   text not null default '' check (char_length(description) <= 1000),
  subject       text not null,
  media         text[] not null check (cardinality(media) > 0),
  size_type     text,
  width_mm      integer check (width_mm between 1 and 10000),
  height_mm     integer check (height_mm between 1 and 10000),
  is_public     boolean not null default true,
  img_width     integer not null check (img_width between 1 and 4096),
  img_height    integer not null check (img_height between 1 and 4096),
  border_color  text not null default '#1d2422' check (border_color ~ '^#[0-9a-f]{6}$'),
  border_width  real not null default 0 check (border_width between 0 and 10), -- 그림 폭 대비 %
  edit_params   jsonb not null,
  created_at    timestamptz not null default now()
);
create index artworks_user_idx on artworks (user_id, created_at desc, id desc);
create index artworks_public_idx on artworks (created_at desc, id desc) where is_public;
create index artworks_media_idx on artworks using gin (media);

create table walls (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references users (id) on delete cascade,
  width        integer not null check (width between 500 and 10000),
  height       integer not null check (height between 500 and 10000),
  background   text not null check (background ~ '^#[0-9a-f]{6}$'),
  mode         text not null check (mode in ('grid', 'free')),
  grid_cols    integer not null check (grid_cols between 1 and 20),
  grid_margin  integer not null check (grid_margin between 0 and 400),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index walls_user_idx on walls (user_id, created_at);

-- x, y는 그림 중심. 높이는 그림 비율로 정해지므로 저장하지 않는다.
create table wall_items (
  wall_id     uuid not null references walls (id) on delete cascade,
  artwork_id  uuid not null references artworks (id) on delete cascade,
  x           real not null,
  y           real not null,
  width       real not null check (width > 0),
  rotation    real not null default 0,
  z_index     integer not null,
  primary key (wall_id, artwork_id)
);
create index wall_items_artwork_idx on wall_items (artwork_id);

alter table artworks enable row level security;
alter table walls enable row level security;
alter table wall_items enable row level security;

-- Supabase에서만 실행된다. 비공개 버킷이며 이미지는 앱 서버가 권한을 확인한 뒤 내보낸다.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public) values ('artworks', 'artworks', false)
    on conflict (id) do nothing;
  end if;
end $$;
