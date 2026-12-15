import type { WNavItem } from "wispui";
import { CalendarIcon, DeskIcon, FocusIcon, ReviewIcon, SettingsIcon, SpacesIcon, WeekIcon } from "./icons";

export const navItems: WNavItem[] = [
  { label: "Today", href: "/", icon: <CalendarIcon />, exact: true },
  { label: "Focus", href: "/focus", icon: <FocusIcon /> },
  { label: "Desk", href: "/desk", icon: <DeskIcon /> },
  { label: "Week", href: "/week", icon: <WeekIcon /> },
  { label: "Tasks", href: "/tasks", icon: "check" },
  { label: "Spaces", href: "/spaces", icon: <SpacesIcon /> },
  { label: "Search", href: "/search", icon: "search" },
  { label: "Review", href: "/review", icon: <ReviewIcon /> },
  { label: "Settings", href: "/settings", icon: <SettingsIcon /> },
];
