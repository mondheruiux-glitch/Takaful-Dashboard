import { cn } from "@/lib/utils";

import { CompareTable, Section, TONES, type Tone, ToneCard } from "./primitives";

const STATS = [
  {
    value: "32%",
    text: "of storm damage claims made in 2024 to the insurers the FCA sampled ended in a payment. Decisions need a clear record and reason.",
    source: "FCA, 2025",
    href: "https://www.fca.org.uk/news/press-releases/premium-hikes-driven-claims-costs-insurers-told-improve-claims-handling",
    tone: "green",
  },
  {
    value: "54%",
    text: "of buildings insurance complaints about claim delays were upheld by the ombudsman, in five years of data. So each handler row shows how long a claim has been open.",
    source: "Which?, from ombudsman data",
    href: "https://www.which.co.uk/news/article/the-most-common-home-insurance-complaints-aHlJA7e8Iyj1",
    tone: "white",
  },
  {
    value: "£6.1bn",
    text: "was paid in UK property claims in 2025, a record. Releasing money is routine work, so it has to be both quick and safe.",
    source: "ABI, 2026",
    href: "https://www.abi.org.uk/news/news-articles/2026/2/adverse-weatherpushesproperty-insurance-payouts-to-6.1-billionin-2025/",
    tone: "sand",
  },
] as const;

const REFERENCES = [
  [
    "Mercury, dashboard",
    "A quiet sidebar, with the main action above the figures",
    "Sidebar grouped by job: Work, Fund, Records, Admin",
  ],
  [
    "Mercury, transactions",
    "Filters, then a summary, then the table",
    "Amounts align right. Status sits beside the name",
  ],
  ["Linear", "One typeface and one accent colour, used sparingly", "Inter only. Green means “act” or “selected”"],
] as const;

const PEOPLE: readonly {
  readonly initials: string;
  readonly name: string;
  readonly role: string;
  readonly tone: Tone;
  readonly question: string;
  readonly worry: string;
  readonly answer: string;
}[] = [
  {
    initials: "OH",
    name: "Omar",
    role: "Claims Handler",
    tone: "green",
    question: "What do I review next?",
    worry: "Being marked late for claims that have already left his desk.",
    answer: "A ranked list, and a clock that runs only while the claim is his.",
  },
  {
    initials: "AS",
    name: "Amira",
    role: "Finance",
    tone: "mint",
    question: "What money needs action?",
    worry: "Paying the wrong amount, or paying twice.",
    answer: "Gross, excess and net on every row. A paid claim cannot be paid again.",
  },
  {
    initials: "AK",
    name: "Ahmed",
    role: "Management",
    tone: "sand",
    question: "What needs my decision?",
    worry: "Signing something without knowing who asked, or why.",
    answer: "One inbox for co-signs and referrals, each showing who sent it.",
  },
  {
    initials: "ZM",
    name: "Zayd",
    role: "Super Admin",
    tone: "white",
    question: "Is the operation under control?",
    worry: "Finding a problem only after it has grown.",
    answer: "Exceptions from every team beside his own decisions.",
  },
];

const EMPATHY: readonly (readonly [string, Tone, readonly string[]])[] = [
  ["Asks", "mint", ["Is this the amount after the excess?", "Who else has to sign this?"]],
  ["Thinks", "green", ["If I press this, does the money go now?", "Why does my rate differ from Management’s?"]],
  ["Does", "sand", ["Checks the sum by hand before releasing.", "Leaves the largest payout until last."]],
  ["Feels", "mint", ["Confident with small, familiar amounts.", "Exposed when one click moves thousands."]],
];

export function ResearchSections() {
  return (
    <>
      <Section
        id="research"
        title="Desk research"
        intro="Published figures helped me check the direction. They are other people’s research, so each one links to its source."
        tinted
      >
        <div className="grid gap-4 md:grid-cols-3">
          {STATS.map((stat) => (
            <ToneCard key={stat.value} tone={stat.tone} className="flex flex-col">
              <p className="font-semibold text-4xl tabular-nums tracking-tight">{stat.value}</p>
              <p className="mt-3 mb-4 text-pretty">{stat.text}</p>
              <a href={stat.href} className="mt-auto font-medium text-sm underline underline-offset-4">
                {stat.source}
              </a>
            </ToneCard>
          ))}
        </div>
      </Section>

      <Section
        title="What I borrowed"
        intro="Staff here handle money all day, so I studied tools built for that. I took structure from them, not their look."
      >
        <CompareTable
          caption="Design references and how they were used"
          columns={["Reference", "What it does well", "How it is used here"]}
          rows={REFERENCES}
        />
      </Section>

      <Section
        id="users"
        title="Four people, four questions"
        intro="These working personas match the roles in the prototype. They are assumptions, not interviewed people, and testing will correct them."
      >
        <ul className="grid gap-4 lg:grid-cols-2">
          {PEOPLE.map((person) => (
            <li key={person.name} className="grid overflow-hidden rounded-xl border bg-card sm:grid-cols-[10rem_1fr]">
              <div
                className={cn("flex items-center gap-4 p-5 sm:flex-col sm:items-start", TONES[person.tone], "border-0")}
              >
                <span
                  aria-hidden="true"
                  className={cn("grid size-12 place-items-center rounded-full font-semibold text-sm", TONES.ink)}
                >
                  {person.initials}
                </span>
                <div>
                  <h3 className="font-semibold text-lg leading-snug">{person.name}</h3>
                  <p className="text-sm">{person.role}</p>
                </div>
              </div>
              <div className="p-5">
                <p className="font-semibold text-lg leading-snug">“{person.question}”</p>
                <dl className="mt-4 grid gap-3 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Worry</dt>
                    <dd>{person.worry}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">What the design does</dt>
                    <dd>{person.answer}</dd>
                  </div>
                </dl>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="Empathy map"
        intro="Amira, about to release a payout in the earlier dashboard. These are my hypotheses from using it as Finance."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {EMPATHY.map(([title, tone, points]) => (
            <ToneCard key={title} title={title} tone={tone}>
              <ul className="list-disc space-y-1 pl-5">
                {points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </ToneCard>
          ))}
        </div>
      </Section>
    </>
  );
}
