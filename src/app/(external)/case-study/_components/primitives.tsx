import type { ReactNode } from "react";

import Image from "next/image";

import { cn } from "@/lib/utils";

export const TONES = {
  green: "bg-primary text-foreground",
  mint: "bg-emerald-100 text-foreground",
  sand: "bg-amber-200 text-foreground",
  white: "border bg-card text-foreground",
  ink: "bg-primary-foreground text-white",
} as const;

export type Tone = keyof typeof TONES;

export function Wrap({ children, className }: { readonly children: ReactNode; readonly className?: string }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-5 sm:px-6", className)}>{children}</div>;
}

interface SectionProps {
  readonly id?: string;
  readonly title: string;
  readonly intro?: string;
  /** Decision number, shown before the title. */
  readonly step?: number;
  /** Tinted sections run edge to edge. */
  readonly tinted?: boolean;
  readonly children: ReactNode;
}

export function Section({ id, title, intro, step, tinted, children }: SectionProps) {
  return (
    <section id={id} className={cn("scroll-mt-4 py-14 sm:py-20", tinted && "bg-emerald-100")}>
      <Wrap>
        <header className={cn("mb-8 border-b pb-6 sm:mb-10", tinted && "border-foreground/15")}>
          <h2 className="flex items-center gap-4 text-balance font-semibold text-3xl leading-tight tracking-tight sm:text-4xl">
            {step ? <StepNumber value={step} /> : null}
            {title}
          </h2>
          {intro ? (
            <p className={cn("mt-3 max-w-2xl text-pretty", tinted ? "text-foreground/80" : "text-muted-foreground")}>
              {intro}
            </p>
          ) : null}
        </header>
        {children}
      </Wrap>
    </section>
  );
}

export function StepNumber({ value }: { readonly value: number }) {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary font-semibold text-base text-primary-foreground tabular-nums">
      {value}
    </span>
  );
}

export function ToneCard({
  tone = "white",
  title,
  children,
  className,
}: {
  readonly tone?: Tone;
  readonly title?: string;
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <div className={cn("rounded-xl p-5 sm:p-6", TONES[tone], className)}>
      {title ? <h3 className="mb-1.5 font-semibold text-lg leading-snug">{title}</h3> : null}
      {children}
    </div>
  );
}

interface ShotProps {
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
  readonly caption: ReactNode;
  readonly label?: "Earlier" | "New";
  readonly sizes?: string;
}

/** A screenshot that opens at full size, because dashboard text is small when scaled down. */
export function Shot({ src, alt, width, height, caption, label, sizes }: ShotProps) {
  return (
    <figure>
      <a
        href={src}
        target="_blank"
        rel="noreferrer"
        className="block overflow-hidden rounded-xl border bg-card outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
      >
        <Image
          src={src}
          alt={`${alt} (opens full size)`}
          width={width}
          height={height}
          sizes={sizes ?? "(min-width: 1024px) 560px, 100vw"}
          className="h-auto w-full"
        />
      </a>
      <figcaption className="pt-3 text-muted-foreground text-sm">
        {label ? (
          <span
            className={cn(
              "mr-2.5 inline-block rounded-md px-2 py-0.5 font-medium text-xs",
              label === "New" ? TONES.ink : "bg-secondary text-foreground",
            )}
          >
            {label}
          </span>
        ) : null}
        {caption}
      </figcaption>
    </figure>
  );
}

/** Labelled notes under a decision: Before, After, Trade-off and so on. */
export function Notes({
  items,
  className,
}: {
  readonly items: readonly (readonly [string, string])[];
  readonly className?: string;
}) {
  return (
    <dl className={cn("grid gap-6 sm:grid-cols-3 sm:gap-8", className)}>
      {items.map(([label, text]) => (
        <div key={label}>
          <dt className="font-semibold">{label}</dt>
          <dd className="mt-1 text-pretty">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

interface CompareTableProps {
  readonly caption: string;
  readonly columns: readonly string[];
  readonly rows: readonly (readonly string[])[];
  /** Emphasise the last column, for "New" comparisons. */
  readonly highlightLast?: boolean;
}

export function CompareTable({ caption, columns, rows, highlightLast }: CompareTableProps) {
  return (
    <section
      aria-label={caption}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: lets keyboard users scroll the table on small screens
      tabIndex={0}
      className="overflow-x-auto rounded-xl border bg-card focus-visible:outline-2 focus-visible:outline-ring"
    >
      <table className="w-full min-w-2xl border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column, i) => (
              <th
                key={column}
                scope="col"
                className={cn(
                  "px-5 py-4 font-semibold",
                  highlightLast && i === columns.length - 1 ? TONES.ink : TONES.mint,
                )}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map(([head, ...cells]) => (
            <tr key={head} className="align-top">
              <th scope="row" className="px-5 py-4 font-semibold">
                {head}
              </th>
              {cells.map((cell, i) => (
                <td
                  key={columns[i + 1]}
                  className={cn("px-5 py-4", highlightLast && i === cells.length - 1 && "bg-emerald-50 font-medium")}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
