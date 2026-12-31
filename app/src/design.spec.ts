import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const css = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
const design = readFileSync(new URL('../../docs/DESIGN.md', import.meta.url), 'utf8');

test('app.css and docs/DESIGN.md name the same colours with the same values', () => {
	const tokens = [...css.matchAll(/^\t--([\w-]+): light-dark\((#\w+), (#\w+)\);$/gm)];
	expect(tokens).not.toHaveLength(0);
	const shipped = tokens.flatMap(([, name, light, dark]) =>
		// A colour that is the same in both schemes stands there once, without a suffix.
		light === dark
			? [[name, light]]
			: [
					[`${name}-light`, light],
					[`${name}-dark`, dark]
				]
	);
	const documented = [...design.matchAll(/^ {2}([\w-]+): "(#\w+)"$/gm)].map(([, name, value]) => [
		name,
		value.toLowerCase()
	]);
	expect(Object.fromEntries(shipped)).toEqual(Object.fromEntries(documented));
});
