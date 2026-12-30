-- 켜면 레퍼런스를 그림 주인만 볼 수 있다.
alter table paws.artworks add column refs_private boolean not null default false;
