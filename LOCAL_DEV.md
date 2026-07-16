# Local development

This repo runs as a Go backend plus a Vite/React frontend.

## Quick start

From the `discuit` directory:

```sh
./scripts/setup-local-dev.sh
./scripts/dev-doctor.sh
./scripts/start-local-services.sh
go build
./discuit migrate run
./discuit serve
```

In another terminal:

```sh
cd ui
npm ci
npm run dev
```

Open `http://localhost:5173`.

The setup script creates a local-only `config.yaml` from
`config.local.example.yaml`. Vite generates `ui-config.yaml` automatically from
that config when `npm run dev` or `npm run build` runs. Both generated files are
ignored by git.

## Requirements

- Go 1.21 or newer
- Node.js and npm
- MariaDB and Redis, or Docker with Docker Compose
- libvips development headers for Go image processing

If you are on Windows and Node reports `WSL 1 is not supported`, run the
commands in native PowerShell with the Windows Node.js install, or upgrade the
distro to WSL 2.

If `./scripts/dev-doctor.sh` reports missing Linux tools or shows paths under
`/mnt/c/`, install the WSL toolchain from a normal Ubuntu terminal:

```sh
./scripts/install-wsl-deps.sh
```

Docker is optional. If Docker is missing, use `./scripts/start-local-services.sh`
to run project-local MariaDB and Redis instances instead.

## Services Without Docker

The local services script starts:

- MariaDB on `127.0.0.1:3307` using `.mysql/`
- Redis on `127.0.0.1:6379` using `.redis/`

It also creates the `discuit` database and `discuit` / `discuit` user.

```sh
./scripts/start-local-services.sh
```

## Services With Docker

The development compose file starts only MariaDB and Redis:

```sh
docker compose -f docker-compose.dev.yml up -d
docker compose -f docker-compose.dev.yml ps
```

It creates:

- MariaDB database: `discuit`
- MariaDB user/password: `discuit` / `discuit`
- Redis: `127.0.0.1:6379`

To stop services:

```sh
docker compose -f docker-compose.dev.yml down
```

## Windows dependencies

The native Windows setup needs Go, MariaDB, Redis, MSYS2, and MSYS2's libvips
toolchain. The setup used here was:

```powershell
winget install --id GoLang.Go
winget install --id MariaDB.Server
winget install --id Redis.Redis
winget install --id MSYS2.MSYS2
C:\msys64\usr\bin\bash.exe -lc "pacman -S --needed --noconfirm mingw-w64-ucrt-x86_64-gcc mingw-w64-ucrt-x86_64-pkgconf mingw-w64-ucrt-x86_64-libvips"
```

For Go commands in PowerShell, set the native build environment first:

```powershell
$env:Path = 'C:\Program Files\Go\bin;C:\msys64\ucrt64\bin;' + $env:Path
$env:CGO_ENABLED = '1'
$env:PKG_CONFIG_PATH = 'C:\msys64\ucrt64\lib\pkgconfig'
```

The optional `vips-heif`, `vips-jxl`, `vips-magick`, `vips-openslide`, and
`vips-poppler` module warnings can appear on startup. They are optional format
modules and do not block normal local development.

## Manual database setup

If you are not using Docker Compose, create the local database and user expected
by `config.yaml`:

```sql
create database discuit default character set utf8mb4;
create user 'discuit'@'localhost' identified by 'discuit';
create user 'discuit'@'127.0.0.1' identified by 'discuit';
grant all privileges on discuit.* to 'discuit'@'localhost';
grant all privileges on discuit.* to 'discuit'@'127.0.0.1';
flush privileges;
```

Redis should listen on `127.0.0.1:6379`.

## Backend

Build the Go binary:

```powershell
go build
```

Run migrations:

```powershell
.\discuit.exe migrate run
```

Start the backend:

```powershell
.\discuit.exe serve
```

The backend listens on `http://localhost:8080`.

## Frontend

In another terminal:

```powershell
cd ui
npm run dev
```

Vite will proxy `/api` and `/images` to the backend from `config.yaml`.

## Email verification without local SMTP

The local example config enables real verification-state testing without an
SMTP server:

```yaml
isDevelopment: true
devEmailVerification: true
```

The equivalent environment variables are:

```dotenv
DISCUIT_IS_DEVELOPMENT=true
DISCUIT_DEV_EMAIL_VERIFICATION=true
```

Leave the SMTP values unset in `discuit/.env` (or omit the file):

```dotenv
DISCUIT_SMTP_HOST=
DISCUIT_SMTP_USERNAME=
DISCUIT_SMTP_PASSWORD=
DISCUIT_SMTP_FROM=
DISCUIT_PUBLIC_URL=
```

In this mode an email address is required at signup and the account remains
restricted until it is verified. Open account settings, click **로컬 인증 링크
만들기**, then open the generated link. The link uses the same random token,
database record, expiry, and confirmation endpoint as a real email.

The development link API is registered only when both settings above are true.
Production does not register the route even if
`DISCUIT_DEV_EMAIL_VERIFICATION=true` is accidentally present.

To disable verification entirely for a quick local test, set
`devEmailVerification: false` while leaving SMTP unset. In that mode no message
is sent and unverified accounts are not restricted.

To test SMTP delivery itself, disable local link mode, configure all SMTP values, and set
`DISCUIT_PUBLIC_URL=http://localhost:5173`. With SMTP configured, development
uses the same verification restrictions and UI as production.

## Verification

Frontend build has been verified with:

```powershell
cd ui
npm run build
```

Backend tests still need Go and libvips available:

```powershell
go test ./...
```

Expected checks:

- `npm run build`
- `go test ./...`
- `.\discuit.exe migrate run`
- backend `GET http://127.0.0.1:8080/api/_initial`
- Vite proxy `GET http://127.0.0.1:5173/api/_initial`
