"use client";

import { useId, useState } from "react";

import Link from "next/link";

import { Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { useHydrated } from "@/hooks/use-takaful";
import { formatDateTime } from "@/lib/format";
import { replyToTicket, setTicketStatus } from "@/lib/takaful/records-store";
import { computeSLAStatus, formatSLALabel } from "@/lib/takaful/ticket-routing";
import type { SupportTicket, TicketStatus } from "@/lib/takaful/types";
import { cn } from "@/lib/utils";
import { useRole } from "@/stores/role/role-provider";

import { StatusBadge } from "../../_components/status-badge";
import { FileUpload } from "@/components/file-upload";

const QUICK_REPLIES = [
  "Thank you for getting in touch. I’m looking into this now and will update you today.",
  "We’ve received your documents and passed them to the assessor.",
  "Your payment has been confirmed. No further action is needed.",
] as const;

const STATUSES: readonly TicketStatus[] = ["Open", "In Progress", "Resolved", "Closed"];
const CLOSED_STATUSES: readonly TicketStatus[] = ["Resolved", "Closed"];
const SLA_TONE = { BREACHED: "danger", "AT RISK": "warning", "ON TRACK": "success" } as const;

/** SLA status for open tickets. Time-dependent, so rendered only in the browser. */
export function SlaBadge({ ticket }: { readonly ticket: SupportTicket }) {
  const hydrated = useHydrated();
  const closed = CLOSED_STATUSES.includes(ticket.status);
  if (!hydrated || closed) return null;
  const sla = computeSLAStatus(ticket.createdAt, ticket.slaHours);
  return <StatusBadge status={formatSLALabel(sla)} tone={SLA_TONE[sla.label]} />;
}

export function TicketSheet({
  ticket,
  onOpenChange,
}: {
  readonly ticket: SupportTicket;
  readonly onOpenChange: (o: boolean) => void;
}) {
  const { actor } = useRole();
  const reply = useAction();
  const status = useAction();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const ids = { reply: useId(), files: useId(), status: useId() };

  return (
    <Sheet open onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{ticket.subject}</SheetTitle>
          <SheetDescription>
            <span className="font-mono tabular-nums">{ticket.id}</span> · {ticket.participantName} · {ticket.category}
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={ticket.status} />
            <StatusBadge
              status={`${ticket.priority} priority`}
              tone={ticket.priority === "Critical" ? "danger" : "neutral"}
            />
            <SlaBadge ticket={ticket} />
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Assigned to</dt>
            <dd className="text-right">{ticket.assignedTo}</dd>
            <dt className="text-muted-foreground">Response target</dt>
            <dd className="text-right">{ticket.slaHours} hours</dd>
            {ticket.relatedClaimId ? (
              <>
                <dt className="text-muted-foreground">Claim</dt>
                <dd className="text-right">
                  <Link
                    href={`/dashboard/claims/${ticket.relatedClaimId}`}
                    className="font-mono text-brand-text text-xs underline-offset-4 hover:underline"
                  >
                    {ticket.relatedClaimId}
                  </Link>
                </dd>
              </>
            ) : null}
          </dl>

          <Field>
            <FieldLabel htmlFor={ids.status}>Status</FieldLabel>
            <Select
              value={ticket.status}
              onValueChange={(v) =>
                status.run(
                  () => setTicketStatus(actor, ticket.id, v as TicketStatus),
                  `Ticket set to ${v.toLowerCase()}.`,
                )
              }
            >
              <SelectTrigger id={ids.status} className="w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            {status.error ? (
              <p role="alert" className="text-destructive text-sm">
                {status.error}
              </p>
            ) : null}
          </Field>

          <ol className="flex flex-col gap-3" aria-label="Conversation">
            {ticket.messages.map((m) => (
              <li
                key={m.id}
                className={cn(
                  "flex max-w-[90%] flex-col gap-1 rounded-lg px-3 py-2 text-sm",
                  m.isStaff ? "self-end bg-primary/10" : "self-start bg-muted",
                )}
              >
                <span className="font-medium text-xs">
                  {m.senderName} ·{" "}
                  <span className="font-normal text-muted-foreground">{formatDateTime(m.timestamp)}</span>
                </span>
                <span className="whitespace-pre-line">{m.text}</span>
                {m.attachments?.length ? (
                  <span className="text-muted-foreground text-xs">Attached: {m.attachments.join(", ")}</span>
                ) : null}
              </li>
            ))}
          </ol>

          <form
            className="flex flex-col gap-3 border-t pt-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (reply.run(() => replyToTicket(actor, ticket.id, text, files.map((f) => f.name)), "Reply sent.")) {
                setFiles([]);
                setText("");
                setFiles([]);
              }
            }}
          >
            <div className="flex flex-wrap gap-2">
              {QUICK_REPLIES.map((q) => (
                <Button
                  key={q}
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-auto whitespace-normal py-1 text-left"
                  onClick={() => setText(q)}
                >
                  {q.slice(0, 42)}…
                </Button>
              ))}
            </div>
            <Field>
              <FieldLabel htmlFor={ids.reply}>Reply to {ticket.participantName}</FieldLabel>
              <Textarea id={ids.reply} rows={4} value={text} onChange={(e) => setText(e.target.value)} />
            </Field>
            <FileUpload
              id={ids.files}
              files={files}
              onChange={setFiles}
              title="Attach files to the reply"
              hint="PDF, Word, Excel, CSV or images. Up to 10 files, 10 MB each. Optional."
            />
            {reply.error ? (
              <p role="alert" className="text-destructive text-sm">
                {reply.error}
              </p>
            ) : null}
            <Button type="submit" className="w-fit" disabled={reply.pending || !text.trim()}>
              <Send aria-hidden="true" />
              Send reply
            </Button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
