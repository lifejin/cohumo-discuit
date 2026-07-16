alter table posts add column crawler_source varchar(50);

alter table posts add index crawler_source_latest (crawler_source, deleted, id);
alter table posts add index crawler_source_hot (crawler_source, deleted, hotness, id);
alter table posts add index crawler_source_points (crawler_source, deleted, points, id);
alter table posts add index crawler_source_activity (crawler_source, deleted, last_activity_at);
