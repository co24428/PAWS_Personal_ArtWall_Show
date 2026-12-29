-- 그림을 골라 담는 묶음. category_*가 비어 있으면 자유 라이브러리다.
create table paws.libraries (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references paws.users (id) on delete cascade,
  title           text not null check (char_length(title) between 1 and 40),
  category_group  text check (category_group in ('subject', 'medium', 'size')),
  category_value  text,
  is_public       boolean not null default true,
  created_at      timestamptz not null default now(),
  check ((category_group is null) = (category_value is null))
);
create index libraries_user_idx on paws.libraries (user_id, created_at desc);

create table paws.library_items (
  library_id  uuid not null references paws.libraries (id) on delete cascade,
  artwork_id  uuid not null references paws.artworks (id) on delete cascade,
  primary key (library_id, artwork_id)
);
create index library_items_artwork_idx on paws.library_items (artwork_id);

alter table paws.libraries enable row level security;
alter table paws.library_items enable row level security;
create policy app_only on paws.libraries to paws_app using (true) with check (true);
create policy app_only on paws.library_items to paws_app using (true) with check (true);
