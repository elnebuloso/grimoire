<script lang="ts">
	import { resolve } from '$app/paths';
	import Outcome from '#lib/components/Outcome.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import { m } from '#lib/paraglide/messages.js';
</script>

<PageHead title={m.reset_done_title()} />
<Outcome>{m.reset_done()}</Outcome>
<p><a class="button primary" href={resolve('/login')}>{m.header_log_in()}</a></p>
