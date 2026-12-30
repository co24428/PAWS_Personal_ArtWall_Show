-- 그림을 그릴 때 참고한 사진. 그림을 볼 수 있는 사람은 함께 볼 수 있다.
create table paws.artwork_refs (
  artwork_id  uuid not null references paws.artworks (id) on delete cascade,
  id          uuid not null,
  position    integer not null,
  width       integer not null check (width between 1 and 4096),
  height      integer not null check (height between 1 and 4096),
  primary key (artwork_id, id)
);

alter table paws.artwork_refs enable row level security;
create policy app_only on paws.artwork_refs to paws_app using (true) with check (true);
