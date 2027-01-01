// Adds 500 made-up sources to the database of `make dev`, to see lists and pickers at the
// size an instance can reach. They are paused, so the scheduler does not try to sync their URLs.
// `make dev-reset` removes them again.
import { DatabaseSync } from 'node:sqlite';

const COUNT = 500;

const path = process.env.DATABASE_PATH;
if (!path) throw new Error('DATABASE_PATH is not set');

const db = new DatabaseSync(path, { timeout: 5000 });
const insert = db.prepare(
	`INSERT INTO sources (slug, name, git_url, branch, path, paused)
	VALUES (?, ?, ?, 'main', 'docs', 1)`
);
db.exec('BEGIN IMMEDIATE');
for (let index = 1; index <= COUNT; index++) {
	const number = String(index).padStart(3, '0');
	insert.run(
		`team-${number}-docs`,
		`Team ${number}`,
		`https://git.example.com/team-${number}/docs.git`
	);
}
db.exec('COMMIT');
console.log(`${COUNT} paused sources added to ${path}; make dev-reset removes them.`);
