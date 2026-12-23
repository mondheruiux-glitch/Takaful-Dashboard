/** Presets carried over from the original claim file. */

export const DOCUMENT_REQUEST_PRESETS = [
  {
    id: "contractor_quote",
    name: "Itemised contractor repair quotation",
    description: "Materials, labour, scaffolding, VAT and timelines from a licensed tradesperson.",
  },
  {
    id: "structural_survey",
    name: "Certified structural or roofing assessment",
    description: "Independent RICS surveyor or structural engineer report on ingress points and integrity.",
  },
  {
    id: "interior_photos",
    name: "Date-stamped photos or video of the damage",
    description: "Clear media of affected areas, water ingress boundaries and ceilings.",
  },
  {
    id: "emergency_mitigation",
    name: "Emergency make-safe or tarping invoice",
    description: "Invoices and receipts for urgent repairs that limited further damage.",
  },
  {
    id: "ownership_receipts",
    name: "Proof of ownership for contents",
    description: "Purchase receipts, warranty cards or valuations for damaged items.",
  },
  {
    id: "weather_report",
    name: "Met Office severe weather report",
    description: "Official confirmation of wind speed and rainfall on the incident date.",
  },
] as const;

export const REJECTION_GROUNDS = [
  {
    id: "excess",
    label: "Below the policy excess",
    clause: "Clause 4.2 — Certificate excess",
    text: "The assessed repair cost is below the certificate excess, so nothing is payable from the pool under Clause 4.2.",
  },
  {
    id: "wear_and_tear",
    label: "Gradual wear and tear or lack of maintenance",
    clause: "Clause 5.1 — Gradual deterioration and maintenance",
    text: "The surveyor found the damage came from gradual wear and lack of maintenance rather than a sudden insured event, which Clause 5.1 excludes.",
  },
  {
    id: "out_of_term",
    label: "Incident outside the period of cover",
    clause: "Clause 2.3 — Period of cover",
    text: "The loss happened before the certificate's start date, so it falls outside the period of cover.",
  },
  {
    id: "insufficient_proof",
    label: "Evidence not provided",
    clause: "Clause 6.4 — Evidence for claims",
    text: "The repair quotes or police report we asked for weren't provided within 30 days, despite reminders.",
  },
  {
    id: "unauthorized_use",
    label: "Undeclared business use or misrepresentation",
    clause: "Clause 3.1 — Occupancy and disclosure",
    text: "The property was being used in a way that wasn't declared, which breaches the occupancy terms in Clause 3.1.",
  },
] as const;

export const EX_GRATIA_REASONS = [
  "Compassionate hardship relief",
  "Ambiguity in contractual excess",
  "Exceptional community circumstance",
  "Member goodwill and retention",
] as const;

export const SEVERITIES = ["Low", "Medium", "High", "Critical"] as const;
export const RECOMMENDED_ACTIONS = ["Issue Warning", "Audit Review", "Freeze Account", "Suspend Membership"] as const;
