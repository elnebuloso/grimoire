import { describe, it, expect } from 'vitest';
import { connectCommand } from './connect-command';

describe('connectCommand', () => {
	it('sends the key in a header, on one line for every shell', () => {
		expect(connectCommand('https://docs.example.com', 'acme-docs', 'grimoire_abc')).toBe(
			'claude mcp add --transport http --scope user acme-docs https://docs.example.com/mcp --header "Authorization: Bearer grimoire_abc"'
		);
	});

	it('connects without a header when there is no key', () => {
		expect(connectCommand('https://docs.example.com', 'acme-docs', null)).toBe(
			'claude mcp add --transport http --scope user acme-docs https://docs.example.com/mcp'
		);
	});
});
