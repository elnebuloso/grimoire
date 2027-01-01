# Database

!!! info "Prerequisites"
    - Reader: operator.
    - Required access: the volume at `/data`, and the secret store holding `ENCRYPTION_KEY`.

    New to grimoire? Read [Concepts](index.md) first.

grimoire keeps everything in one SQLite file. Sources, users, settings and API keys exist only there
and need a backup; the documentation itself is read again from Git.

## Volume

Mount a directory, not the file. SQLite writes `<file>-wal` and `<file>-shm` next to the database, and
all three must stay on one volume. The server runs as uid 1000, so make a bind-mounted host directory
writable for it. A named volume needs nothing.

## Encryption key

`ENCRYPTION_KEY` encrypts the Git access token of every source. Generate it once:

```bash
openssl rand -base64 32
```

- Give every start the same key. With another one the server starts, but every source with a token
  fails to sync until an admin enters its token again.
- Store the key apart from the backups: together they reveal every token.
- To replace the key, follow [Changing the encryption key](moving.md#changing-the-encryption-key).

## One instance

Run exactly one grimoire process per database file. On Kubernetes: `replicas: 1`,
`strategy: Recreate`, and a `ReadWriteOnce` or `ReadWriteOncePod` volume.

!!! danger "Data loss"
    Never put the file on a `ReadWriteMany` volume or another network file system: two writers can
    corrupt it.

## Schema updates

A new version updates the schema when it starts, and answers requests once that is done. A failed
update is rolled back and stops the start with an error.

!!! danger "Irreversible"
    A schema update cannot be undone. Take a backup before every update; going back to the older
    version means restoring it.

An older version refuses to start on an updated database:

```text
database schema is at version 2, this grimoire knows only 1: run a newer grimoire or restore a backup
```

To update in a step of its own, run the same image once with `MIGRATE_ONLY=true` and the same volume
and variables.

## Updating from a 0.x release

There is no update path from a release before `1.0.0`. Start with an empty volume and enter sources,
users and API keys again.

## Backups

Take a consistent copy while grimoire runs, then copy it out of the container. The script refuses a
file that exists already:

```bash
docker exec grimoire node scripts/backup.ts /tmp/grimoire-backup.db
docker cp grimoire:/tmp/grimoire-backup.db ./grimoire-backup.db
docker exec grimoire rm /tmp/grimoire-backup.db
```

On Kubernetes:

```bash
kubectl exec deployment/grimoire -- node scripts/backup.ts /tmp/grimoire-backup.db
kubectl cp <pod>:/tmp/grimoire-backup.db ./grimoire-backup.db
kubectl exec deployment/grimoire -- rm /tmp/grimoire-backup.db
```

A backup only works for an instance with the same `ENCRYPTION_KEY`. For one with another key, see
[Moving an instance](moving.md).

Do not copy the file of a running grimoire: the copy can miss recent changes. While it is stopped,
copy all three files, `grimoire.db`, `grimoire.db-wal` and `grimoire.db-shm`.

## Restoring a backup

Restoring replaces everything written since the backup. With the volume `grimoire-data` and the backup
`grimoire-backup.db` in the current directory:

```bash
docker stop grimoire
docker run --rm --volume grimoire-data:/data --volume "$PWD":/backup \
  elnebuloso/grimoire:<VERSION_OF_THE_BACKUP> \
  sh -c 'rm -f /data/grimoire.db-wal /data/grimoire.db-shm && cp /backup/grimoire-backup.db /data/grimoire.db'
docker start grimoire
```

!!! danger "Delete the `-wal` and `-shm` files"
    Left in place, they can hold newer changes that SQLite applies to the restored file without any
    error. The command above deletes them.

After a failed update, start the version the backup was taken with, because a newer one updates the
restored file again.

On Kubernetes, scale the deployment to `0` replicas, run the same `rm` and `cp` in a pod that mounts
the volume, then scale it back to `1`.
