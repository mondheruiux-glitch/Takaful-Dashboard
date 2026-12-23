import Image from "next/image";

import { cn } from "@/lib/utils";

import { PrototypeLink } from "./intro-sections";
import { CompareTable, Notes, Section, Shot, TONES, ToneCard, Wrap } from "./primitives";

const PHONES = [
  ["m-handler", "Claims"],
  ["m-claim", "Claim file"],
  ["m-finance", "Finance"],
  ["m-management", "Management"],
] as const;

const GALLERY = [
  ["d-claim", "Claim file", "The facts on the left. The decision stays in view on the right."],
  ["d-contributions", "Contributions", "Direct Debits that failed, and what has been tried."],
  ["d-pool", "Takaful pool", "The shared fund, how each contribution is split, and what happens if it runs short."],
  ["d-risk", "Risk", "Open claims by type, then where cover is concentrated."],
] as const;

const TYPE_SCALE = [
  ["Page title", "30px", "text-3xl font-semibold tracking-tight"],
  ["Section title", "16px", "text-base font-semibold"],
  ["Body", "14px", "text-sm"],
  ["Label", "12px", "text-xs font-medium"],
] as const;

const SWATCHES = [
  ["Brand green", "#00C685", "Main action, selection", "bg-primary text-primary-foreground"],
  ["Deep green", "#071510", "Text on green", "bg-primary-foreground text-white"],
  ["Text green", "#007A51", "Links, focus ring", "bg-brand-text text-white"],
  ["Canvas", "#F8FAF9", "Page background", "border bg-background"],
  ["Fund", "#009E68", "First chart series", "bg-chart-1 text-primary-foreground"],
  ["Reserve", "#2563EB", "Second chart series", "bg-chart-2 text-white"],
  ["Wakala fee", "#D97706", "Third chart series", "bg-chart-3 text-primary-foreground"],
  ["Error", "#B91C1C", "Errors, destructive", "bg-destructive text-white"],
] as const;

const STATUSES = [
  ["Paid", "bg-emerald-500/10 text-emerald-800"],
  ["Submitted", "bg-blue-500/10 text-blue-800"],
  ["Awaiting co-sign", "bg-amber-500/10 text-amber-800"],
  ["Failed", "bg-rose-500/10 text-rose-800"],
  ["Closed", "bg-muted text-muted-foreground"],
] as const;

const RESULTS = [
  ["2.2 → 8.4:1", "text contrast on the main green button"],
  ["3 → 1", "overdue claims shown to the handler, now only his own"],
  ["94 of 95", "earlier actions kept, merged or moved. The other belongs to the member portal"],
  ["18 of 18", "screens with no sideways page scroll at 375, 768 and 1440 px"],
] as const;

const CHANGES = [
  ["Management opens on", "Tiles and trend charts", "Decisions to make"],
  ["Collection rate, July", "83% or 97.1%, by role", "97.1%, with its definition"],
  ["Approved claim", "Stayed with the handler", "Appears in Finance’s queue"],
  ["Payout over £10,000", "One person, both parts", "Two different people"],
  ["After a reload", "Payouts released on the overview were lost", "Saved, and updated in other open tabs"],
  ["Failed Direct Debit", "Could be bulk-marked as collected", "Needs its own confirmation"],
] as const;

const SHORTFALLS = [
  [
    "Accessibility is only checked by tools",
    "A scan found faults on 4 of 18 screens. They are fixed, and 19 screens now pass in light and dark. No screen reader user has tried it yet.",
  ],
  [
    "One figure is still unexplained",
    "Contributions are split 70/15/15, but the recorded operator fee is nearer 8%. The page says it is awaiting confirmation.",
  ],
  [
    "It is not secure",
    "Roles, PINs and permissions are checked in the browser only. All members, claims and balances are invented.",
  ],
] as const;

