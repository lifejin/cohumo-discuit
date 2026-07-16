create table email_verification_tokens (
	token_hash binary(32) not null,
	user_id binary(12) not null,
	email varchar(255) not null,
	expires_at datetime not null,
	used_at datetime,
	created_at datetime not null default current_timestamp(),

	primary key (token_hash),
	index (user_id),
	index (expires_at),
	foreign key (user_id) references users (id)
);
