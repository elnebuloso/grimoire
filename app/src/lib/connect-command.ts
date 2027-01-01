/**
 * The `claude mcp add` command for this instance: with the key, a placeholder for it, or without
 * one (null) for a visitor, who reads the public sources. On one line, since every shell continues
 * a line in its own way; `--header` last, since it takes every value after it.
 */
export function connectCommand(origin: string, mcpName: string, key: string | null): string {
	const command = `claude mcp add --transport http --scope user ${mcpName} ${origin}/mcp`;
	return key === null ? command : `${command} --header "Authorization: Bearer ${key}"`;
}
