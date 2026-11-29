// @ts-check
import { defineConfig } from "astro/config";
import { kitPageInDev } from "./scripts/kit-page-in-dev.js";
import { playPagesInDev } from "./scripts/play-pages-in-dev.js";

export default defineConfig({
	trailingSlash: "always",
	prefetch: { prefetchAll: true, defaultStrategy: "hover" },
	integrations: [playPagesInDev(), kitPageInDev()],
});
