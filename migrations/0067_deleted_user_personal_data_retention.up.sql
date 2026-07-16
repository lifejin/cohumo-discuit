alter table users add column personal_data_expires_at datetime;
alter table users add index idx_personal_data_expires_at (personal_data_expires_at);

update users
set personal_data_expires_at = date_add(deleted_at, interval 90 day)
where deleted_at is not null;
