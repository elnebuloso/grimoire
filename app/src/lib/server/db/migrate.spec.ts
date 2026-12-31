import { describe, it, expect, onTestFinished } from 'vitest';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Worker } from 'node:worker_threads';
import { migrate, openMigratedDatabase, type Migration } from './migrate';
import { migrations as shippedMigrations } from './schema';

function userVersion(db: DatabaseSync): number {
	return (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
}

function rows(db: DatabaseSync, sql: string) {
	return db
		.prepare(sql)
		.all()
		.map((row) => ({ ...row }));
}

const createNotes: Migration = { name: '0001-notes.sql', sql: 'CREATE TABLE notes (text TEXT);' };
const addAuthor: Migration = {
	name: '0002-author.sql',
	sql: "ALTER TABLE notes ADD COLUMN author TEXT NOT NULL DEFAULT 'unknown';"
};

describe('migrate', () => {
	it('applies all migrations to a new database', () => {
		const db = new DatabaseSync(':memory:');
		migrate(db, [createNotes, addAuthor]);
		expect(userVersion(db)).toBe(2);
		expect(rows(db, 'PRAGMA table_info(notes)').map((column) => column.name)).toEqual([
			'text',
			'author'
		]);
	});

	it('applies only the newer migrations and keeps the data', () => {
		const db = new DatabaseSync(':memory:');
		migrate(db, [createNotes]);
		db.exec("INSERT INTO notes VALUES ('kept')");

		migrate(db, [createNotes, addAuthor]);
		expect(userVersion(db)).toBe(2);
		expect(rows(db, 'SELECT * FROM notes')).toEqual([{ text: 'kept', author: 'unknown' }]);
	});

	it('rolls back a failing migration, keeps the previous version and names the file', () => {
		const db = new DatabaseSync(':memory:');
		const broken = {
			name: '0002-broken.sql',
			sql: 'CREATE TABLE half (x); SELECT * FROM missing;'
		};

		expect(() => migrate(db, [createNotes, broken])).toThrow(
			/migration 0002-broken.sql failed: no such table: missing/
		);
		expect(userVersion(db)).toBe(1);
		expect(rows(db, "SELECT name FROM sqlite_master WHERE name = 'half'")).toEqual([]);
		expect(db.isTransaction).toBe(false);
	});

	it('rebuilds a referenced table without cascading deletes', () => {
		const db = new DatabaseSync(':memory:');
		const schema = {
			name: '0001-schema.sql',
			sql: `CREATE TABLE sources (id INTEGER PRIMARY KEY, slug TEXT);
				CREATE TABLE pages (id INTEGER PRIMARY KEY,
					source_id INTEGER NOT NULL REFERENCES sources (id) ON DELETE CASCADE);`
		};
		const rebuild = {
			name: '0002-rebuild.sql',
			sql: `CREATE TABLE sources_new (id INTEGER PRIMARY KEY, slug TEXT NOT NULL);
				INSERT INTO sources_new SELECT id, slug FROM sources;
				DROP TABLE sources;
				ALTER TABLE sources_new RENAME TO sources;`
		};
		migrate(db, [schema]);
		db.exec("INSERT INTO sources VALUES (1, 'platform'); INSERT INTO pages VALUES (1, 1);");
		db.exec('PRAGMA foreign_keys = ON');

		migrate(db, [schema, rebuild]);
		expect(rows(db, 'SELECT * FROM pages')).toEqual([{ id: 1, source_id: 1 }]);
	});

	it('rejects a migration that leaves rows with broken foreign keys', () => {
		const db = new DatabaseSync(':memory:');
		const schema = {
			name: '0001-schema.sql',
			sql: `CREATE TABLE sources (id INTEGER PRIMARY KEY);
				CREATE TABLE pages (source_id INTEGER REFERENCES sources (id));`
		};
		const orphan = { name: '0002-orphan.sql', sql: 'INSERT INTO pages VALUES (42);' };

		expect(() => migrate(db, [schema, orphan])).toThrow(/0002-orphan.sql failed: 1 rows violate/);
		expect(rows(db, 'SELECT * FROM sources')).toEqual([]);
	});

	it('refuses a database newer than the migrations it knows', () => {
		const db = new DatabaseSync(':memory:');
		migrate(db, [createNotes, addAuthor]);
		expect(() => migrate(db, [createNotes])).toThrow(/at version 2, this grimoire knows only 1/);
	});

	it('refuses migrations out of sequence', () => {
		const db = new DatabaseSync(':memory:');
		expect(() => migrate(db, [createNotes, { ...addAuthor, name: '0003-author.sql' }])).toThrow(
			/0003-author.sql is out of sequence: expected 0002-/
		);
	});

	it('ships migrations numbered in sequence', () => {
		const db = new DatabaseSync(':memory:');
		migrate(db, shippedMigrations);
		expect(userVersion(db)).toBe(shippedMigrations.length);
	});
});

describe('openMigratedDatabase', () => {
	it('switches a new file to WAL while another connection holds its write lock', async () => {
		const path = join(tempDir(), 'new.db');
		// On a new file this makes the WAL switch fail with SQLITE_BUSY at once, without waiting.
		const { released } = await holdWriteLock(path, 'BEGIN IMMEDIATE');

		const db = openMigratedDatabase(path, [createNotes]);
		await released;
		expect(rows(db, 'PRAGMA journal_mode')).toEqual([{ journal_mode: 'wal' }]);
		expect(userVersion(db)).toBe(1);
		db.close();
	});

	it('skips a migration another connection applied while this one waited for the lock', async () => {
		const path = join(tempDir(), 'shared.db');
		const setup = new DatabaseSync(path);
		setup.exec('PRAGMA journal_mode = WAL');
		setup.close();
		const { released } = await holdWriteLock(
			path,
			"BEGIN IMMEDIATE; CREATE TABLE notes (text TEXT); INSERT INTO notes VALUES ('other'); PRAGMA user_version = 1;"
		);

		const db = openMigratedDatabase(path, [
			createNotes,
			{ name: '0002-note.sql', sql: "INSERT INTO notes VALUES ('this');" }
		]);
		await released;
		expect(userVersion(db)).toBe(2);
		expect(rows(db, 'SELECT text FROM notes')).toEqual([{ text: 'other' }, { text: 'this' }]);
		db.close();
	});
});

function tempDir(): string {
	const dir = mkdtempSync(join(tmpdir(), 'grimoire-migrate-'));
	onTestFinished(() => rmSync(dir, { recursive: true }));
	return dir;
}

// A worker thread has its own connection, so it keeps the lock while openMigratedDatabase blocks
// the test thread. It commits after a fixed time, well within the busy timeout. Its COMMIT waits
// too: the test thread holds a read lock for a moment on every try of the WAL switch.
async function holdWriteLock(path: string, sql: string) {
	const worker = new Worker(
		`
		const { DatabaseSync } = require('node:sqlite');
		const { parentPort, workerData } = require('node:worker_threads');
		const db = new DatabaseSync(workerData.path, { timeout: 5000 });
		db.exec(workerData.sql);
		parentPort.postMessage('locked');
		Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300);
		db.exec('COMMIT');
		db.close();
		`,
		{ eval: true, workerData: { path, sql } }
	);
	await once(worker, 'message');
	return { released: once(worker, 'exit') };
}

describe('0002-owners-and-visibility', () => {
	function databaseAt(version: number) {
		const db = new DatabaseSync(':memory:');
		migrate(db, shippedMigrations.slice(0, version));
		return db;
	}

	function addSource(db: DatabaseSync, slug: string, isPublic: number) {
		db.prepare(
			`INSERT INTO sources (slug, name, git_url, branch, path, public)
			VALUES (?, 'Docs', 'https://git.example.com/docs.git', 'main', 'docs', ?)`
		).run(slug, isPublic);
	}

	it('keeps what existing keys read and hands sources and keys to the first admin', () => {
		const db = databaseAt(1);
		db.exec(`INSERT INTO users (id, email, password_hash) VALUES
			(1, 'writer@example.com', 'hash'), (2, 'admin@example.com', 'hash'), (3, 'ops@example.com', 'hash');
			INSERT INTO user_roles VALUES (2, 'admin'), (3, 'admin');
			INSERT INTO api_keys (name, key_hash, all_sources) VALUES ('ci', 'hash', 1);`);
		addSource(db, 'billing-docs', 1);
		addSource(db, 'platform-docs', 0);

		migrate(db, shippedMigrations.slice(0, 2));
		expect(rows(db, 'SELECT slug, visibility, owner_id FROM sources ORDER BY slug')).toEqual([
			{ slug: 'billing-docs', visibility: 'public', owner_id: 2 },
			{ slug: 'platform-docs', visibility: 'internal', owner_id: 2 }
		]);
		expect(rows(db, 'SELECT owner_id FROM api_keys')).toEqual([{ owner_id: 2 }]);
	});

	it('leaves sources and keys without owner on an instance without admin', () => {
		const db = databaseAt(1);
		db.exec("INSERT INTO api_keys (name, key_hash, all_sources) VALUES ('ci', 'hash', 1)");
		addSource(db, 'platform-docs', 0);

		migrate(db, shippedMigrations.slice(0, 2));
		expect(
			rows(db, 'SELECT owner_id FROM sources UNION ALL SELECT owner_id FROM api_keys')
		).toEqual([{ owner_id: null }, { owner_id: null }]);
	});

	it('creates a new source private', () => {
		const db = databaseAt(2);
		db.exec(`INSERT INTO sources (slug, name, git_url, branch, path)
			VALUES ('drafts', 'Drafts', 'https://git.example.com/drafts.git', 'main', 'docs')`);
		expect(rows(db, 'SELECT visibility FROM sources')).toEqual([{ visibility: 'private' }]);
		expect(() => db.exec("UPDATE sources SET visibility = 'everyone'")).toThrow(/CHECK/);
	});
});

describe('0006-internal-or-public-without-owner', () => {
	it('turns private sources internal, drops their owner and keeps the owner of keys', () => {
		const db = new DatabaseSync(':memory:');
		migrate(db, shippedMigrations.slice(0, 5));
		db.exec(`INSERT INTO users (id, email, password_hash) VALUES (1, 'writer@example.com', 'hash');
			INSERT INTO sources (slug, name, git_url, branch, path, visibility, owner_id) VALUES
				('billing-docs', 'Billing', 'https://git.example.com/b.git', 'main', 'docs', 'public', 1),
				('platform-docs', 'Platform', 'https://git.example.com/p.git', 'main', 'docs', 'internal', 1),
				('release-drafts', 'Drafts', 'https://git.example.com/r.git', 'main', 'docs', 'private', 1);
			INSERT INTO api_keys (name, key_hash, all_sources, owner_id) VALUES ('ci', 'hash', 1, 1);`);

		migrate(db, shippedMigrations.slice(0, 6));
		expect(rows(db, 'SELECT * FROM sources ORDER BY slug').map((row) => row.visibility)).toEqual([
			'public',
			'internal',
			'internal'
		]);
		expect(rows(db, 'SELECT * FROM sources')[0]).not.toHaveProperty('owner_id');
		expect(rows(db, 'SELECT owner_id FROM api_keys')).toEqual([{ owner_id: 1 }]);
	});

	it('creates a new source internal and refuses private', () => {
		const db = new DatabaseSync(':memory:');
		migrate(db, shippedMigrations.slice(0, 6));
		db.exec(`INSERT INTO sources (slug, name, git_url, branch, path)
			VALUES ('drafts', 'Drafts', 'https://git.example.com/drafts.git', 'main', 'docs')`);
		expect(rows(db, 'SELECT visibility FROM sources')).toEqual([{ visibility: 'internal' }]);
		expect(() => db.exec("UPDATE sources SET visibility = 'private'")).toThrow(/CHECK/);
	});
});

describe('0007-identities-and-optional-passwords', () => {
	it('keeps users with what refers to them, and allows an account without a password', () => {
		const db = new DatabaseSync(':memory:');
		migrate(db, shippedMigrations.slice(0, 6));
		db.exec(`INSERT INTO users (id, email, password_hash) VALUES (7, 'admin@example.com', 'hash');
			INSERT INTO user_roles VALUES (7, 'admin');
			INSERT INTO sessions VALUES ('token', 7, '2026-11-04T13:00:00.000Z', '2026-11-04T13:00:00.000Z');`);

		migrate(db, shippedMigrations.slice(0, 7));
		db.exec('PRAGMA foreign_keys = ON');

		expect(rows(db, 'SELECT id, email, password_hash FROM users')).toEqual([
			{ id: 7, email: 'admin@example.com', password_hash: 'hash' }
		]);
		expect(
			rows(db, 'SELECT user_id FROM user_roles UNION ALL SELECT user_id FROM sessions')
		).toEqual([{ user_id: 7 }, { user_id: 7 }]);
		const referenced = rows(
			db,
			`SELECT DISTINCT f."table" AS name FROM sqlite_master m, pragma_foreign_key_list(m.name) f
			WHERE m.type = 'table'`
		);
		expect(referenced).not.toContainEqual({ name: 'users_new' });
		expect(rows(db, "SELECT name FROM sqlite_master WHERE sql LIKE '%users_new%'")).toEqual([]);
		expect(rows(db, 'PRAGMA foreign_key_check')).toEqual([]);

		db.exec("INSERT INTO users (email) VALUES ('reader@example.com')");
		db.exec("INSERT INTO user_identities VALUES (8, 'https://gitlab.example.com', '42')");
		expect(() =>
			db.exec("INSERT INTO user_identities VALUES (7, 'https://gitlab.example.com', '42')")
		).toThrow(/UNIQUE/);
		expect(() =>
			db.exec("INSERT INTO user_identities VALUES (8, 'https://gitlab.example.com', '43')")
		).toThrow(/UNIQUE/);
		db.exec('DELETE FROM users WHERE id = 8');
		expect(rows(db, 'SELECT * FROM user_identities')).toEqual([]);
	});
});

describe('0016-sync-cancelled', () => {
	it('keeps the history of a source and allows a cancelled run', () => {
		const db = new DatabaseSync(':memory:');
		migrate(db, shippedMigrations.slice(0, 15));
		db.exec(`INSERT INTO sources (id, slug, name, git_url, branch, path)
				VALUES (1, 'docs', 'Docs', 'https://git.example.com/docs.git', 'main', 'docs');
			INSERT INTO sync_runs VALUES
				(4, 1, '2026-11-04T13:00:00.000Z', '2026-11-04T14:00:00.000Z', 'failed', 'c1', 'denied', 3, 'access');`);
		const before = rows(db, 'SELECT * FROM sync_runs');

		migrate(db, shippedMigrations.slice(0, 16));

		expect(rows(db, 'SELECT * FROM sync_runs')).toEqual(before);
		db.exec(`INSERT INTO sync_runs (source_id, started_at, finished_at, outcome)
			VALUES (1, '2026-11-05T13:00:00.000Z', '2026-11-05T13:00:00.000Z', 'cancelled')`);
		db.exec('PRAGMA foreign_keys = ON; DELETE FROM sources');
		expect(rows(db, 'SELECT * FROM sync_runs')).toEqual([]);
	});
});
