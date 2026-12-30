-- 그림에 남기는 반응. like 좋아요, save 관심(나만 봄), repost 리포스트(내 페이지에 모임)
create table paws.reactions (
  user_id     uuid not null references paws.users (id) on delete cascade,
  artwork_id  uuid not null references paws.artworks (id) on delete cascade,
  kind        text not null check (kind in ('like', 'save', 'repost')),
  created_at  timestamptz not null default now(),
  primary key (user_id, kind, artwork_id)
);
create index reactions_artwork_idx on paws.reactions (artwork_id, kind);

alter table paws.reactions enable row level security;
create policy app_only on paws.reactions to paws_app using (true) with check (true);
