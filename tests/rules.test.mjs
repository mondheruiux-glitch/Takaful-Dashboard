// Run with: node --test tests/
// rules.ts has type-only imports, so Node's built-in type stripping runs it directly (no extra packages).

import {
  bacsReference,
  canApproveClaim,
  canCoSign,
  canRelease,
  canRequestCoSign,
  computeSettlement,
  isBulkReconcilable,
  isOverSla,
  isValidPin,
  netPayable,
  nextActor,
  requiresCoSign,
  standardExcess,
} from "../src/lib/takaful/rules.ts";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

const finance = {
  id: "U-FIN-001",
  name: "Amira Siddiqui",
  role: "finance",
  permissions: ["release_claim_payment", "reconcile_contributions"],
};
const management = { id: "U-MGT-001", name: "Ahmed Khan", role: "management", permissions: ["cosign_claim_payment"] };
const superAdmin = {
  id: "U-SUP-001",
  name: "Zayd Al-Mansoor",
  role: "super_admin",
  permissions: ["release_claim_payment", "cosign_claim_payment", "approve_claim"],
};
const handler = { id: "U-HAND-001", name: "Omar Hassan", role: "claim_handler", permissions: ["approve_claim"] };

const approved = (id, net) => ({ id, status: "Approved", netSettlementAmount: net });
const cert = { compulsoryExcess: 300, voluntaryExcess: 0 };

describe("excess and settlement", () => {
  test("standard excess adds compulsory and voluntary", () => {
    assert.equal(standardExcess({ compulsoryExcess: 300, voluntaryExcess: 250 }), 550);
  });

  test("CLM-2024-0891: £4,200 − £300 = £3,900", () => {
    assert.deepEqual(computeSettlement(4200, cert), { gross: 4200, excess: 300, net: 3900 });
  });

  test("net never goes below £0", () => {
    assert.equal(computeSettlement(250, cert).net, 0);
    assert.equal(computeSettlement(-50, cert).net, 0);
    assert.equal(computeSettlement(Number.NaN, cert).net, 0);
  });

  test("net is rounded to pence", () => {
    assert.equal(computeSettlement(1000.005, { compulsoryExcess: 300, voluntaryExcess: 0 }).net, 700.01);
  });

  test("netPayable never falls back to the amount claimed", () => {
    assert.equal(netPayable({}), 0);
    assert.equal(netPayable({ amountApproved: 350 }), 350);
    assert.equal(netPayable({ netSettlementAmount: 1550, amountApproved: 1 }), 1550);
  });
});

describe("£10,000 threshold", () => {
  test("£10,000.00 is single-signature; £10,000.01 needs a co-signer", () => {
    assert.equal(requiresCoSign(10_000), false);
    assert.equal(requiresCoSign(10_000.01), true);
  });

  test("release allowed at exactly £10,000.00", () => {
    assert.deepEqual(canRelease(finance, { claim: approved("C-1", 10_000), releasedIds: [] }), { ok: true });
  });

  test("release refused at £10,000.01", () => {
    const result = canRelease(finance, { claim: approved("C-1", 10_000.01), releasedIds: [] });
    assert.equal(result.ok, false);
  });

  test("references", () => {
    assert.equal(bacsReference("CLM-2024-0891", false), "BACS-TK-2026-0891");
    assert.equal(bacsReference("CLM-2024-0883", true), "BACS-TK-2026-DUAL-0883");
  });
});

describe("release permission and claim state", () => {
  test("missing permission", () => {
    assert.equal(canRelease(management, { claim: approved("C-1", 500), releasedIds: [] }).ok, false);
    assert.equal(canRequestCoSign(handler, { claim: approved("C-2", 13_900), releasedIds: [] }).ok, false);
  });

  test("wrong claim status", () => {
    const claim = { id: "C-1", status: "Under Review", netSettlementAmount: 500 };
    assert.equal(canRelease(finance, { claim, releasedIds: [] }).ok, false);
  });

  test("nothing to pay", () => {
    assert.equal(canRelease(finance, { claim: approved("C-1", 0), releasedIds: [] }).ok, false);
  });

  test("releasing twice is refused", () => {
    assert.equal(canRelease(finance, { claim: approved("C-1", 500), releasedIds: ["C-1"] }).ok, false);
    assert.equal(
      canRelease(finance, { claim: { ...approved("C-1", 500), status: "Paid" }, releasedIds: [] }).ok,
      false,
    );
  });
});