export function OutcomeSections() {
  return (
    <>
      <Section
        title="Approvals on the move"
        intro="Staff mostly work at a desk. On a phone, tables become stacked rows, and a claim’s decision stays within thumb reach."
      >
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-6">
          {PHONES.map(([file, label]) => (
            <li key={file}>
              <div className="overflow-hidden rounded-3xl border-4 border-primary-foreground bg-primary-foreground sm:border-8">
                <Image
                  src={`/case-study/${file}.webp`}
                  alt={`${label} on a phone in light mode`}
                  width={640}
                  height={1385}
                  sizes="(min-width: 1024px) 260px, 50vw"
                  className="h-auto w-full rounded-2xl"
                />
              </div>
              <p className="mt-3 text-center font-semibold">{label}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="More of the work" intro="The same parts, used across the rest of the dashboard.">
        <div className="grid gap-x-8 gap-y-10 lg:grid-cols-2">
          {GALLERY.map(([file, title, text]) => (
            <Shot
              key={file}
              src={`/case-study/${file}.webp`}
              alt={`${title} page in light mode`}
              width={1920}
              height={1200}
              caption={
                <>
                  <strong className="block text-base text-foreground">{title}</strong>
                  {text}
                </>
              }
            />
          ))}
        </div>
      </Section>

      <Section
        id="style"
        title="Style guide"
        intro="One typeface and one accent. Green is saved for the thing to press, so it never has to compete with a status."
      >
        <div className="grid gap-4 lg:grid-cols-[1fr_1.6fr]">
          <div className={cn("flex min-h-56 flex-col justify-between rounded-xl p-6", TONES.ink)}>
            <span aria-hidden="true" className="font-semibold text-7xl tracking-tight">
              Aa
            </span>
            <p>
              <strong className="block">Inter</strong>
              Every heading, label and figure. Numbers share one width, so columns line up.
            </p>
          </div>
          <dl className="divide-y rounded-xl border bg-card px-6">
            {TYPE_SCALE.map(([name, size, className]) => (
              <div key={name} className="flex min-h-16 items-center justify-between gap-4 py-3">
                <dt className={className}>{name}</dt>
                <dd className="text-muted-foreground text-sm tabular-nums">{size}</dd>
              </div>
            ))}
          </dl>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {SWATCHES.map(([name, hex, use, className]) => (
            <li key={name} className={cn("flex h-36 flex-col justify-end rounded-xl p-4 text-sm", className)}>
              <strong>{name}</strong>
              <span className="tabular-nums">{hex}</span>
              <span>{use}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border bg-card p-6">
          <p className="mr-2 w-full text-sm sm:w-auto">Status always has a word, never colour alone:</p>
          {STATUSES.map(([name, className]) => (
            <span key={name} className={cn("rounded-md px-2 py-0.5 font-medium text-xs", className)}>
              {name}
            </span>
          ))}
        </div>
      </Section>

      <Section
        id="results"
        title="Results"
        intro="Measured on the earlier build and this prototype on 23 December 2026. No staff have used it yet, so these are checks, not outcomes."
      >
        <dl className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {RESULTS.map(([value, label]) => (
            <div key={value} className="flex flex-col-reverse justify-end rounded-xl border bg-card p-5">
              <dt className="mt-2 text-sm">{label}</dt>
              <dd className="whitespace-nowrap font-semibold text-3xl tabular-nums tracking-tight">{value}</dd>
            </div>
          ))}
        </dl>
        <CompareTable
          caption="What changed between the earlier build and the new one"
          columns={["Where", "Earlier", "New"]}
          rows={CHANGES}
          highlightLast
        />
      </Section>

      <Section title="Where it falls short">
        <div className="grid gap-4 lg:grid-cols-3">
          {SHORTFALLS.map(([title, text]) => (
            <ToneCard key={title} title={title} tone="sand">
              <p>{text}</p>
            </ToneCard>
          ))}
        </div>
      </Section>

      <Section title="Next steps">
        <Notes
          items={[
            [
              "Test with staff",
              "Five people, three tasks: find the next claim, release a payout, and get a large one signed.",
            ],
            ["Show payout age", "Put days waiting on every Finance row, so approved claims cannot quietly go stale."],
            ["Move the rules to a server", "Real sign-in, permissions and an audit log, before any money moves."],
          ]}
        />
      </Section>

      <Section title="Key takeaways">
        <div className="grid gap-4 lg:grid-cols-3">
          <ToneCard title="A dashboard is a to-do list" tone="green">
            <p>Staff did not need better charts. They needed to know what was waiting for them.</p>
          </ToneCard>
          <ToneCard title="Design the space between screens" tone="mint">
            <p>Each screen looked finished alone. The faults were in what happened after someone pressed the button.</p>
          </ToneCard>
          <ToneCard title="A control has to be able to say no" tone="sand">
            <p>The old sign-off always succeeded. The new one became useful when it could refuse.</p>
          </ToneCard>
        </div>
      </Section>
    </>
  );
}

export function CaseStudyFooter() {
  return (
    <footer>
      <div className="mt-6 bg-primary py-16 text-center sm:py-24">
        <Wrap>
          <h2 className="font-semibold text-4xl tracking-tight sm:text-5xl">Thank you for reading</h2>
          <p className="mt-4 mb-7">
            Try it as Finance, then switch to Management and co-sign the £13,900 payout. No money is sent.
          </p>
          <PrototypeLink />
        </Wrap>
      </div>
      <Wrap className="py-8 text-muted-foreground text-sm">
        <p className="max-w-4xl">
          Takaful UK is a design project, not an authorised insurer, and does not sell cover. All people and figures in
          the screens are invented. New screens were captured in light mode on 23 December 2026. Earlier screens come
          from the{" "}
          <a
            href="https://takaful-web-and-get-quote.wasmer.app/case-study/"
            className="text-brand-text underline underline-offset-4"
          >
            member portal case study
          </a>
          . Research figures were gathered through web search on the same day. Open each source to confirm it before
          relying on it. The interface is built on the open-source Studio Admin template.
        </p>
      </Wrap>
    </footer>
  );
}
