import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const css = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
const design = readFileSync(new URL('../../docs/DESIGN.md', import.meta.url), 'utf8');

/** The colours of one scheme in the front matter, by name. */
function designColors(scheme: 'light' | 'dark') {
	const group = design.match(new RegExp(`^  ${scheme}:\\n((?:    .+\\n)+)`, 'm'))![1];
	return Object.fromEntries(
		[...group.matchAll(/^ {4}([\w-]+): "(.+)"$/gm)].map(([, name, value]) => [
			name,
			value.toLowerCase()
		])
	);
}

test('app.css and docs/DESIGN.md name the same colours with the same values', () => {
	const tokens = [...css.matchAll(/^\t--([\w-]+): light-dark\((#\w+), (#\w+)\);$/gm)];
	expect(tokens).not.toHaveLength(0);
	expect(Object.fromEntries(tokens.map(([, name, light]) => [name, light]))).toEqual(
		designColors('light')
	);
	expect(Object.fromEntries(tokens.map(([, name, , dark]) => [name, dark]))).toEqual(
		designColors('dark')
	);
});
