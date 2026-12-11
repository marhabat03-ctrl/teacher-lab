import basicSsl from "@vitejs/plugin-basic-ssl";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/**
 * The XR library lazily bundles a desktop headset emulator (~7 MB of demo rooms).
 * Production never uses it (emulate: false), so replace it with an empty module.
 */
const noXREmulator = (): Plugin => ({
  name: "no-xr-emulator",
  apply: "build",
  enforce: "pre",
  resolveId(id, importer) {
    if (id === "./emulate.js" && importer?.includes("@pmndrs/xr")) return "\0no-xr-emulator";
  },
  load(id) {
    if (id === "\0no-xr-emulator") return "export function emulate() {}";
  },
});

// HTTPS=1 npm run dev — self-signed HTTPS so a VR headset on the same Wi-Fi can open the dev server
// (WebXR works only on https:// or localhost).
export default defineConfig({
  plugins: [react(), tailwindcss(), noXREmulator(), ...(process.env.HTTPS ? [basicSsl()] : [])],
  build: { chunkSizeWarningLimit: 2000 },
});
