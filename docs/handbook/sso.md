# Single sign-on

!!! info "Prerequisites"
    - Reader: operator.
    - Required access: the environment of the grimoire container, and someone who can register an
      application at your identity provider.
    - `BASE_URL` is set and grimoire is reached over `https` (see
      [Reverse proxy](docker.md#reverse-proxy)).

Users can log in through any OpenID Connect provider, such as GitLab, Microsoft Entra ID or Google, as
well as with their password. Roles stay in grimoire: groups at the provider grant nothing.

## What a provider must support

- OpenID Connect with a discovery document at `<issuer>/.well-known/openid-configuration`. Plain
  OAuth 2.0 is not enough: logging in with GitHub accounts is not possible.
- A web application with a client secret (a confidential client).
- The authorization code flow with PKCE (`S256`).
- `email` and `email_verified` in the ID token, if accounts are to be created at a first login.

## Configuring a provider

1. Choose a key for the provider: lowercase letters and digits, such as `gitlab`. It is part of the
   redirect URI, so changing it later means registering the new URI at the provider.
2. Register grimoire at the provider as a web application with a client secret, the scopes `openid`
   and `email`, and the redirect URI `<BASE_URL>/auth/oidc/<key>/callback`, such as
   `https://grimoire.example.com/auth/oidc/gitlab/callback`.
3. Read the issuer from the provider:

    ```sh
    curl -s https://gitlab.example.com/.well-known/openid-configuration | jq -r .issuer
    ```

4. Set the variables and restart grimoire. In Docker Compose, under `environment:` of the grimoire
   service:

    ```yaml
    BASE_URL: https://grimoire.example.com
    OIDC_PROVIDERS: gitlab
    OIDC_GITLAB_ISSUER: https://gitlab.example.com
    OIDC_GITLAB_CLIENT_ID: <application id>
    OIDC_GITLAB_CLIENT_SECRET: <secret>
    OIDC_GITLAB_LABEL: GitLab
    OIDC_GITLAB_ALLOWED_DOMAINS: example.com
    ```

At its start grimoire logs the redirect URI of each provider. All variables are under
[Identity providers](configuration.md#identity-providers).

## Who gets an account

`OIDC_<KEY>_ALLOWED_DOMAINS` decides who gets an account at their first login. Such an account is a
user, never an admin.

- **Empty** (the default): nobody. Only people with a linked account or an invitation get in.
- **A list of domains**: anyone whose verified address is in one of them. The domain must match
  exactly; `example.com` does not allow `mail.example.com`.
- **`*`**: anyone with a verified address.

!!! danger "`*` with a public provider"
    With gitlab.com, Google or Microsoft personal accounts, `*` gives an account to anyone on the
    internet, and every account reads every internal source. Use `*` only with a provider that admits
    nobody but your organisation.

An invited person can accept through the provider whatever the allowed domains are. Someone who already
has an account links the provider to it themselves (see [Linking a provider to your
account](users.md#linking-a-provider-to-your-account)). grimoire never matches accounts by email
address.

## GitLab

- Issuer: the address of the instance, such as `https://gitlab.example.com` or `https://gitlab.com`.
- Register the application as confidential with the scopes `openid` and `email`.

## Microsoft Entra ID

- Register a single-tenant application. Issuer: `https://login.microsoftonline.com/<tenant id>/v2.0`.
  An issuer with `common`, `organizations` or `consumers` admits accounts of any tenant.
- Entra sends no `email_verified`. For accounts to be created, add the optional claims `email` and
  `xms_edov` to the ID token in the app registration; `xms_edov` says whether the address's domain
  is verified.
- Guests of your tenant sign in through your issuer too. To keep them out, set
  `OIDC_<KEY>_REQUIRED_CLAIMS=acct=0` (`0` member, `1` guest), with the optional claim `acct`.
- With **Assignment required** in the enterprise application, only users and groups assigned to it
  get a login at all.
- The client secret has an expiry date. Once it has passed, every login through Entra ends with `The
  login at the identity provider did not complete.` Create a new secret before then.

## Google

- Issuer: `https://accounts.google.com`. Create an OAuth client of the type web application.
- An allowed domain alone does not prove a person belongs to your Google Workspace: anyone can
  create a personal Google account with an address of your domain, and keeps it after leaving.
  Set `OIDC_<KEY>_REQUIRED_CLAIMS=hd=<your workspace domain>`; Google sends `hd` only for accounts
  of a Workspace.

## What blocking at the provider does not end

Blocking or deleting a user at the provider ends their next login there, but not their access. A running
session lasts up to 12 hours, and their API keys and a password they set keep working.

When someone leaves, have an admin delete their account in grimoire too. Block them at the provider as
well: with an address in an allowed domain, they would get a new account at their next login.

## Changing the issuer or the application

When the issuer changes, even by a trailing slash, or you register the application anew, the logins of
all users through it stop matching:

- users with a password log in with it and link the provider again under **Account**;
- users without one set a password first, through **Forgot your password?** or, where grimoire sends no
  mail, a password link from an admin.

## Troubleshooting

The log says more than the login page: look for lines starting with `OIDC`.

### The server does not start

The log names the variable and the reason, such as `BASE_URL is required when OIDC_PROVIDERS is set`
or `OIDC_GITLAB_ISSUER is required for the OIDC provider gitlab`. Two providers may not share an
issuer.

### `Logging in through the identity provider is not possible right now.`

The log has `OIDC provider <key> unavailable: …`: grimoire could not reach the provider, or the
provider answered with a server error or limited the rate. Check the network between the two; the next
login tries again.

### `Logging in through this identity provider is not set up correctly, and trying again will not help.`

Every login through the provider fails until you fix its settings. The log has one of these:

- `OIDC provider <key> misconfigured: discovery failed: …; check OIDC_<KEY>_ISSUER`: the issuer is
  wrong, or differs from the one the provider states.
- `OIDC login through <key> failed: invalid_client …`, `unauthorized_client` or HTTP 401: the client
  secret is wrong or expired, or the client ID is unknown to the provider.

### `The login at the identity provider did not complete.`

The log has `OIDC login through <key> failed: <error>`:

- `the flow cookie is expired`: the user took longer than 10 minutes at the provider.
- `the flow cookie is missing`: the login started under another host name than the one in `BASE_URL`,
  such as a short intranet name. Redirect the other names to `BASE_URL` in the reverse proxy. A
  browser that blocks cookies has the same effect.
- `access_denied`: the user cancelled at the provider, or it refused them. The login page then says
  `Login cancelled.`, an invitation `Cancelled. No account was created.`
- Anything else is the provider's own error, with its HTTP status and description.

### The provider shows an error about the redirect URI

Register the redirect URI exactly as grimoire logs it at its start, scheme and path included.

### `Your account at the identity provider may not log in here.`

The login lacks a claim of `OIDC_<KEY>_REQUIRED_CLAIMS` or has another value. If the claim name is
misspelled, every login through the provider is refused.
