-- 전시에 건 그림마다 고른 액자. 목록은 앱(src/lib/frames.ts)이 정한다. null이면 액자 없음.
alter table paws.wall_items add column frame text check (char_length(frame) <= 20);
