# Moving an instance

!!! info "Prerequisites"
    - Reader: operator.
    - Required access: an admin account on the old instance, and the log or a shell of the new
      container.
    - The new instance runs the same grimoire version as the old one, or a newer one.

Use an export whenever the `ENCRYPTION_KEY` changes: for a new instance with a key of its own, or a new
key for the same instance. Where the key stays, a [backup](database.md#backups) is enough.

## What an export carries

One file with the sources and their access tokens, the users with their roles, passwords and linked
identity providers, the API keys, and the settings. After the import:

- the pages come back with the first sync of each source, which starts by itself unless
  all syncs were paused;
- everybody logs in again;
- invitations and password links not used yet have to be sent again;
- the sync history, the queries without results and the request counts of the API keys are gone.

Users of an identity provider can log in through it only if the new instance configures it with the
same issuer (see [Single sign-on](sso.md)).

## Export

On the old instance, an admin opens `Management > Settings` and downloads the export with their current
password and a new passphrase. An admin without a password sets one first (see [Setting a first
password](users.md#setting-a-first-password)). If the password is refused and grimoire sends mail, the
page leads to **Account**, which [mails a link for a new one](users.md#forgot-your-password).

!!! danger "Keep the file like a password"
    The file and its passphrase together reveal the access token of every source. Delete the file
    once it is imported. Without the passphrase it cannot be imported, and nobody can recover it.

### `The access tokens of these sources cannot be read with the encryption key of this instance`

The named sources stored their token under another `ENCRYPTION_KEY`. The message links each of them. An
admin enters its token again or removes it, then exports again. In the form of such a source, the token
field says that the stored one cannot be decrypted.

## Import

Start the new instance with an empty volume and its own `ENCRYPTION_KEY`: an export goes only into an
instance without users and sources. Then import it in one of two ways.

### On the setup page

1. Take the [setup token](docker.md#setup-token) from the log of the new instance.
2. Open `/setup` and fill in **Move an instance here**. If the import is refused, the right token stays
   in the form, but you choose the file and enter the passphrase again.
3. Log in with an account from the export.

An export over 512 KB is refused with status `413`: set `BODY_SIZE_LIMIT=10M` on the new instance, or
use the script.

### With the script

Copy the file into the container, import it, and delete it there. The script asks for the passphrase
and needs a terminal:

```bash
docker cp ./acme-docs-2026-11-04.grimoire-export grimoire:/tmp/import.grimoire-export
docker exec -it grimoire node scripts/import.ts /tmp/import.grimoire-export
docker exec grimoire rm /tmp/import.grimoire-export
```

On Kubernetes:

```bash
kubectl cp ./acme-docs-2026-11-04.grimoire-export <pod>:/tmp/import.grimoire-export
kubectl exec -it deployment/grimoire -- node scripts/import.ts /tmp/import.grimoire-export
kubectl exec deployment/grimoire -- rm /tmp/import.grimoire-export
```

It ends with a line starting `Imported 2 users and 14 sources.`

### Sources that cannot sync

After either import, you are told which sources are on a Git host the new instance may not reach. The
script names them, or the login page and the log do; the log also gives the reasons. After the first
sync, the overview shows admins the reason for each source. Add those hosts to `GIT_ALLOWED_HOSTS` (see
[Git servers](docker.md#git-servers)) and restart.

### Refused imports

Nothing is written when an import is refused.

| Message | Fix |
|---|---|
| `This instance has users or sources already; …` | Start the new instance with an empty volume. |
| `The passphrase is wrong, or the file was changed or cut short since it was exported.` | Check the passphrase; otherwise copy the file again, or export again. |
| `The export comes from a newer grimoire…` | Update the new instance to at least the version that exported. |
| `The file is not a grimoire export.` | Choose the `.grimoire-export` file. |

## Changing the encryption key

1. Export the instance.
2. Take a [backup](database.md#backups): with the old key, it is the way back if the import fails.
3. Stop grimoire, give it an empty volume and the new `ENCRYPTION_KEY`, and start it.
4. Import the export.
5. Delete the export, and once the new instance works, the old volume.
