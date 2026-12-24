import { spawn } from 'node:child_process';
import { cpSync, existsSync, rmSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { readLinkedEntries } from './game-entries.js';
import { readGameProjects } from './game-projects.js';

/** @typedef {{ slug: string, id: string, output: string }} Job */

const MAX_BUILDS_AT_ONCE = 4;

const root = process.cwd();
const publishFolder = join(root, 'public', 'games');

const jobs = findJobs();
const startedAt = Date.now();
// Half the cores: each build starts tools that use more than one.
const buildsAtOnce = Math.min(MAX_BUILDS_AT_ONCE, Math.max(1, Math.floor(availableParallelism() / 2)));
console.log(`Building ${jobs.length} games, ${buildsAtOnce} at a time.`);

const failed = await buildAll(jobs, buildsAtOnce);
if (failed.length > 0) {
	console.error(`\nThese games did not build: ${failed.join(', ')}. Nothing was published.`);
	process.exit(1);
}

// Only now, so a broken game leaves the last published builds in place.
rmSync(publishFolder, { recursive: true, force: true });
for (const { slug, output } of jobs) cpSync(output, join(publishFolder, slug, 'play'), { recursive: true });
console.log(`Published ${jobs.length} games in ${secondsSince(startedAt)}s.`);

/**
 * One job for each game entry with a build. A link to a project that does not exist stops the script.
 * @returns {Job[]}
 */
function findJobs() {
	const projects = new Map(readGameProjects(root).map((project) => [project.id, project]));
	const entries = readLinkedEntries(root);

	const brokenLinks = entries.filter((entry) => !projects.has(entry.build));
	for (const entry of brokenLinks) {
		console.error(`The game entry "${entry.slug}" links to "${entry.build}", but no game project has that name.`);
	}
	if (brokenLinks.length > 0) process.exit(1);

	return entries.map(({ slug, build }) => {
		const { id, folder, outDir } = projects.get(build);
		return { slug, id, output: join(root, folder, outDir) };
	});
}

/**
 * Builds each game project once, a few at a time.
 * @param {Job[]} allJobs
 * @param {number} atOnce
 * @returns {Promise<string[]>} The ids of the projects that did not build.
 */
async function buildAll(allJobs, atOnce) {
	const waiting = [...new Map(allJobs.map((job) => [job.id, job])).values()];
	/** @type {string[]} */
	const failedIds = [];

	const worker = async () => {
		for (let job = waiting.shift(); job; job = waiting.shift()) {
			if (!(await build(job))) failedIds.push(job.id);
		}
	};
	await Promise.all(Array.from({ length: atOnce }, worker));
	return failedIds;
}

/**
 * Builds one game. Its log shows only when the build fails, so the logs of two games never mix.
 * @param {Job} job
 * @returns {Promise<boolean>} True when the build made its outDir.
 */
function build({ id, output }) {
	const buildStartedAt = Date.now();
	return new Promise((resolve) => {
		const child = spawn('npm', ['run', 'build', '-w', id], { cwd: root });
		let log = '';
		child.stdout.on('data', (text) => (log += text));
		child.stderr.on('data', (text) => (log += text));
		child.on('error', (error) => (log += error.message));
		child.on('close', (code) => {
			if (code === 0 && existsSync(output)) {
				console.log(`  ✓ ${id} (${secondsSince(buildStartedAt)}s)`);
				return resolve(true);
			}
			console.error(`\n  ✗ ${id}\n${log}`);
			if (code === 0) console.error(`The build did not make its outDir "${output}".`);
			resolve(false);
		});
	});
}

/** @param {number} time */
function secondsSince(time) {
	return ((Date.now() - time) / 1000).toFixed(1);
}
