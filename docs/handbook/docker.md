# Running grimoire

!!! info "Prerequisites"
    - Reader: operator.
    - Required access: the Docker host, or the Kubernetes namespace grimoire runs in.

    New to grimoire? Read [Concepts](index.md) first.

grimoire runs as one container with a volume at `/data`, behind a reverse proxy that terminates
TLS. Every setting is an environment variable; [Configuration](configuration.md) lists them all.

## Image

The image is `elnebuloso/grimoire:<version>`, the release version without its `v`: release `v1.2.0`
is `elnebuloso/grimoire:1.2.0`. There is no `latest` tag. The examples on this page use `1.0.0`;
replace it with the current release.

To update, take a [backup](database.md#backups), change the version and start again. The way back is
under [Schema updates](database.md#schema-updates).

## Docker Compose

grimoire with Caddy as reverse proxy. Save as `compose.yaml`:

```yaml
services:
  grimoire:
    image: elnebuloso/grimoire:1.0.0
    restart: unless-stopped
    volumes:
      - grimoire-data:/data
    environment:
      ENCRYPTION_KEY: ${ENCRYPTION_KEY:?generate one with openssl rand -base64 32}
      SYNC_SCHEDULE: "*/5 * * * *"
      TZ: Europe/Berlin
      PROTOCOL_HEADER: x-forwarded-proto
      ADDRESS_HEADER: x-forwarded-for

  proxy:
    image: caddy:2.11.7
    restart: unless-stopped
    command: caddy reverse-proxy --from :8080 --to grimoire:3000
    ports:
      - "8080:8080"

volumes:
  grimoire-data:
```

Generate the encryption key into `.env` next to it, start, and read the setup token:

```bash
echo "ENCRYPTION_KEY=$(openssl rand -base64 32)" > .env
docker compose up --detach
docker compose logs grimoire
```

Then open `http://localhost:8080/manage` (see [Management area](admin.md#first-start)).

Keep `.env`: every start needs the same key (see [Encryption key](database.md#encryption-key)).

For a public domain, replace `:8080` with the domain, such as `--from grimoire.example.com`,
publish ports `80` and `443` instead of `8080`, and mount a volume at `/data` of the proxy:
Caddy then obtains and keeps a TLS certificate.

## Docker without Compose

For a host where a reverse proxy on the same host forwards to port `3000`:

```bash
docker run --detach --name grimoire \
  --publish 127.0.0.1:3000:3000 \
  --volume grimoire-data:/data \
  --env ENCRYPTION_KEY="<KEY_FROM_OPENSSL_RAND_BASE64_32>" \
  --env PROTOCOL_HEADER=x-forwarded-proto \
  --env ADDRESS_HEADER=x-forwarded-for \
  elnebuloso/grimoire:1.0.0
```

The setup token is in `docker logs grimoire`.

## Kubernetes

A Secret with the encryption key, a volume, one pod and a Service. Save as `grimoire.yaml`, fill in
the placeholders, and apply it with `kubectl apply --namespace <namespace> --filename grimoire.yaml`:

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: grimoire
type: Opaque
stringData:
  # Every start needs the same key: keep a copy outside the cluster.
  ENCRYPTION_KEY: "<KEY_FROM_OPENSSL_RAND_BASE64_32>"
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: grimoire-data
spec:
  # One writer only: SQLite corrupts on ReadWriteMany and network file systems.
  accessModes: [ReadWriteOnce]
  resources:
    requests:
      storage: 1Gi
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: grimoire
spec:
  # Exactly one process per database file.
  replicas: 1
  # The old pod stops before the new one opens the database.
  strategy:
    type: Recreate
  selector:
    matchLabels:
      app: grimoire
  template:
    metadata:
      labels:
        app: grimoire
    spec:
      securityContext:
        # The server runs as uid 1000 and must be able to write the volume.
        fsGroup: 1000
      containers:
        - name: grimoire
          # No latest tag: change the version to update.
          image: elnebuloso/grimoire:1.0.0
          ports:
            - containerPort: 3000
          env:
            - name: ENCRYPTION_KEY
              valueFrom:
                secretKeyRef:
                  name: grimoire
                  key: ENCRYPTION_KEY
            - name: TZ
              value: Europe/Berlin
            # Set only the headers your Ingress controller really sends.
            - name: PROTOCOL_HEADER
              value: x-forwarded-proto
            - name: ADDRESS_HEADER
              value: x-forwarded-for
          resources:
            requests: { cpu: 250m, memory: 512Mi }
            limits: { cpu: "1", memory: 512Mi }
          volumeMounts:
            - name: data
              mountPath: /data
      volumes:
        - name: data
          persistentVolumeClaim:
            claimName: grimoire-data
---
apiVersion: v1
kind: Service
metadata:
  name: grimoire
spec:
  selector:
    app: grimoire
  ports:
    - port: 3000
      targetPort: 3000
```

Route an Ingress with TLS to the Service on port `3000`. With `ADDRESS_HEADER` set, nothing but the
Ingress controller may reach the Service (see [Reverse proxy](#reverse-proxy)). The setup token is in
`kubectl logs deployment/grimoire`.

The pod listens only once the database schema is up to date. If you add a liveness probe, a long schema
update can get the pod restarted before it finishes. To avoid that, run the update in an init container
with the same image, volume and `env`, and `MIGRATE_ONLY=true`.

### Memory and CPU limits

Start with the limits of the example, 1 CPU and 512 MiB. What is needed depends on the largest source,
not on the number of sources, because they are indexed one at a time. Measured values and what happens
below these limits are under [Memory and CPU](configuration.md#memory-and-cpu).

## Setup token

While no admin account exists, grimoire logs a setup token on every start, whatever `LOG_LEVEL`
says:

```text
No admin account yet. Set it up at /setup with the setup token 7GQm…
```

Pass it to whoever sets up the admin account. A restart before the setup logs a new token and voids the
old one. If the log has several such lines, only the latest counts.

## Reverse proxy

1. Pass on the original protocol, the client address and the `Host` header.
2. Set `PROTOCOL_HEADER` and `ADDRESS_HEADER` to the headers the proxy sends, and only to those:
   with an `ADDRESS_HEADER` the proxy does not send, every login fails with `500`.
3. Let nothing but the proxy reach grimoire's port. Whoever reaches it directly can set the address
   header themselves and get past the limits on failed logins.
4. Serve grimoire over `https`. Plain `http` works only on `localhost`.
5. Leave `/robots.txt` and the header `X-Robots-Tag` unchanged: they keep grimoire out of search
   engines.

Without `ADDRESS_HEADER`, all failed logins count for the proxy's address, so 50 typos of all users
within 15 minutes lock everybody out.

### Every form fails with `Cross-site POST form submissions are forbidden`

grimoire takes the form for one from another site, because the protocol or host it sees is not the one
in the browser. Check, in order:

1. Served directly over `http`, without a proxy: put a proxy in front, as in
   [Docker Compose](#docker-compose).
2. `PROTOCOL_HEADER` not set: grimoire assumes `https`. Set it to the header carrying the original
   protocol, such as `x-forwarded-proto`.
3. The proxy replaces `Host` with the name of the upstream (nginx does unless configured with
   `proxy_set_header Host $host;`): keep `Host`, or set `HOST_HEADER` to the header carrying the
   original host, such as `x-forwarded-host`.

Neither `ORIGIN` nor `BASE_URL` has any effect here.

### The login is accepted, and the next page asks for it again

The browser dropped the login cookie. On every host but `localhost`, it keeps the cookie only over
`https`. Serve grimoire over `https`, for example `https://grimoire.lan` instead of
`http://grimoire.lan:8080`.

## Mail

With mail set up, users reset a forgotten password themselves, and invitations and password links go
out by mail. Without it, admins pass these links on by hand.

Set `SMTP_HOST`, `SMTP_FROM` and `BASE_URL`, and `SMTP_USER` with `SMTP_PASSWORD` if the server asks
for a login. The mail server must offer TLS: from the start on port `465`, through STARTTLS on any
other. For a server on the same host without TLS, such as a mail catcher, set
`SMTP_ALLOW_PLAINTEXT=true`.

A mail that could not be sent is logged with its subject and the error.

## Environment variables

All variables with their defaults are under [Configuration](configuration.md#environment-variables).

### The server does not start: `Invalid environment variables`

The log names every variable with a missing or invalid value and the reason below it:

```text
Invalid environment variables:

ENCRYPTION_KEY
  - required: 32 random bytes, base64, e.g. `openssl rand -base64 32`
```

Correct the value and start again.

## Git servers

grimoire connects to Git servers only over `https` on port 443, and only at public internet
addresses.

- **A Git server inside your network, or on another port:** add its host name to
  `GIT_ALLOWED_HOSTS`, such as `gitlab.acme.example`. Until then admins see
  `The server may not connect to <host>. …`, and every start logs a warning
  `source <slug> cannot sync: …` for each source concerned.
- **Outgoing connections through a proxy** (`HTTPS_PROXY`, `https_proxy`, `ALL_PROXY` or `all_proxy`
  set): list every Git host your sources use, public ones included. `NO_PROXY` does not change that.
- **A certificate of your own CA:** mount a file with the CA certificates and set `GIT_SSL_CAINFO` to
  its path. It replaces the CAs of the image, so if sources also live on public hosts, append your CA
  to a copy of the image's `/etc/ssl/certs/ca-certificates.crt`.

Git configuration in the container, such as `url.<base>.insteadOf` or `http.proxy`, is ignored.

## Lost admin access

When no admin can log in any more, make another existing account an admin. grimoire keeps running
meanwhile:

```bash
docker exec grimoire node scripts/grant-admin.ts <EMAIL_ADDRESS>
```

To give that account a new password as well, add `--password`. The script asks for it twice and needs a
terminal:

```bash
docker exec -it grimoire node scripts/grant-admin.ts <EMAIL_ADDRESS> --password
```

A new password ends every session of the account. If the script says `No account has that email address;
nothing was changed.`, use the address of an account that exists, or let the person log in once through
an identity provider that creates accounts for their domain (see [Who gets an
account](sso.md#who-gets-an-account)).

Whoever may run `docker exec` or `kubectl exec` in the container can do this, so restrict who may.
