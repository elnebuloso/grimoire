# Sync and search

- **`deleteStaleIndex` on the unchanged path of a sync** is safe only because the queue chains
  the runs of one source and `syncSource` has no caller outside the queue. Keep it that way.
- **Search lookups run on rowid ranges per source**, cached per `index_generation`; every write of
  pages/snippets must go through `replaceSourceIndex`.
- **A new field on `IndexJob`** also goes into `scripts/image-smoke.sh`; `make image && make
  image-smoke` before the push.
