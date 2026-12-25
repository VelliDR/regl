import { STRINGS } from "../strings.tr";
import {
  IconBarChart,
  IconCalendar,
  IconSettings,
  IconToday,
  IconTrend,
} from "./Icons";

export type ScreenTab =
  | "today"
  | "calendar"
  | "chart"
  | "insights"
  | "settings";

interface BottomNavProps {
  readonly currentTab: ScreenTab;
  readonly onSelectTab: (tab: ScreenTab) => void;
  readonly isSymptothermal: boolean;
}

export function BottomNav({
  currentTab,
  onSelectTab,
  isSymptothermal,
}: BottomNavProps) {
  const tabs: { id: ScreenTab; label: string }[] = [
    { id: "today", label: STRINGS.nav.today },
    { id: "calendar", label: STRINGS.nav.calendar },
    ...(isSymptothermal
      ? [{ id: "chart" as ScreenTab, label: STRINGS.nav.chart }]
      : []),
    { id: "insights", label: STRINGS.nav.insights },
    { id: "settings", label: STRINGS.nav.settings },
  ];

  const renderIcon = (id: ScreenTab, isActive: boolean) => {
    const strokeWidth = isActive ? 2.1 : 1.75;
    switch (id) {
      case "today":
        return <IconToday size={20} strokeWidth={strokeWidth} />;
      case "calendar":
        return <IconCalendar size={20} strokeWidth={strokeWidth} />;
      case "chart":
        return <IconTrend size={20} strokeWidth={strokeWidth} />;
      case "insights":
        return <IconBarChart size={20} strokeWidth={strokeWidth} />;
      case "settings":
        return <IconSettings size={20} strokeWidth={strokeWidth} />;
    }
  };

  return (
    <nav className="bottom-nav" aria-label="Ana gezinme">
      <div className="bottom-nav-inner">
        {tabs.map((tab) => {
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={isActive ? "page" : undefined}
              className={`bottom-nav-btn ${isActive ? "active" : ""}`}
              onClick={() => onSelectTab(tab.id)}
            >
              <span className="bottom-nav-pill">
                {renderIcon(tab.id, isActive)}
              </span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
