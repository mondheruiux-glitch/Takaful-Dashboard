import type { Metadata } from "next";

import { DecisionSections } from "./_components/decision-sections";
import { CaseStudyHeader, IntroSections } from "./_components/intro-sections";
import { CaseStudyFooter, OutcomeSections } from "./_components/outcome-sections";
import { ResearchSections } from "./_components/research-sections";
import { StructureSections } from "./_components/structure-sections";

export const metadata: Metadata = {
  title: "Case study: Takaful UK staff dashboard",
  description:
    "How four staff dashboards for a UK takaful home cover service were redesigned around the work waiting, not the metrics.",
};

/** Public case study. Always light, whatever theme the visitor uses in the dashboard. */
export default function CaseStudyPage() {
  return (
    <div className="theme-light scheme-light bg-background text-base text-foreground leading-relaxed">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-10 focus:rounded-md focus:bg-card focus:px-4 focus:py-2"
      >
        Skip to the case study
      </a>
      <CaseStudyHeader />
      <main id="main">
        <IntroSections />
        <ResearchSections />
        <StructureSections />
        <DecisionSections />
        <OutcomeSections />
      </main>
      <CaseStudyFooter />
    </div>
  );
}
