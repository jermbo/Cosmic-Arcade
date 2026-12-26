// Asks the worker for a job. When the same job is asked again before it ran, the old one is dropped.
import type { Answer, JobName, Jobs, Request } from './jobs.ts';

type Result<Name extends JobName> = ReturnType<Jobs[Name]>;

interface Waiting {
	request: Request;
	finish: (result: unknown) => void;
	fail: (error: Error) => void;
}

const worker = new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' });
const queue: Waiting[] = [];
let running: Waiting | null = null;
let lastId = 0;

/** Gives null when a newer request of the same job took its place. */
export function ask<Name extends JobName>(name: Name, ...input: Parameters<Jobs[Name]>): Promise<Result<Name> | null> {
	const old = queue.findIndex((waiting) => waiting.request.name === name);
	if (old >= 0) queue.splice(old, 1)[0].finish(null);
	return addToQueue(name, input) as Promise<Result<Name> | null>;
}

/** Like `ask`, but every request gets its answer. For a list of designs. */
export function askEach<Name extends JobName>(name: Name, ...input: Parameters<Jobs[Name]>): Promise<Result<Name>> {
	return addToQueue(name, input) as Promise<Result<Name>>;
}

function addToQueue(name: JobName, input: unknown[]): Promise<unknown> {
	return new Promise((finish, fail) => {
		queue.push({ request: { id: ++lastId, name, input }, finish, fail });
		runNext();
	});
}

function runNext() {
	if (running) return;
	running = queue.shift() ?? null;
	if (running) worker.postMessage(running.request);
}

worker.onmessage = ({ data }: MessageEvent<Answer>) => {
	const done = running;
	running = null;
	if (done?.request.id === data.id) {
		if (data.problem) done.fail(new Error(data.problem));
		else done.finish(data.result);
	}
	runNext();
};
