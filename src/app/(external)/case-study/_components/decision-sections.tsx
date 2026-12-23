import Image from "next/image";

import { Notes, Section, Shot, StepNumber, Wrap } from "./primitives";
import { SignOffDemo } from "./sign-off-demo";

const HANDOFF = [
  {
    src: "/case-study/step-approve.webp",
    width: 760,
    height: 940,
    alt: "Approve claim sheet: £4,200 gross minus £300 excess leaves £3,900 net",
    title: "Omar approves",
    text: "The excess is taken off for him. The button repeats the net amount.",
  },
  {
    src: "/case-study/step-release.webp",
    width: 756,
    height: 748,
    alt: "Confirmation asking Finance to release £3,900 to Fatima Al-Rashid, with the breakdown",
    title: "Amira releases",
    text: "The same sum arrives in her queue. She confirms the name and amount.",
  },
  {
    src: "/case-study/step-paid.webp",
    width: 742,
    height: 640,
    alt: "Decision panel on the claim file showing Paid £3,900 with a payment reference",
    title: "Everyone sees it",
    text: "The claim file shows Paid, with its reference and no one left to act.",
  },
] as const;

const BEFORE_AFTER = "grid items-start gap-8 lg:grid-cols-2";

export function DecisionSections() {
  return (
    <>
      <Section id="decisions" step={1} title="Put the decision before the chart">
        <Notes
          className="mb-10"
          items={[
            [
              "Before",
              "Management opened on four tiles and two trend lines. The work was a row of small badges in the corner.",
            ],
            [
              "After",
              "“Decisions waiting on you” comes first: payouts to co-sign, then referrals, each with who sent it.",
            ],
            [
              "Trade-off",
              "Growth and pool trends now sit lower. On a quiet day, the inbox is empty and the page feels thinner.",
            ],
          ]}
        />
        <div className={BEFORE_AFTER}>
          <Shot
            src="/case-study/old-management.webp"
            alt="Earlier Management overview led by tiles and charts"
            width={1140}
            height={780}
            label="Earlier"
            caption="Figures to read."
          />
          <Shot
            src="/case-study/new-management.webp"
            alt="New Management overview led by one co-sign and three referrals"
            width={1800}
            height={1231}
            label="New"
            caption="Four decisions to make, then the figures."
          />
        </div>
      </Section>

      <Section step={2} title="Count only what this person can fix">
        <Notes
          className="mb-10"
          items={[
            ["Before", "Omar saw “3 overdue claims”. Two of them were already approved and waiting for Finance."],
            ["After", "The 10-day clock runs only while a claim is with him. The alert now says one, and links to it."],
            [
              "Trade-off",
              "Slow payouts no longer show in Omar’s alert. Finance’s queue does not yet show their age, so that gap is open.",
            ],
          ]}
        />
        <div className={BEFORE_AFTER}>
          <Shot
            src="/case-study/old-handler.webp"
            alt="Earlier Claims Handler dashboard with 3 overdue claims and a table whose buttons are cut off"
            width={1140}
            height={780}
            label="Earlier"
            caption="Three overdue. The review buttons are cut off by the table edge."
          />
          <Shot
            src="/case-study/new-handler.webp"
            alt="New Claims overview with one claim over SLA and a list ranked by priority"
            width={1800}
            height={1231}
            label="New"
            caption="One overdue, one to review, and who acts next on the row."
          />
        </div>
      </Section>

      <Section step={3} title="Give every number one meaning">
        <Notes
          className="mb-10"
          items={[
            [
              "Before",
              "Finance’s 83% counted 5 of 6 sample payments. Management’s 97.1% compared pounds collected with pounds due. Neither said so.",
            ],
            [
              "After",
              "Both roles read 97.1%, from one shared calculation, with “£59,600 of £61,400 · Jul 2026” underneath.",
            ],
            [
              "Trade-off",
              "Definitions add a line of small text to every figure. I kept them, because a number nobody trusts saves no space.",
            ],
          ]}
        />
        <div className={BEFORE_AFTER}>
          <Shot
            src="/case-study/old-finance.webp"
            alt="Earlier Finance overview showing 83% collection and a £3,750 payout queue"
            width={1140}
            height={780}
            label="Earlier"
            caption="83% collected, and a £3,750 queue of three claims."
          />
          <Shot
            src="/case-study/new-finance.webp"
            alt="New Finance overview showing 97.1% collection and a £17,650 payout queue"
            width={1800}
            height={1231}
            label="New"
            caption="97.1% with its sum shown. The £13,900 co-sign is now in the queue total."
          />
        </div>
      </Section>

      <section className="bg-primary-foreground py-14 text-white sm:py-20">
        <Wrap className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <StepNumber value={4} />
            <h2 className="mt-5 mb-5 text-balance font-semibold text-3xl leading-tight tracking-tight sm:text-4xl">
              Make two signatures mean two people
            </h2>
            <p className="text-pretty">
              The earlier dashboard asked for “dual” sign-off over £10,000. Finance could enter both parts. It looked
              like a control, and stopped nothing.
            </p>
            <p className="mt-4 text-pretty">
              Now Finance can only ask. <strong>A different person has to sign</strong>, and if the answer is no, the
              screen says why.
            </p>
            <dl className="mt-8 grid gap-6 sm:grid-cols-2">
              <div className="border-white/20 border-t pt-4">
                <dt className="font-semibold">Trade-off</dt>
                <dd className="mt-1 text-white/80">
                  Large payouts take longer. If no second signer is around, the claim waits.
                </dd>
              </div>
              <div className="border-white/20 border-t pt-4">
                <dt className="font-semibold">Limit</dt>
                <dd className="mt-1 text-white/80">
                  This prototype runs in the browser. Real payouts need the same checks on a server.
                </dd>
              </div>
            </dl>
          </div>
          <SignOffDemo />
        </Wrap>
      </section>

      <Section
        title="The handoff, step by step"
        intro="One storm claim, £4,200 before the excess. I ran it through all three screens for these captures."
        tinted
      >
        <ol className="grid items-start gap-6 md:grid-cols-3">
          {HANDOFF.map((step) => (
            <li key={step.title}>
              <div className="flex aspect-4/5 items-center overflow-hidden rounded-xl bg-card p-3">
                <Image
                  src={step.src}
                  alt={step.alt}
                  width={step.width}
                  height={step.height}
                  sizes="(min-width: 768px) 340px, 100vw"
                  className="h-auto w-full"
                />
              </div>
              <h3 className="mt-4 font-semibold text-lg">{step.title}</h3>
              <p className="text-foreground/80">{step.text}</p>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
