#!/usr/bin/env bash
# Local development: one instance for the developer and the agent, with the settings of
# `app/.env`, next to a mail catcher and a mock of two identity providers.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="$ROOT/app"
LOG="$APP/data/dev-server.log"
# These ports are also in `app/.env.example`.
PORT=5173
IDP_PORT=8090
SMTP_PORT=1025
MAIL_UI_PORT=8025
IDP_CONTAINER=grimoire-idp-mock
MAIL_CONTAINER=grimoire-mail-catcher

# Node loads app/.env into the environment, where the server reads the settings of each identity
# provider; variables exported in the shell win.
with_settings() {
	(cd "$APP" && exec node --env-file=.env "$@")
}

require_settings() {
	if [ ! -e "$APP/.env" ]; then
		echo "app/.env is missing; make setup creates it."
		exit 1
	fi
}

start_containers() {
	if ! docker info >/dev/null 2>&1; then
		echo "Docker is not running: no mail catcher and no test identity providers."
		return
	fi
	docker rm -f "$IDP_CONTAINER" "$MAIL_CONTAINER" >/dev/null 2>&1 || true
	docker run -d --rm --name "$MAIL_CONTAINER" -p "$SMTP_PORT:1025" -p "$MAIL_UI_PORT:8025" \
		axllent/mailpit:v1.31.6 >/dev/null
	docker run -d --rm --name "$IDP_CONTAINER" -p "$IDP_PORT:8080" \
		ghcr.io/navikt/mock-oauth2-server:6.1.2 >/dev/null
	for _ in $(seq 60); do
		curl -sf "http://localhost:$IDP_PORT/gitlab/.well-known/openid-configuration" >/dev/null && return
		sleep 1
	done
	echo "The identity provider mock did not start within 60 s"
	exit 1
}

listening_pid() {
	ss -ltnpH "sport = :$PORT" | grep -oP 'pid=\K[0-9]+' | head -n 1 || true
}

# 5173 is Vite's default port, so the server of another project may hold it.
require_own() {
	if [ "$(readlink "/proc/$1/cwd")" != "$APP" ]; then
		echo "Port $PORT is used by another program (process $1)."
		exit 1
	fi
}

start() {
	local pid
	require_settings
	pid="$(listening_pid)"
	if [ -n "$pid" ]; then
		require_own "$pid"
		echo "Already running at http://localhost:$PORT, log in $LOG"
		return
	fi
	mkdir -p "$APP/data"
	with_settings ../scripts/dev-seed.ts --if-missing
	start_containers
	(cd "$APP" && exec nohup node --env-file=.env node_modules/vite/bin/vite.js dev \
		--port "$PORT" --strictPort > "$LOG" 2>&1 < /dev/null) &
	for _ in $(seq 60); do
		if [ -n "$(listening_pid)" ]; then
			echo "grimoire at http://localhost:$PORT, mails at http://localhost:$MAIL_UI_PORT, log in $LOG"
			echo "Login: agent@example.com / agent-password (admin), user@example.com / user-password"
			return
		fi
		sleep 1
	done
	echo "The server did not start within 60 s; see $LOG"
	exit 1
}

stop() {
	local pid
	pid="$(listening_pid)"
	if [ -n "$pid" ]; then
		require_own "$pid"
		kill "$pid"
		# It closes open connections first; a start right after would find the port taken.
		for _ in $(seq 20); do
			[ -z "$(listening_pid)" ] && break
			sleep 0.5
		done
		if [ -n "$(listening_pid)" ]; then
			echo "The server on port $PORT (process $pid) did not stop within 10 s."
			exit 1
		fi
	fi
	docker stop "$IDP_CONTAINER" "$MAIL_CONTAINER" >/dev/null 2>&1 || true
	echo "Stopped."
}

case "${1:-}" in
	start) start ;;
	stop) stop ;;
	reset)
		require_settings
		with_settings ../scripts/dev-seed.ts
		;;
	many-sources)
		require_settings
		with_settings ../scripts/dev-many-sources.ts
		;;
	*)
		echo "usage: $0 start|stop|reset|many-sources"
		exit 1
		;;
esac
