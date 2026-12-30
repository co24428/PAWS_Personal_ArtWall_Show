-- 과정 기록: 레퍼런스와 같은 자리에 두고 종류로 나눈다
alter table paws.artwork_refs add column kind text not null default 'ref' check (kind in ('ref', 'step'));

-- 그린 날(달력)과 주제. 주제 목록은 앱(src/lib/topics.ts)이 정하고 번호만 저장한다.
alter table paws.artworks add column drawn_on date;
update paws.artworks set drawn_on = (created_at at time zone 'Asia/Seoul')::date;
alter table paws.artworks alter column drawn_on set default (now() at time zone 'Asia/Seoul')::date, alter column drawn_on set not null;
alter table paws.artworks add column topic smallint check (topic >= 0);
create index artworks_drawn_idx on paws.artworks (user_id, drawn_on);
create index artworks_topic_idx on paws.artworks (topic) where topic is not null;

-- 벽 재질과 조명
alter table paws.walls
  add column material text not null default 'paint' check (char_length(material) <= 20),
  add column light text not null default 'none' check (char_length(light) <= 20);

-- 방명록: 한 줄이나 낙서 중 하나. 낙서는 선의 좌표로 저장한다.
create table paws.guestbook (
  id          uuid primary key default gen_random_uuid(),
  wall_id     uuid not null references paws.walls (id) on delete cascade,
  user_id     uuid not null references paws.users (id) on delete cascade,
  body        text check (char_length(body) between 1 and 60),
  doodle      jsonb,
  created_at  timestamptz not null default now(),
  check ((body is null) <> (doodle is null))
);
create index guestbook_wall_idx on paws.guestbook (wall_id, created_at desc);
create index guestbook_user_idx on paws.guestbook (user_id);

alter table paws.guestbook enable row level security;
create policy app_only on paws.guestbook to paws_app using (true) with check (true);
