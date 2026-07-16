create table post_sources (
    id bigint unsigned not null auto_increment,
    post_id binary(12) not null,
    source varchar(50) not null,
    source_url varchar(2048) not null,
    source_title varchar(255),
    is_representative bool not null default false,
    z_index int unsigned not null default 0,
    created_at datetime not null default current_timestamp(),

    primary key (id),
    foreign key (post_id) references posts(id) on delete cascade,
    unique key post_source_url (post_id, source_url(512)),
    index (post_id, is_representative, z_index)
);
