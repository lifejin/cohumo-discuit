alter table posts drop index crawler_source_activity;
alter table posts drop index crawler_source_points;
alter table posts drop index crawler_source_hot;
alter table posts drop index crawler_source_latest;

alter table posts drop column crawler_source;
