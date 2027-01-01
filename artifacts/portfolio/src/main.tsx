import "./index.css";
import "./retro.css";
import { createRoot } from "react-dom/client";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import MotionFallback from "./components/MotionFallback";
import { fitPixels } from "./lib/pixel";

fitPixels();

/** Text laid out in a stand-in font has to be laid out, split and measured all over again. index.html asks for the
    fonts before this script, so they are nearly always here already; a slow connection gets the page without them. */
const fonts = Promise.all(["1em 'Vierlyk 95'", "700 1em 'Vierlyk 95'", "1em 'Vierlyk Pixel'", "1em 'Vierlyk Mono'"].map((font) => document.fonts.load(font)));
const patience = new Promise((resolve) => setTimeout(resolve, 300));

void Promise.race([fonts, patience]).catch(() => {}).then(() => {
  createRoot(document.getElementById("root")!).render(
    <ErrorBoundary fallback={<MotionFallback />}>
      <App />
    </ErrorBoundary>,
  );
});
