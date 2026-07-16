#!/usr/bin/env bash
set -euo pipefail

if ! grep -qi microsoft /proc/version 2>/dev/null; then
  echo "This script is intended for Ubuntu on WSL."
  exit 1
fi

echo "This installs the Linux/WSL packages needed by Discuit local development."
echo "You may be asked for your Ubuntu sudo password."
echo

sudo apt-get update
sudo apt-get install -y \
  build-essential \
  curl \
  golang-go \
  libvips-dev \
  mariadb-server \
  maven \
  nodejs \
  npm \
  pkg-config \
  redis-server

echo
echo "Installed versions:"
node --version
npm --version
go version
pkg-config --modversion vips
mariadb --version
redis-server --version
mvn --version

echo
echo "If Docker is still missing, install Docker Desktop for Windows and enable WSL integration for Ubuntu."
