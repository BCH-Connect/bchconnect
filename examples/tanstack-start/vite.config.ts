import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	// The same port for `dev` and `start`, matching `appMetadata.url` in the client.
	server: { port: 3000 },
	preview: { port: 3000 },
	plugins: [tanstackStart(), react()],
});
