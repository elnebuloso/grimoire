// Resets the database of `make dev` to the fixture data: an admin and a user, a key each
// and sources in every state the admin area shows. The schema is built again from the migrations.
// Safe while the server runs: the file is kept and rewritten in one transaction, so the server's
// connection stays valid.
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
// Plain node runs this, without Vite: no `import.meta.glob`, so the migrations are read here, and
// an imported `.ts` file needs its extension and may import npm packages and `node:` modules, but
// nothing that needs Vite (`#lib`, `$app`).
import { hashPassword } from '../app/src/lib/server/auth/auth.ts';
import { applyMigration, checkSequence } from '../app/src/lib/server/db/migrate.ts';
import { sha256 } from '../app/src/lib/server/sha256.ts';

const FIXTURE_REPOSITORY = 'https://github.com/elnebuloso/grimoire-fixture-docs';
const MIGRATIONS = join(import.meta.dirname, '../app/src/lib/server/db/migrations');

const { DATABASE_PATH: path, BASE_URL } = process.env;
if (!path) throw new Error('DATABASE_PATH is not set');
if (process.argv.includes('--if-missing') && existsSync(path)) process.exit();
// `app/.env` can also serve an instance with real data, which this would delete.
if (!BASE_URL || new URL(BASE_URL).hostname !== 'localhost') {
	console.error('Nothing written: fixture data needs a BASE_URL on localhost.');
	process.exit(1);
}

mkdirSync(dirname(path), { recursive: true });
const db = new DatabaseSync(path, { timeout: 5000 });
db.exec('PRAGMA journal_mode = WAL');
const migrations = readdirSync(MIGRATIONS)
	.sort()
	.map((name) => ({ name, sql: readFileSync(join(MIGRATIONS, name), 'utf8') }));
checkSequence(migrations);

const agentPasswordHash = await hashPassword('agent-password');
const userPasswordHash = await hashPassword('user-password');

// Off before the transaction, where the pragma has no effect: dropping a table would otherwise
// delete the rows of every table referencing it.
db.exec('PRAGMA foreign_keys = OFF');
db.exec('BEGIN IMMEDIATE');
try {
	// Views first, since they read the tables. Indexes, triggers and FTS shadow tables go with
	// their table.
	const objects = db
		.prepare(
			`SELECT name, type FROM pragma_table_list
			WHERE schema = 'main' AND type IN ('view', 'table', 'virtual')
				AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'
			ORDER BY type = 'view' DESC`
		)
		.all() as { name: string; type: string }[];
	for (const { name, type } of objects) {
		db.exec(`DROP ${type === 'view' ? 'VIEW' : 'TABLE'} IF EXISTS "${name}"`);
	}
	// All in this one transaction: `migrate` would open one per migration.
	migrations.forEach((migration, index) => applyMigration(db, migration, index));

	const agent = db
		.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
		.run('agent@example.com', agentPasswordHash);
	db.prepare("INSERT INTO user_roles (user_id, role) VALUES (?, 'admin')").run(
		agent.lastInsertRowid
	);
	const user = db
		.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
		.run('user@example.com', userPasswordHash);
	const insertKey = db.prepare(
		'INSERT INTO api_keys (name, key_hash, all_sources, owner_id) VALUES (?, ?, 1, ?)'
	);
	insertKey.run('agent', sha256('grimoire_agent-fixture-key'), agent.lastInsertRowid);
	insertKey.run('user', sha256('grimoire_user-fixture-key'), user.lastInsertRowid);

	const insertSource = db.prepare(
		`INSERT INTO sources (slug, name, description, git_url, branch, path, paused, visibility)
		 VALUES (?, ?, ?, ?, 'main', ?, ?, ?)`
	);
	insertSource.run(
		'platform-docs',
		'Platform docs',
		'Platform team handbook',
		FIXTURE_REPOSITORY,
		'zensical/docs',
		0,
		'internal'
	);
	// Public, so keyless MCP and HTTP and the query form on the start page can be tried without
	// changing a source by hand; platform-docs stays internal to check the boundary against.
	insertSource.run(
		'billing-docs',
		'Billing docs',
		'Billing team documentation',
		FIXTURE_REPOSITORY,
		'mkdocs/docs',
		0,
		'public'
	);
	// The path does not exist in the repository, so every sync fails.
	insertSource.run(
		'billing-archive',
		'Billing archive',
		'',
		FIXTURE_REPOSITORY,
		'archive/docs',
		0,
		'internal'
	);
	// Paused before its first check: polling never syncs it, only "sync now" does.
	insertSource.run(
		'platform-next',
		'Platform next',
		'',
		FIXTURE_REPOSITORY,
		'zensical/docs',
		1,
		'internal'
	);
	// The running server caches by source and generation: neither may repeat after a reset.
	db.exec('UPDATE sources SET index_generation = unixepoch()');
	db.exec('COMMIT');
} catch (error) {
	if (db.isTransaction) db.exec('ROLLBACK');
	throw error;
}
db.close();
console.log(`Fixture data written to ${path}.`);
