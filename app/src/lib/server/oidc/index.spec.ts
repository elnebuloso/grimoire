import { expect, it, vi } from 'vitest';

vi.mock('$app/env/private', () => ({
	OIDC_PROVIDERS: 'gitlab entra google',
	BASE_URL: 'https://grimoire.example'
}));
for (const key of ['gitlab', 'entra', 'google']) {
	const prefix = `OIDC_${key.toUpperCase()}_`;
	vi.stubEnv(`${prefix}ISSUER`, `https://${key}.example.com`);
	vi.stubEnv(`${prefix}CLIENT_ID`, 'id');
	vi.stubEnv(`${prefix}CLIENT_SECRET`, 'secret');
	vi.stubEnv(`${prefix}LABEL`, `Login ${key}`);
}
const { describeLinks } = await import('./index');

it('lists links in the order of the configuration, those to former providers last', () => {
	const issuers = ['https://a-former.example.com', 'https://entra.example.com'];
	expect(describeLinks([...issuers, 'https://gitlab.example.com'])).toEqual([
		{ issuer: 'https://gitlab.example.com', label: 'Login gitlab', configured: true },
		{ issuer: 'https://entra.example.com', label: 'Login entra', configured: true },
		{ issuer: 'https://a-former.example.com', label: 'a-former.example.com', configured: false }
	]);
});
