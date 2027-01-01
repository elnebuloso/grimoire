# Your account and API keys

!!! info "Prerequisites"
    - Reader: user, invited by an admin or with an account at an identity provider grimoire accepts.

    New to grimoire? Read [Concepts](index.md) first.

## Accepting the invitation

Open the link you got and choose a password, or log in through an identity provider if one is offered.
If somebody else is logged in in this browser, the page says so, and creating the account logs them out.
The link works once and for 7 days.

If the link is no longer valid, log in if you already created your account. Otherwise ask an admin to
send it again. If the page says `Link incomplete`, the end of the address is missing. Copy all of it
from the message.

## Logging in

A login ends after 60 minutes without activity, and after 12 hours in any case. A page left open does
not count as activity, although it keeps itself up to date. If you send something from a page after
that, nothing is changed. The login page says so and leads back to the page.

`Too many wrong passwords.` appears after 5 wrong passwords for one account within 15 minutes, at the
login or where a page asks for your current password. Even the right one is then refused. Wait up to 15
minutes, or set a new password through a mailed link ([Forgot your password?](#forgot-your-password)),
which ends the wait on the computer you set it on. Where grimoire sends mail, the login page offers that
link with the refusal.

## Forgot your password?

The link is mailed to you and works once, for one hour. The page says the same whether the address has
an account or not. If no mail comes, look in the spam folder and check the address. If the login page
tells you to ask an admin, grimoire sends no mail. Ask for a password link.

If you are logged in, enter any password as your current one under **Account**. Once it is refused,
**Send me a link** mails you the same link. This also works during the wait after too many wrong
passwords.

`Too many requests for a new password from your network.` appears because everyone behind the same
address, such as an office, shares a limit of 5 requests an hour. Wait, or ask an admin for a link.

Setting a new password logs you out everywhere. Your API keys stay valid.

## Logging in through an identity provider

A provider logs you in to the account it is linked to. If the login is refused, the login page names the
provider and the reason. It also shows the address the provider sent if that tells which account was
refused.

You can then log in with your password and still get to the page you wanted. If there was none and the
reason tells you to link the provider, you get to **Account**, where you can link it. If you accept an
invitation through a provider and are refused, the invitation shows the reason itself and stays valid.

| Message | What to do |
|---|---|
| `An account with this email address exists already.` | Log in the way you usually do and [link the provider](#linking-a-provider-to-your-account). If you have no other way to log in, [set a password](#forgot-your-password). |
| `No account can be created for this address.` | If you have an account, log in with your password and link the provider. Otherwise ask an admin for an invitation. |
| `This identity provider creates no accounts here.` | If you have an account, log in with your password and link the provider. Otherwise ask an admin for an invitation. |
| `The identity provider sent no email address, so no account can be created.` | If you have an account, log in with your password and link the provider. Otherwise ask an admin for an invitation. |
| `Your account at the identity provider may not log in here.` | Use the account of your organisation, or ask an admin which accounts may log in. |
| `Login cancelled.` | You cancelled at the provider. Start again, or log in another way. On an invitation it reads `Cancelled. No account was created.` |
| `The login at the identity provider did not complete.` | Start again, and finish within 10 minutes. |
| `Too many logins through the identity provider from your network did not complete.` | Wait a few minutes, or log in with your password. |

### Linking a provider to your account

Under **Account**, in the menu with your email address, link the provider with your password. From then
on it logs you in to this account, whatever address it reports. Your sessions in other browsers end.

You can remove the login through a provider there as well. If it is your only way to log in, set a
password first.

If you cancel at the provider, **Account** says `Cancelled. Nothing was linked.` You can start again
there when you want to.

### Setting a first password

An account created through an identity provider has no password. You need one to link another provider,
and as an admin to invite or make other admins and to export the instance.

Have a link mailed to you under **Account**, or ask an admin for a password link where grimoire sends no
mail. Setting the password logs you out everywhere, so log in again with it.

## API keys

An agent needs an API key to read internal sources. Create one under **API keys**:

1. Choose all sources, future ones included, or only certain ones. Every key reads the public sources
   as well.
2. Copy the key, or the ready-made command for Claude Code, before you close the dialog: it is shown
   only once.
3. Connect the agent as described under [Connecting agents](agents.md).

You can change the name, the sources and the expiry of a key later without replacing it. If a key is
lost or leaked, revoke it, create a new one and [replace it in the agent](agents.md#replacing-the-key).

With more than 25 keys the list has a search and the filter **Status**, which finds the keys to look
after: expired, expiring within 14 days, or unused in the last 90 days. A key never used counts as
unused, and an expired one can be both.

If a source you need is missing, ask an admin to add it.

Admins see the questions your agents ask that the documentation does not answer, with the name of the
key and your email address. Such a question is deleted after 30 days.

## When your account is deleted

Your API keys stop working at once, and your sessions end.
