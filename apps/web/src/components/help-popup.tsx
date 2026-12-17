"use client";

import { InfoIcon } from "lucide-react";
import Image from "next/image";
import * as React from "react";

import { Button } from "@/components/ui/button";

import LogoImage from "../assets/logo.webp";
import SmartCityImage from "../assets/smart-city-challenge.webp";
import StadtImage from "../assets/stadt-leipzig.webp";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";

export function HelpPopup() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" className="h-10 w-10 px-0 sm:h-9 sm:w-9">
          <InfoIcon className="h-[1.2rem] w-[1.2rem]" />
          <span className="sr-only">Hilfe anzeigen</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="flex w-[min(calc(100vw-2rem),400px)] max-w-none flex-col overflow-y-auto p-6 sm:w-[540px] sm:max-w-none">
        <SheetHeader className="p-0">
          <SheetTitle className="sr-only">
            Über den Grundsicherungsrechner
          </SheetTitle>
          <div className="text-center">
            <h2 className="mt-6 text-sm text-muted-foreground">
              Ein offizielles Angebot des
            </h2>
            <Image
              src={LogoImage}
              alt="Jobcenter Leipzig Logo"
              width={120}
              className="mx-auto py-4"
            />
          </div>
        </SheetHeader>
        <div className="grow" />
        <div className="pt-6">
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Image
              src={StadtImage}
              alt="Stadt Leipzig Logo"
              width={100}
              className="h-auto max-h-16 w-auto max-w-full object-contain"
            />
            <Image
              src={SmartCityImage}
              alt="Smart City Challenge Leipzig Logo"
              width={200}
              className="h-auto max-h-16 w-auto max-w-[180px] object-contain"
            />
          </div>
          <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
            Der Grundsicherungsrechner wurde im Rahmen des Innovationswettbewerbs{" "}
            <strong>„Smart City Challenge Leipzig“</strong> durch das Referat
            Digitale Stadt Leipzig gefördert.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
