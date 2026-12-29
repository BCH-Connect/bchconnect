import { defineConfig, mergeConfig } from "tsdown/config";
import { baseConfig } from "../../tsdown.config.base.ts";

export default defineConfig(
	mergeConfig(baseConfig, {
		entry: ["src/index.ts"],
		platform: "neutral",
		// Marks every export as client-only for React Server Components bundlers.
		// JavaScript only: a statement in a declaration file is a type error for consumers.
		banner: { js: '"use client";' },
	}),
);
