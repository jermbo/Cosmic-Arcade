import { defineCollection, reference } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { readGameProjects } from "../scripts/game-projects.js";
import { CATEGORIES, INPUTS, PLATFORMS } from "./games/game-fields";

const gameProjects = readGameProjects();
const gameProjectIds = new Set(gameProjects.map((project) => project.id));

const hexColor = z
	.string()
	.regex(/^#[0-9A-Fa-f]{6}$/, "Use a #RRGGBB hex color.");

const paletteSchema = z.object({
	base: hexColor,
	shape: hexColor,
	ink: hexColor,
});

const artSchema = z
	.object({
		tall: z.string().optional(),
		wide: z.string().optional(),
	})
	.optional();

const builds = defineCollection({
	loader: () => gameProjects,
	schema: z.object({
		engine: z.string(),
		outDir: z.string(),
		folder: z.string(),
		/** The version of the game project. It decides readiness: below 1.0.0 is a prototype. */
		version: z.string(),
		/** The build ships a manifest and a service worker, so it installs to a home screen. */
		installable: z.boolean(),
		/** The day of the last release worth calling out. The game shows "Updated" for 21 days. */
		updated: z.iso.date().optional(),
	}),
});

/** Short notes for the "How it was built" box. The box is hidden when this is missing. */
const builtSchema = z
	.object({
		helped: z.string(),
		missed: z.string(),
		hand: z.string(),
	})
	.optional();

const sharedFields = {
	title: z.string(),
	tagline: z.string(),
	/** Only for an entry with no build. An entry with a build takes its readiness from its version. */
	status: z.literal("idea").optional(),
	/** The day the game joined the arcade. It decides the cabinet number, Newest and the New badge. */
	date: z.coerce.date(),
	palette: paletteSchema,
	art: artSchema,
	categories: z
		.array(z.enum(CATEGORIES, { error: (issue) => `"${issue.input}" is not a category. Use one of: ${CATEGORIES.join(", ")}.` }))
		.min(1, "Give the game one or more categories."),
	built: builtSchema,
};

/** The link from an entry to the game project that makes its build. */
const buildFields = {
	build: reference("builds").optional(),
	platforms: z.array(z.enum(PLATFORMS)).optional(),
	inputs: z.array(z.enum(INPUTS)).optional(),
};

const videoGame = z.object({
	...sharedFields,
	...buildFields,
	kind: z.literal("video"),
});

/** A tabletop game may have a build too: a helper to use at the table. */
const tabletopGame = z.strictObject({
	...sharedFields,
	...buildFields,
	kind: z.literal("tabletop"),
	/** The page of the build that prints the rulebook, such as "print.html". */
	printable: z.string().optional(),
});

const gameEntry = z
	.discriminatedUnion("kind", [videoGame, tabletopGame])
	.superRefine((game, context) => {
		if (!game.build) {
			if (game.status !== "idea") {
				context.addIssue({
					code: "custom",
					message: 'An entry with no build is an idea: give it "status: idea".',
					path: ["status"],
				});
			}
			return;
		}
		if (game.status) {
			context.addIssue({
				code: "custom",
				message: "An entry with a build takes its readiness from the version of its game project. Remove status.",
				path: ["status"],
			});
		}
		if (!gameProjectIds.has(game.build.id)) {
			context.addIssue({
				code: "custom",
				message: `The build "${game.build.id}" names no game project in games/.`,
				path: ["build"],
			});
		}
		if (!game.platforms?.length || !game.inputs?.length) {
			context.addIssue({
				code: "custom",
				message: "A game with a build must give its platforms and inputs.",
				path: ["build"],
			});
		}
	});

const games = defineCollection({
	loader: glob({ pattern: "*/index.md", base: "./src/content/games" }),
	schema: gameEntry,
});

/**
 * The rulebook chapters of a tabletop game: <game project>/rules/<chapter>.md. They live with
 * the game, so the game has its rules wherever it runs.
 */
const rules = defineCollection({
	loader: glob({ pattern: "*/rules/*.md", base: "./games" }),
	schema: z.strictObject({
		title: z.string(),
		summary: z.string(),
		order: z.number(),
	}),
});

export const collections = { builds, games, rules };
