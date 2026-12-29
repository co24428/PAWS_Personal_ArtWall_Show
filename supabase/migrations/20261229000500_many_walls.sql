-- 전시를 여러 개 만들고, 라이브러리에 속하게 할 수 있다. library_id가 비어 있으면 모든 그림에서 고른 전시다.
alter table paws.walls
  add column title      text not null default '내 아트월' check (char_length(title) between 1 and 40),
  add column is_public  boolean not null default true,
  add column library_id uuid references paws.libraries (id) on delete set null;
create index walls_library_idx on paws.walls (library_id);
