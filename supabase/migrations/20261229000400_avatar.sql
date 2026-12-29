-- 프로필 사진의 버전. 비어 있으면 닉네임 첫 글자를 보여 준다.
alter table paws.users add column avatar_rev uuid;
