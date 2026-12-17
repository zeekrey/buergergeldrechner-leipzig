"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

import { siteConfig } from "@/config/site";

import { Badge } from "./ui/badge";

const subscribe = () => () => {};
const getIsPreview = () => window.location.hostname === "localhost";
const getServerIsPreview = () => false;

export function MainNav() {
  const isPreview = useSyncExternalStore(
    subscribe,
    getIsPreview,
    getServerIsPreview,
  );

  return (
    <div className="flex min-w-0 items-center">
      <Link
        href="/"
        className="flex min-w-0 items-center gap-1.5 sm:mr-6 sm:gap-2"
      >
        <span className="truncate text-sm font-bold sm:text-base">
          {siteConfig.name}
        </span>
        {isPreview && <Badge className="shrink-0">Preview</Badge>}
      </Link>
      <nav className="flex items-center gap-4 text-sm lg:gap-6">
        {/* <Link
          href="/docs/components"
          className={cn(
            "transition-colors hover:text-foreground/80",
            pathname?.startsWith("/docs/components")
              ? "text-foreground"
              : "text-foreground/60"
          )}
        >
          Components
        </Link> */}
      </nav>
    </div>
  );
}
