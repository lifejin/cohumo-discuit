alter table communities add column display_name varchar (128) not null default '' after name;

update communities set display_name = name where display_name = '';
