#!/usr/bin/env bash
set -u

failures=0

check_cmd() {
  local name="$1"
  local expected="$2"
  local path

  path="$(command -v "$name" 2>/dev/null || true)"
  if [ -z "$path" ]; then
    echo "missing: $name"
    failures=$((failures + 1))
    return
  fi

  echo "$name: $path"
  case "$path" in
    /mnt/c/*)
      echo "  problem: $name is coming from Windows, not WSL Linux"
      failures=$((failures + 1))
      ;;
  esac

  if [ -n "$expected" ]; then
    "$name" --version 2>/dev/null || true
  fi
}

echo "System:"
uname -a
echo

echo "Toolchain:"
check_cmd node version
check_cmd npm version
check_cmd go version
check_cmd pkg-config version
check_cmd mariadb version
check_cmd redis-server version
check_cmd mvn version
check_cmd docker version
echo

if command -v node >/dev/null 2>&1; then
  platform="$(node -p process.platform 2>/dev/null || true)"
  echo "node platform: ${platform:-unknown}"
  if [ "$platform" != "linux" ]; then
    echo "  problem: node must report linux inside WSL"
    failures=$((failures + 1))
  fi
fi

if pkg-config --exists vips 2>/dev/null; then
  echo "libvips: $(pkg-config --modversion vips)"
else
  echo "missing: libvips development package"
  failures=$((failures + 1))
fi

echo
if [ "$failures" -eq 0 ]; then
  echo "OK: local development tools look ready."
else
  echo "Found $failures issue(s). Run ./scripts/install-wsl-deps.sh in a normal WSL terminal."
fi

exit "$failures"
