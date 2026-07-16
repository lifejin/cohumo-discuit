alter table posts add column search_title varchar(255) not null default '';

update posts
set search_title = lower(title);

update posts
set search_title = regexp_replace(search_title, '\\.(jpg|jpeg|png|gif|webp|mp4|webm)$', '');

update posts
set search_title = regexp_replace(search_title, '[ㅋㅎㅠㅜ]+', '');

update posts
set search_title = regexp_replace(search_title, '[[:space:][:punct:]]+', '');

alter table posts add index search_title_latest (search_title, deleted, id);
