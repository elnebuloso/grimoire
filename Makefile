.PHONY: help setup dev dev-stop dev-reset dev-many-sources build test benchmark benchmark-update e2e storybook lint format image image-smoke admin-grant handbook

help: ## List all targets
	@grep -E '^[a-z0-9-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "} {printf "  %-12s %s\n", $$1, $$2}'

setup: ## Prepare a fresh clone: check Node, create app/.env with a new key, install dependencies
	scripts/setup.sh

dev: ## Start grimoire at http://localhost:5173 in the background with test data, mails at http://localhost:8025
	scripts/dev-env.sh start

dev-stop: ## Stop what make dev started
	scripts/dev-env.sh stop

dev-reset: ## Replace everything in the database of make dev by the test data, also while it runs
	scripts/dev-env.sh reset

dev-many-sources: ## Add 500 paused made-up sources to make dev; dev-reset removes them
	scripts/dev-env.sh many-sources

build: ## Build the production server into app/build
	npm --prefix app run build

# TEST and E2E narrow a run, e.g. TEST=--changed, TEST=src/routes/access.spec.ts,
# E2E=src/routes/theme.e2e.ts; see .claude/rules/index.md.
# A process that runs out of memory aborts, and a crash handler set as core pattern takes seconds
# to collect its dump, even with `ulimit -c 0`; a limit of 1 byte makes the kernel skip it.
NO_CORE_DUMP := $(if $(shell command -v prlimit),prlimit --core=1,)

test: ## Run the unit tests and the component stories once (TEST=… narrows the run)
	cd app && npx playwright install chromium && $(NO_CORE_DUMP) npm test -- $(TEST)

benchmark: ## Index the eight vendored documentations and compare with the baseline in app/benchmark (network on the first run only)
	cd app && BENCHMARK=1 TZ=UTC LANG=C $(NO_CORE_DUMP) npx vitest --run --project=benchmark

benchmark-update: ## Write the baseline of make benchmark anew, for an intended change
	cd app && BENCHMARK=1 BENCHMARK_UPDATE=1 TZ=UTC LANG=C $(NO_CORE_DUMP) npx vitest --run --project=benchmark --update

e2e: ## Run the browser tests against the production build with a fresh database (E2E=… narrows the run)
	cd app && npx playwright install chromium && npm run test:e2e -- $(E2E)

storybook: ## Show the component catalog at http://localhost:6006
	npm --prefix app run storybook

lint: ## Check formatting, lint rules and types
	npm --prefix app run lint
	npm --prefix app run check

format: ## Format the source code with Prettier
	npm --prefix app run format

# The release sets it to the version it tags.
GRIMOIRE_VERSION ?= 0.0.0

image: ## Build the Docker image grimoire:latest (GRIMOIRE_VERSION=… sets its version)
	docker build --build-arg GRIMOIRE_VERSION=$(GRIMOIRE_VERSION) --tag grimoire:latest .

image-smoke: ## Run the indexing worker and the grant-admin, backup and import scripts inside grimoire:latest and check its version (after make image)
	scripts/image-smoke.sh grimoire:latest $(GRIMOIRE_VERSION)

admin-grant: ## Make an existing account an admin: EMAIL=<address>, add PASSWORD=1 to set its password
	cd app && node --env-file-if-exists=.env ../scripts/grant-admin.ts $(EMAIL) $(if $(PASSWORD),--password)

# Without --python, uv picked an interpreter for which it built zensical from source.
handbook: ## Build the handbook site into site/, failing on a page missing from nav
	uv run --python 3.12 --no-project scripts/check-handbook-nav.py
	uvx --python 3.12 zensical==0.0.70 build --strict
