-- Where a dead link stands, for whoever repairs it: the link as written, the file it is in when
-- that is not the page but one the page includes (a path in the repository or a URL), and the line
-- in that file. NULL: a link that works, or one indexed before this was kept.
ALTER TABLE links ADD COLUMN written TEXT;
ALTER TABLE links ADD COLUMN included_file TEXT;
ALTER TABLE links ADD COLUMN line INTEGER;
-- Sources with dead links are indexed again at their next check. A paused one keeps the commit it
-- shows: nothing would index it.
UPDATE sources SET last_commit = NULL
WHERE paused = 0 AND id IN (
	SELECT pages.source_id FROM links JOIN pages ON pages.id = links.page_id WHERE links.dead = 1
);
