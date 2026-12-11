// Copies the MediaPipe vision runtime into public/ so the camera picker works without a CDN.
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const from = join("node_modules", "@mediapipe", "tasks-vision", "wasm");
const to = join("public", "mediapipe");
mkdirSync(to, { recursive: true });
for (const f of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) copyFileSync(join(from, f), join(to, f));
copyFileSync(join("node_modules", "@mediapipe", "tasks-vision", "vision_bundle.js"), join(to, "vision_bundle.js"));
console.log("mediapipe runtime copied to public/mediapipe");
