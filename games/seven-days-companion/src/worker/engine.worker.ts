import { jobs } from './jobs.ts';
import type { Answer, Request } from './jobs.ts';

self.onmessage = ({ data }: MessageEvent<Request>) => {
	const answer: Answer = { id: data.id };
	try {
		answer.result = (jobs[data.name] as (...input: unknown[]) => unknown)(...data.input);
	} catch (error) {
		answer.problem = String(error);
	}
	self.postMessage(answer);
};
