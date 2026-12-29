import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	// The same port for `dev` and `start`, matching `appMetadata.url` in the client.
	server: { port: 5173 },
	preview: { port: 5173 },
	plugins: [react()],
});
