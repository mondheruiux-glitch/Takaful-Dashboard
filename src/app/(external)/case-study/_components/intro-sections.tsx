import Image from "next/image";
import Link from "next/link";

import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

import { Section, Shot, TONES, type Tone, ToneCard, Wrap } from "./primitives";

const FACTS = [
  ["My role", "Product designer: research, UI/UX and front-end build"],
  ["Team", "Solo"],
  ["Year", "2026"],
  ["Status", "Working prototype. Sign-in, bank transfers and data are simulated"],
  ["How it was made", "Next.js and shadcn/ui, with AI assistance (Claude Code)"],
] as const;

const CONTENTS = [
  ["Problem", "problem"],
  ["Research", "research"],
  ["Users", "users"],
  ["Structure", "structure"],
  ["Key decisions", "decisions"],
  ["Style guide", "style"],
  ["Results", "results"],
] as const;

const PROBLEMS: readonly (readonly [string, string, Tone])[] = [
  ["Charts came before decisions", "Management opened on growth lines. Payouts to co-sign were further down.", "sand"],
  ["The numbers disagreed", "In July, Finance saw a collection rate of 83%. Management saw 97.1%.", "sand"],
  [
    "Work got lost between roles",
    "An approved claim never reached Finance. A referral never reached Management.",
    "mint",
  ],
  ["Two signatures, one person", "Finance could complete the “dual” sign-off over £10,000 alone.", "mint"],
];

const GOALS = [
  ["Open on the work.", "Each role lands on what is waiting for them, ranked."],
  ["Finish it in place.", "The button sits on the row, and says what it will do."],
  ["Pass it on.", "The next role sees the result, after a reload and in another tab."],
  ["Say what a number means.", "Every headline figure carries its definition and period."],
  ["Make two people mean two.", "Whoever asks for a large payout cannot also approve it."],
] as const;

const PROCESS: readonly (readonly [string, string, Tone])[] = [
  ["Audit", "List every action in the old dashboards, and who can take it.", "sand"],
  ["Brief", "Write one main question and one main action for each role.", "mint"],
  ["Lock", "Fix colour, type, spacing and chart rules before any screen.", "green"],
  ["Build", "Work in code, so queues, handoffs and refusals could be tried.", "mint"],
  ["Verify", "Test the money rules, contrast, keyboard use and small screens.", "ink"],
];

export function PrototypeLink({ className }: { readonly className?: string }) {
  return (
    <Link
      href="/dashboard"
      className={cn(
        "inline-flex h-12 items-center gap-2 rounded-md bg-primary-foreground px-6 font-semibold text-white outline-offset-4 hover:bg-primary-foreground/90 focus-visible:outline-2 focus-visible:outline-foreground",
        className,
      )}
    >
      Open the prototype
      <ArrowRight aria-hidden="true" className="size-4" />
    </Link>
  );
}

export function CaseStudyHeader() {
  return (
    <header>
      <Wrap className="flex items-center justify-between py-5">
        <Image src="/brand/logo-dark.png" alt="Takaful" width={122} height={32} className="h-7 w-auto" preload />
        <Link href="/dashboard" className="font-medium text-brand-text text-sm underline underline-offset-4">
          Open the prototype
        </Link>
      </Wrap>
      <div className="bg-primary py-12 sm:py-16">
        <Wrap className="grid items-center gap-10 lg:grid-cols-[1fr_1.35fr] lg:gap-14">
          <div>
            <h1 className="text-balance font-semibold text-4xl leading-[1.08] tracking-tight sm:text-5xl">
              A staff dashboard that opens on the work, not the metrics
            </h1>
            <p className="mt-5 mb-7 max-w-xl text-pretty text-lg">
              Four roles run a UK home cover service built on takaful, where members pay into one shared pool. I
              redesigned their dashboards so a claim moves from review to payment without getting lost.
            </p>
            <PrototypeLink />
          </div>
          <div className="overflow-hidden rounded-xl border-8 border-primary-foreground bg-primary-foreground">
            <Image
              src="/case-study/d-finance.webp"
              alt="The Finance dashboard in light mode: four payouts to release, one failed Direct Debit, then four figures"
              width={1920}
              height={1200}
              sizes="(min-width: 1024px) 640px, 100vw"
              className="h-auto w-full rounded-sm"
              preload
            />
          </div>
        </Wrap>
      </div>
      <Wrap>
        <dl className="grid grid-cols-2 gap-6 border-b py-8 text-sm lg:grid-cols-5">
          {FACTS.map(([label, value]) => (
            <div key={label} className="last:col-span-2 lg:last:col-span-1">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="mt-1 font-semibold leading-snug">{value}</dd>
            </div>
          ))}
        </dl>
        <nav aria-label="Case study contents" className="flex flex-wrap gap-2.5 pt-6">
          {CONTENTS.map(([label, id]) => (
            <a
              key={id}
              href={`#${id}`}
              className="inline-flex h-10 items-center rounded-md border border-input bg-card px-4 font-medium text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              {label}
            </a>
          ))}
        </nav>
      </Wrap>
    </header>
  );
}

export function IntroSections() {
  return (
    <>
      <Section title="Project overview">
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <p className="text-pretty">
            When a member’s roof leaks, a claims handler assesses it, Finance pays it, and Management signs anything
            large. Each of them works in a different dashboard, on the same claim.
          </p>
          <p className="text-pretty">
            <strong>The brief:</strong> make each dashboard useful the moment it opens, and make the handoffs between
            roles real. Keep every action staff already had. The public website and member portal are a separate
            project.
          </p>
        </div>
      </Section>

      <Section
        id="problem"
        title="The problem"
        intro="My first dashboards looked complete. Using them as each role showed they were reports, not workplaces."
      >
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.25fr]">
          <div className="grid gap-3">
            {PROBLEMS.map(([title, text, tone]) => (
              <ToneCard key={title} title={title} tone={tone}>
                <p>{text}</p>
              </ToneCard>
            ))}
          </div>
          <Shot
            src="/case-study/old-management.webp"
            alt="Earlier Management overview with four metric tiles and two trend charts"
            width={1140}
            height={780}
            label="Earlier"
            caption="Management’s first view. Nothing here can be decided."
          />
        </div>
        <p className="mt-12 max-w-3xl text-balance font-semibold text-2xl leading-snug tracking-tight sm:text-3xl">
          So the job changed from “show each role its numbers” to “show each role its next decision”.
        </p>
      </Section>

      <Section title="Goals">
        <ol className="grid gap-3">
          {GOALS.map(([title, text], i) => (
            <li key={title} className="flex items-center gap-4 rounded-xl border bg-card px-5 py-4">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary font-semibold text-primary-foreground text-sm tabular-nums">
                {i + 1}
              </span>
              <span>
                <strong>{title}</strong> {text}
              </span>
            </li>
          ))}
        </ol>
      </Section>

      <Section
        title="Design process"
        intro="I designed in working code. A handoff between two people cannot be judged from a picture of one screen."
      >
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PROCESS.map(([title, text, tone]) => (
            <li key={title} className={cn("rounded-xl p-5", TONES[tone])}>
              <h3 className="mb-1.5 font-semibold text-lg">{title}</h3>
              <p className="text-sm">{text}</p>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
