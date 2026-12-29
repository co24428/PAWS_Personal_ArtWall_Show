-- 그림의 대상과 라이브러리의 카테고리를 여러 개 고를 수 있게 한다.
-- 배포 중에도 이전 코드가 동작하도록 새 칸만 추가하고, 옛 칸은 다음 파일에서 정리한다.
alter table paws.artworks add column subjects text[] not null default '{}';
update paws.artworks set subjects = array[subject];
alter table paws.artworks alter column subject drop not null;
create index artworks_subjects_idx on paws.artworks using gin (subjects);

-- 세 칸이 모두 비어 있으면 자유 라이브러리다.
alter table paws.libraries
  add column subjects text[] not null default '{}',
  add column media    text[] not null default '{}',
  add column sizes    text[] not null default '{}';
update paws.libraries set
  subjects = case when category_group = 'subject' then array[category_value] else '{}' end,
  media    = case when category_group = 'medium'  then array[category_value] else '{}' end,
  sizes    = case when category_group = 'size'    then array[category_value] else '{}' end;
