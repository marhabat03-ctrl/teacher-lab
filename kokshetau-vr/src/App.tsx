import { AboutLesson } from "./components/ui/AboutLesson";
import { LocationPicker } from "./components/ui/LocationPicker";
import { Questions } from "./components/ui/Questions";
import { StartScreen } from "./components/ui/StartScreen";
import { Toast } from "./components/ui/Toast";
import { TourHUD } from "./components/ui/TourHUD";
import { Experience } from "./components/scene/Experience";
import { useTour } from "./state/tourStore";

export default function App() {
  const started = useTour((s) => s.started);
  const panel = useTour((s) => s.panel);
  const inVR = useTour((s) => s.inVR);

  return (
    <main className="h-dvh w-full overflow-hidden bg-night font-sans text-ink">
      <Experience />
      {inVR ? (
        <div className="fixed inset-x-0 bottom-6 z-30 mx-auto w-fit rounded-full bg-night/70 px-5 py-2.5 text-sm text-white backdrop-blur">
          VR режимі қосулы — көзілдірікке қараңыз
        </div>
      ) : started ? (
        <TourHUD />
      ) : (
        <StartScreen />
      )}
      {panel === "picker" && <LocationPicker />}
      {panel === "about" && <AboutLesson />}
      {panel === "questions" && <Questions />}
      <Toast />
    </main>
  );
}
