update analytics
set payload = ''
where event_name = 'pwa_use';

delete from analytics
where event_name = 'pwa_use'
  and created_at < date_sub(current_timestamp(), interval 2 month);
