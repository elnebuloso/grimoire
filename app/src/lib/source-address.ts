import { resolve } from '$app/paths';
import { navigating, page } from '$app/state';

type SourceTab = 'pages' | 'history' | 'settings';

/** `page.url`, whose search params are read-only, or a plain URL. */
type Address = { searchParams: { toString(): string } };

/** Where the list of sources is or is going: a filter just chosen counts before its rows are here. */
export function listAddress(): Address {
	const { to } = navigating;
	return to?.route.id?.startsWith('/manage/sources') ? to.url : page.url;
}

/** `url`'s query without the previewed page: the search, filters, sort and page of the list. */
function listQuery(url: Address, preview?: string): string {
	const query = new URLSearchParams(url.searchParams.toString());
	query.delete('preview');
	if (preview) query.set('preview', preview);
	return query.size > 0 ? `?${query}` : '';
}

/** The list of sources as `url` shows it, with no source open. */
export function sourceListAddress(url: Address): string {
	return resolve('/manage/sources') + listQuery(url);
}

/** A source open beside the list of sources, which stays as `url` shows it. `field` names one of its settings to start at. */
export function sourceAddress(
	url: Address,
	id: number | 'new',
	{ tab, preview, field }: { tab?: SourceTab; preview?: string; field?: string } = {}
): string {
	return (
		resolve('/manage/sources/[id]/[[tab=tab]]', { id: String(id), tab }) +
		listQuery(url, preview) +
		(field ? `#${field}` : '')
	);
}
