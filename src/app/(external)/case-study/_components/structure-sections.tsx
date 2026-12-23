import { cn } from "@/lib/utils";

import { CompareTable, Section, Shot, TONES, type Tone } from "./primitives";

const JOURNEY = [
  ["Who acts", "Omar, Claims", "Amira, Finance", "Ahmed, Management", "Amira and Omar"],
  [
    "They do",
    "Set the assessed cost and approve",
    "Ask for a second signature",
    "Check the sum and co-sign",
    "See the claim marked Paid",
  ],
  ["Earlier", "The approval stayed on Omar’s screen", "Signed twice, alone", "Not asked", "Lost after a reload"],
  [
    "New",
    "Lands in Finance’s queue",
    "Row changes to “Awaiting co-sign”",
    "First item in the inbox",
    "Saved, with a payment reference",
  ],
] as const;

const NAV: readonly (readonly [string, readonly string[]])[] = [
  ["Work", ["Overview", "My queue", "Claims", "Claim payments", "Support", "Notifications"]],
  ["Fund", ["Takaful pool", "Contributions", "Transactions", "Risk"]],
  ["Records", ["Participants", "Certificates", "Documents"]],
  ["Admin", ["Staff and roles", "Settings"]],
];

const FLOW: readonly { readonly title: string; readonly note: string; readonly tone: Tone }[] = [
  { title: "Handler approves", note: "Gross minus excess", tone: "green" },
  { title: "Finance checks", note: "Account not frozen, claim not already paid", tone: "green" },
  { title: "Over £10,000?", note: "If not, one confirmation releases it", tone: "sand" },
  { title: "Finance requests", note: "A co-signature", tone: "green" },
  { title: "Someone else signs", note: "Management or a Super Admin, with a PIN", tone: "sand" },
  { title: "Claim is paid", note: "Reference saved for all roles", tone: "ink" },
];

const LAYERS = [
  ["Who and when", "Role, person and period, with one main action."],
  ["The queue", "Items this person must act on, ranked, each with its button."],
  ["Four figures", "Each with a definition and a period."],
  ["Context", "Charts and side panels, for when there is time to look."],
] as const;

export function StructureSections() {
  return (
    <>
      <Section
        title="One claim, three people"
        intro="A payout over £10,000, from approval to payment. The steps are real. The gaps between them were the problem."
      >
        <CompareTable
          caption="Journey of a payout over £10,000"
          columns={["Stage", "1. Approve", "2. Request", "3. Co-sign", "4. Paid"]}
          rows={JOURNEY}
        />
      </Section>

      <Section
        id="structure"
        title="Information architecture"
        intro="Fifteen pages in four groups, named after the kind of job. Each role sees only the pages it can open."
        tinted
      >
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {NAV.map(([group, pages]) => (
            <li key={group}>
              <h3 className="rounded-md bg-primary-foreground px-4 py-3 font-semibold text-white">{group}</h3>
              <ul className="mt-2 grid gap-2">
                {pages.map((page) => (
                  <li key={page} className="rounded-md bg-card px-4 py-2.5 text-sm">
                    {page}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Payout flow" intro="Every payout button in the product runs through this one path.">
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FLOW.map((step, i) => (
            <li key={step.title} className={cn("flex gap-4 rounded-xl p-5", TONES[step.tone])}>
              <span className="font-semibold text-lg tabular-nums">{i + 1}</span>
              <div>
                <h3 className="font-semibold text-lg">{step.title}</h3>
                <p className="text-sm">{step.note}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section
        title="One layout for four roles"
        intro="The content changes with the role. The order never does, so moving between dashboards takes no relearning."
      >
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.6fr]">
          <ol className="divide-y border-y">
            {LAYERS.map(([title, text], i) => (
              <li key={title} className="flex gap-4 py-4">
                <span className="font-semibold text-brand-text text-lg tabular-nums">{i + 1}</span>
                <div>
                  <h3 className="font-semibold text-lg">{title}</h3>
                  <p className="text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <Shot
            src="/case-study/d-admin.webp"
            alt="Super Admin overview: decisions and exceptions first, then four figures, then team and controls"
            width={1920}
            height={1200}
            sizes="(min-width: 1024px) 660px, 100vw"
            caption="Super Admin, in the same order: decisions and exceptions, figures, then the team."
          />
        </div>
      </Section>
    </>
  );
}
