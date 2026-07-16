#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

mkdir -p .mysql .redis logs

MYSQLD_USER_ARGS=()
if [ "$(id -u)" -eq 0 ] && id mysql >/dev/null 2>&1; then
  MYSQLD_USER_ARGS=(--user=mysql)
fi

if [ ! -d .mysql/mysql ]; then
  mariadb-install-db \
    --datadir="$PWD/.mysql" \
    "${MYSQLD_USER_ARGS[@]}" \
    --auth-root-authentication-method=normal \
    --skip-test-db
fi

if [ "$(id -u)" -eq 0 ] && id mysql >/dev/null 2>&1; then
  chown -R mysql:mysql .mysql
fi

if mariadb-admin -h127.0.0.1 -P3307 -uroot ping >/dev/null 2>&1; then
  echo "MariaDB is already running on 127.0.0.1:3307"
else
  nohup mariadbd \
    "${MYSQLD_USER_ARGS[@]}" \
    --datadir="$PWD/.mysql" \
    --socket="$PWD/.mysql/mysql.sock" \
    --pid-file="$PWD/.mysql/mysql.pid" \
    --bind-address=127.0.0.1 \
    --port=3307 \
    --skip-name-resolve \
    > logs/mariadb-dev.out.log \
    2> logs/mariadb-dev.err.log &
  echo "Started MariaDB on 127.0.0.1:3307"
fi

for _ in $(seq 1 30); do
  if mariadb-admin -h127.0.0.1 -P3307 -uroot ping >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

if ! mariadb-admin -h127.0.0.1 -P3307 -uroot ping >/dev/null 2>&1; then
  echo "MariaDB did not become ready. See logs/mariadb-dev.err.log." >&2
  exit 1
fi

mariadb -h127.0.0.1 -P3307 -uroot -e "
create database if not exists discuit default character set utf8mb4;
create user if not exists 'discuit'@'127.0.0.1' identified by 'discuit';
create user if not exists 'discuit'@'localhost' identified by 'discuit';
grant all privileges on discuit.* to 'discuit'@'127.0.0.1';
grant all privileges on discuit.* to 'discuit'@'localhost';
flush privileges;
"

if redis-cli -h 127.0.0.1 -p 6379 ping >/dev/null 2>&1; then
  echo "Redis is already running on 127.0.0.1:6379"
else
  nohup redis-server \
    --dir "$PWD/.redis" \
    --save '' \
    --appendonly no \
    --bind 127.0.0.1 \
    --port 6379 \
    > logs/redis-dev.out.log \
    2> logs/redis-dev.err.log &
  echo "Started Redis on 127.0.0.1:6379"
fi

echo "Local services are ready."
