export interface MessageLink {
	href: string;
	label: string;
}

interface Said {
	text: string;
	/** The `Message` that shows it. */
	at: string;
	failed: boolean;
	/** Leads to what the text is about, where that may be out of view. */
	link?: MessageLink;
}

let said = $state<Said>();

/** What the last action did, shown until the next action or page. Only the browser sets it. */
export const message = {
	get current() {
		return said;
	}
};

/** Shows `text` in the `Message` named `at`, by default the one below the page's title. */
export function say(
	text: string,
	{ at = 'page', failed = false, link }: Partial<Omit<Said, 'text'>> = {}
) {
	said = { text, at, failed, link };
}

export function clearMessage() {
	said = undefined;
}
