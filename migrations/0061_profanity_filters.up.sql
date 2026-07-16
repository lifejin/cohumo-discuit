create table if not exists profanity_filters (
	id int unsigned not null auto_increment,
	phrase varchar(128) not null,
	replacement varchar(128) not null default '고운말',
	created_at datetime not null default current_timestamp(),

	primary key (id),
	unique key phrase (phrase)
);

insert ignore into profanity_filters (phrase, replacement) values
	('씨발', '고운말'),
	('시발', '고운말'),
	('ㅅㅂ', '고운말'),
	('ㅆㅂ', '고운말'),
	('개새끼', '고운말'),
	('새끼', '고운말'),
	('병신', '고운말'),
	('븅신', '고운말'),
	('ㅂㅅ', '고운말'),
	('좆', '고운말'),
	('ㅈ같', '고운말'),
	('지랄', '고운말'),
	('염병', '고운말'),
	('꺼져', '고운말'),
	('fuck', '고운말'),
	('fucking', '고운말'),
	('shit', '고운말'),
	('bitch', '고운말'),
	('asshole', '고운말');
