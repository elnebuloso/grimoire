/** Stops a process started with `detached` and everything it started. */
export function killGroup(pid: number | undefined) {
	if (pid === undefined) return;
	try {
		process.kill(-pid, 'SIGKILL');
	} catch {
		// Gone already: it ended before the kill.
	}
}
