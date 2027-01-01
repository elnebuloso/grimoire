# Search and index

!!! info "Prerequisites"
    - Reader: user who wonders why an agent finds something, or does not.

    New to grimoire? Read [Concepts](index.md) first.

`query` finds sections by the words they contain, not by similar meaning. Any one word of the question
is enough for a hit. A section ranks higher the more of the words it contains, and the rarer they are.

## Which words of a question count

| Rule | Example |
|---|---|
| Words are letters, digits and `_`; everything else separates them. | `auth-service` searches `auth` and `service`. |
| Upper and lower case and accents make no difference. | `Über` finds `uber`. |
| A word matches only as written. | `rollback` does not find `rollbacks`. |
| A word that occurs in no searched source is replaced: from 4 letters on by the most common word that differs in one letter. If there is none, from 5 letters on, by words starting with it. | `rollbak` searches `rollback`; `monatlich` finds `monatlicher`. |
| Common English and German words are left out. | `how`, `the`, `wie`, `und` |
| The 16 longest of the remaining words count, from the first 500 characters. | A pasted log is cut off. |

## What ranks higher

| Where the word occurs | Weight |
|---|---|
| In the page title or a heading above the section | 10 times the text |
| In the text | 1 |
| In a code block | A quarter of the text |

## What an answer holds

- At most 20 sections, best first, as many as fit the token budget: 3000 tokens unless the agent asks
  for another. A token is about four characters.
- `Did not fit:` lists the IDs of hits the budget left out. The agent can `read` them.
- `Not in any searched source: terraform` names words that no searched source contains. The topic is
  missing, the word is misspelled, or the documentation is in another language. A word in brackets was
  searched instead: `rollbak (searched as rollback)`.
- `Found in other sources: infra-docs` names up to five other sources that do contain the words, when
  the agent searched only certain ones.

These lines cover only sources the key may read.

## What is not searched

- Sources the key does not read. Without a key, that is every internal source.
- Pages an admin excluded, and pages that could not be read.

## When IDs change

The ID of a section, `<source>/<page>#<anchor>`, changes when its file is moved, its heading is renamed
or an admin changes the slug of the source. An agent that stored the old one gets
[not found](agent-api.md#errors) and finds the section again with `query` or `index`.
