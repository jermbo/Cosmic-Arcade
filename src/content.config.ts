import { defineCollection, reference } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { readGameProjects } from "../scripts/game-projects.js";
import { GAME_STATUSES, INPUTS, PLATFORMS } from "./games/game-fields";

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
	status: z.enum(GAME_STATUSES),
	date: z.coerce.date(),
	palette: paletteSchema,
	art: artSchema,
	tags: z.array(z.string()).default([]),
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
		if (!game.build) return;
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
