import { useEffect, useState } from "react";
import { DeskPage } from "./pages/DeskPage";
import { FocusPage } from "./pages/FocusPage";
import { ReviewPage } from "./pages/ReviewPage";
import { SearchPage } from "./pages/SearchPage";
import { SettingsPage } from "./pages/SettingsPage";
import { SpacesPage } from "./pages/SpacesPage";
import { TasksPage } from "./pages/TasksPage";
import { TodayPage } from "./pages/TodayPage";
import { WeekPage } from "./pages/WeekPage";
import { AppShell } from "./shell/AppShell";
import { Tour } from "./FirstTour";

const pages = {
  "/": { title: "Today", description: "What is on the clock, and what is still loose.", page: TodayPage },
  "/focus": { title: "Focus", description: "The block you are in now.", page: FocusPage },
  "/desk": { title: "Desk", description: "Notes and pictures for this day.", page: DeskPage },
  "/week": { title: "Week", description: "Each day's clock, and what is still loose.", page: WeekPage },
  "/tasks": { title: "Tasks", description: "What is still loose.", page: TasksPage },
  "/spaces": { title: "Spaces", description: "The open week, grouped by space.", page: SpacesPage },
  "/search": { title: "Search", description: "Find work by title or space on this device.", page: SearchPage },
  "/review": { title: "Review", description: "How the day went.", page: ReviewPage },
  "/settings": { title: "Settings", description: "This device, backups, and about the app.", page: SettingsPage },
} as const;

function App() {
  const path = usePath();
  const current = pages[path as keyof typeof pages] ?? pages["/"];
  const Page = current.page;

  return (
    <AppShell title={current.title} description={current.description}>
      <Page />
      <Tour />
    </AppShell>
  );
}

function usePath() {
  const [path, setPath] = useState(() => window.location.pathname);

  useEffect(() => {
    const sync = () => setPath(window.location.pathname);
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  return path;
}

export default App;
