-- 새 코드가 배포된 뒤 실행한다. 배포 사이에 이전 코드로 저장된 값을 옮기고 옛 칸을 지운다.
update paws.artworks set subjects = array[subject] where subjects = '{}' and subject is not null;
alter table paws.artworks drop column subject, add check (cardinality(subjects) > 0);

update paws.libraries set
  subjects = case when category_group = 'subject' then array[category_value] else '{}' end,
  media    = case when category_group = 'medium'  then array[category_value] else '{}' end,
  sizes    = case when category_group = 'size'    then array[category_value] else '{}' end
where category_group is not null and subjects = '{}' and media = '{}' and sizes = '{}';
alter table paws.libraries drop column category_group, drop column category_value;
