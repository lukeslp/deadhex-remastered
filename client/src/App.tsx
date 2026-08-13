import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ErrorBoundary from "./components/ErrorBoundary";
import VisualCueOverlay from "./components/VisualCueOverlay";
import { ThemeProvider } from "./contexts/ThemeContext";
import Game from "./pages/DeadHexGame";

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <VisualCueOverlay />
          <Game />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
