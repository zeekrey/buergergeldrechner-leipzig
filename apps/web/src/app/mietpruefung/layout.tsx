"use client";

import { ReactNode } from "react";

import { StateProvider } from "@/components/context";
import { Feedback } from "@/components/feedback";
import { HelpPopup } from "@/components/help-popup";
import { MainNav } from "@/components/main-nav";
import { ModeToggle } from "@/components/mode-toggle";
import { Toaster } from "@/components/ui/sonner";
import { initialStepsState } from "@/lib/machine";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <StateProvider initialState={initialStepsState.context}>
      <Toaster position="bottom-right" />
      <div className="flex flex-col min-h-dvh">
        <header className="w-full border-b border-border/40 bg-background/95 backdrop-blur-sm supports-backdrop-filter:bg-background/60">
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
        </header>
        <main className="grow flex flex-col justify-center items-center sm:py-6">
          {children}
        </main>
      </div>
    </StateProvider>
  );
}
