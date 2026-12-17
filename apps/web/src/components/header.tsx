import { MainNav } from "@/components/main-nav";
import { ModeToggle } from "@/components/mode-toggle";

import { Feedback } from "./feedback";
import { HelpPopup } from "./help-popup";
import { StatusBar } from "./status-bar";

export function SiteHeader() {
  return (
    <header className="print:hidden w-full border-b border-border/40 bg-background/95 backdrop-blur-sm supports-backdrop-filter:bg-background/60">
      <div className="px-4 sm:px-8 py-3 border-b border-border/40">
        <div className="flex items-center justify-between gap-2 max-w-7xl mx-auto">
          <MainNav />
          <nav className="flex shrink-0 items-center gap-1 sm:gap-2">
            <ModeToggle />
            <Feedback />
            <HelpPopup />
          </nav>
        </div>
      </div>
      <StatusBar />
    </header>
  );
}
