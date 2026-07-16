alter table users add column nickname varchar (32);

update users set nickname = username where nickname is null or nickname = '';

update users set nickname = 'Ghost' where username_lc = 'ghost';
update users set nickname = 'Nobody' where username_lc = 'nobody';