describe("account standing", () => {
  test("frozen, suspended and banned accounts can't be paid", () => {
    for (const accountStanding of ["Frozen", "Suspended", "Banned"]) {
      const result = canRelease(finance, { claim: approved("C-1", 500), releasedIds: [], accountStanding });
      assert.equal(result.ok, false, accountStanding);
      assert.match(result.reason, /blocked/);
    }
  });

  test("warnings and investigations don't block payouts", () => {
    for (const accountStanding of ["Active", "Warning Issued", "Under Investigation", undefined]) {
      assert.equal(canRelease(finance, { claim: approved("C-1", 500), releasedIds: [], accountStanding }).ok, true);
    }
  });

  test("co-signing is blocked too", () => {
    const request = {
      claimId: "C-2",
      requestedById: finance.id,
      requestedByName: finance.name,
      requestedAt: "",
      net: 13_900,
    };
    const ctx = { claim: approved("C-2", 13_900), releasedIds: [], request, pin: "4821", accountStanding: "Frozen" };
    assert.equal(canCoSign(management, ctx).ok, false);
  });
});

describe("dual sign-off", () => {
  const claim = approved("CLM-2024-0883", 13_900);
  const request = {
    claimId: claim.id,
    requestedById: finance.id,
    requestedByName: finance.name,
    requestedAt: "2026-07-20T09:30:00.000Z",
    net: 13_900,
  };

  test("Finance can request; a second request is refused", () => {
    assert.equal(canRequestCoSign(finance, { claim, releasedIds: [] }).ok, true);
    assert.equal(canRequestCoSign(finance, { claim, releasedIds: [], existingRequest: request }).ok, false);
  });

  test("a payout of £10,000 or less can't be sent for co-sign", () => {
    assert.equal(canRequestCoSign(finance, { claim: approved("C-1", 9_000), releasedIds: [] }).ok, false);
  });

  test("Management co-signs Amira's request with a valid PIN", () => {
    assert.deepEqual(canCoSign(management, { claim, releasedIds: [], request, pin: "4821" }), { ok: true });
  });

  test("the requester can't co-sign their own request", () => {
    const zaydRequest = { ...request, requestedById: superAdmin.id, requestedByName: superAdmin.name };
    assert.equal(canRequestCoSign(superAdmin, { claim, releasedIds: [] }).ok, true);
    const result = canCoSign(superAdmin, { claim, releasedIds: [], request: zaydRequest, pin: "4821" });
    assert.equal(result.ok, false);
    assert.match(result.reason, /someone else/);
  });

  test("co-sign needs permission, a request and a valid PIN", () => {
    assert.equal(canCoSign(finance, { claim, releasedIds: [], request, pin: "4821" }).ok, false);
    assert.equal(canCoSign(management, { claim, releasedIds: [], pin: "4821" }).ok, false);
    for (const pin of ["", "123", "1234567", "12a4", " 1234"]) {
      assert.equal(canCoSign(management, { claim, releasedIds: [], request, pin }).ok, false, `PIN "${pin}"`);
    }
  });

  test("already released can't be co-signed", () => {
    assert.equal(canCoSign(management, { claim, releasedIds: [claim.id], request, pin: "4821" }).ok, false);
  });

  test("PIN format", () => {
    assert.equal(isValidPin("1234"), true);
    assert.equal(isValidPin("123456"), true);
    assert.equal(isValidPin("12345 "), false);
  });
});

describe("claims", () => {
  test("approval needs permission, a handler-owned status and a certificate", () => {
    const claim = { status: "Under Review" };
    assert.equal(canApproveClaim(handler, claim, cert).ok, true);
    assert.equal(canApproveClaim(finance, claim, cert).ok, false);
    assert.equal(canApproveClaim(handler, { status: "Approved" }, cert).ok, false);
    assert.equal(canApproveClaim(handler, claim, undefined).ok, false);
  });

  test("over SLA counts only claims the handler still owns", () => {
    assert.equal(isOverSla({ status: "Awaiting Information", daysOpen: 19 }), true);
    assert.equal(isOverSla({ status: "Approved", daysOpen: 19 }), false);
    assert.equal(isOverSla({ status: "Under Review", daysOpen: 10 }), false);
  });

  test("next actor", () => {
    assert.equal(nextActor({ status: "Awaiting Information" }), "Participant");
    assert.equal(nextActor({ status: "Approved", netSettlementAmount: 1550 }), "Finance");
    assert.equal(nextActor({ status: "Approved", netSettlementAmount: 13_900 }), "Finance + co-signer");
  });
});

describe("reconciliation", () => {
  test("bulk reconcile skips failed collections", () => {
    const txs = [
      { id: "TXN-8812", status: "Reconciled", reconciled: true },
      { id: "TXN-8808", status: "Failed", reconciled: false },
      { id: "TXN-9001", status: "Pending", reconciled: false },
    ];
    assert.deepEqual(
      txs.filter(isBulkReconcilable).map((t) => t.id),
      ["TXN-9001"],
    );
  });
});
