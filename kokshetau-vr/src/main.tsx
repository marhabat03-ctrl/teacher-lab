import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/lora/500.css";
import "@fontsource/lora/600.css";
import "@fontsource/lora/400-italic.css";
import "./index.css";
import App from "./App";

const boot = import.meta.env.DEV && location.search.includes("xr-emulator") ? import("./dev/emulator").then((m) => m.installEmulator()) : Promise.resolve();

void boot.then(() =>
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);

// Development-only hooks for automated checks (not included in production builds).
if (import.meta.env.DEV) {
  void Promise.all([import("./state/tourStore"), import("./components/scene/interactive"), import("./lib/xr")]).then(([tour, ui, xr]) => {
    Object.assign(window, { __tour: { get: tour.getTour, goTo: tour.goTo, interactives: ui.interactives, xr: xr.xrStore } });
  });
}
