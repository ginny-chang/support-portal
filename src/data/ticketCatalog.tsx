import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { boms } from "./bom";
import type { ClaimType } from "./claims";
import { claims } from "./claims";
import { workOrders } from "./workOrders";
import type { TicketDecision, WorkOrderStatus } from "./workOrders";

export type TicketType = "claim" | "swap";

export interface TicketLine {
  partId: string;
  description: string;
  quantity: number;
  unit: string;
  approvedQuantity: number | null;
  approvedAmount: number | null;
  decision: TicketDecision | null;
  decisionQuantity: number | null;
  decisionReason: string;
}

export interface TicketAttachment {
  name: string;
  at: string;
  addedBy: string;
}

export interface TicketAssignment {
  at: string;
  actor: string;
  assignee: string;
}

export interface TicketEvent {
  at: string;
  actor: string;
  status: WorkOrderStatus;
  change: string;
  reason?: string;
}

export interface TicketNote {
  at: string;
  author: string;
  body: string;
}

export interface TicketRecord {
  id: string;
  type: TicketType;
  status: WorkOrderStatus;
  product: string;
  assembly: string;
  dealer: string;
  applicant: string;
  owner: string;
  request: string;
  serialNumber: string;
  bomId: string;
  bomRevision: string;
  claimType: ClaimType | "";
  updatedAt: string;
  lines: TicketLine[];
  relatedIds: string[];
  fulfillment: { evidence: string; at: string; actor: string }[];
  statusHistory: TicketEvent[];
  internalNotes: TicketNote[];
  applicantMessages: TicketNote[];
  attachments: TicketAttachment[];
  assignments: TicketAssignment[];
  shipment: string;
  availability: string;
  investigation: string;
  creditReference: string;
  createdBy: string;
  amount: number;
  currency: string;
}

export interface TicketActionInput {
  reason?: string;
  assignee?: string;
  quantity?: number;
  amount?: number;
}

interface TicketCatalogValue {
  records: TicketRecord[];
  addTicket: (input: {
    type: TicketType;
    product: string;
    assembly: string;
    dealer: string;
    applicant: string;
    request: string;
    serialNumber: string;
    bomId: string;
    partId: string;
    claimType: ClaimType | "";
    lines: { partId: string; description: string; quantity: number; unit: string }[];
    owner: string;
    createdBy: string;
  }) => string;
  runAction: (id: string, action: string, input: TicketActionInput, actor: string) => boolean;
}

function revisionOf(bomId: string): string {
  return boms.find((record) => record.id === bomId)?.revision ?? "A";
}

function lineFrom(
  partId: string,
  description: string,
  quantity: number,
  unit: string,
  decision: TicketDecision | null,
  decisionQuantity: number | null,
  decisionReason: string,
  approvedQuantity: number | null = null,
  approvedAmount: number | null = null,
): TicketLine {
  return { partId, description, quantity, unit, approvedQuantity, approvedAmount, decision, decisionQuantity, decisionReason };
}

function fromWorkOrders(): TicketRecord[] {
  return workOrders.map((record) => ({
    id: record.id,
    type: "swap",
    status: record.status,
    product: record.product,
    assembly: record.assembly,
    dealer: record.dealer,
    applicant: record.applicant,
    owner: record.owner,
    request: record.request,
    serialNumber: record.serialNumber,
    bomId: record.bomId,
    bomRevision: revisionOf(record.bomId),
    updatedAt: record.updatedAt,
    claimType: "",
    lines: record.lines.map((line) =>
      lineFrom(line.partId, line.description, line.quantity, line.unit, line.decision, line.decisionQuantity, line.decisionReason, line.approvedQuantity, line.approvedAmount),
    ),
    relatedIds: record.relatedIds,
    fulfillment: record.fulfillment,
    statusHistory: record.statusHistory,
    internalNotes: record.internalNotes,
    applicantMessages: record.applicantMessages,
    attachments: record.attachments,
    assignments: record.assignments,
    shipment: record.fulfillment.some((item) => item.evidence === "Replacement delivered") ? "Delivered" : "",
    availability: "On hand is visible in Spare Part Management. This view does not reserve stock.",
    investigation: "",
    creditReference: "",
    createdBy: applicantUser(record.applicant),
    amount: SWAP_AMOUNT[record.id] ?? 2000,
    currency: "TWD",
  }));
}

function fromClaims(): TicketRecord[] {
  return claims.map((record) => ({
    id: record.id,
    type: "claim",
    status: record.status,
    product: record.product,
    assembly: record.assembly,
    dealer: record.dealer,
    applicant: record.dealer,
    owner: record.owner,
    request: record.description,
    serialNumber: "",
    bomId: "",
    bomRevision: "",
    claimType: record.claimType,
    updatedAt: record.updatedAt,
    lines: record.decisions.map((item) =>
      lineFrom(
        "",
        item.description,
        item.quantity,
        "",
        item.decision,
        item.quantity,
        item.reason,
        item.decision === "rejected" ? 0 : item.quantity,
        null,
      ),
    ),
    relatedIds: [],
    fulfillment: record.fulfillment,
    statusHistory: CLAIM_HISTORY[record.id] ?? [{ at: record.updatedAt, actor: record.owner, status: record.status, change: "Saved draft" }],
    internalNotes: [],
    applicantMessages: [],
    attachments: [],
    assignments: [],
    shipment: "",
    availability: "",
    investigation: record.description,
    creditReference: record.fulfillment.find((item) => item.evidence === "Credit posted")?.at ?? "",
    createdBy: CLAIM_META[record.id]?.createdBy ?? "u-elena",
    amount: CLAIM_META[record.id]?.amount ?? 2000,
    currency: "TWD",
  }));
}

const SWAP_AMOUNT: Record<string, number> = { "WO-SB-26019": 18000, "WO-SB-26021": 4200 };

const CLAIM_META: Record<string, { createdBy: string; amount: number }> = {
  "QC-SB-26018": { createdBy: "u-roger", amount: 3000 },
  "QC-SB-26014": { createdBy: "u-chris", amount: 1200 },
  "QC-SB-26009": { createdBy: "u-nina", amount: 6400 },
  "QC-SB-26006": { createdBy: "u-elena", amount: 4500 },
};

function applicantUser(name: string): string {
  if (name === "Chris Yeh") return "u-chris";
  if (name === "Nina Kuo") return "u-nina";
  return "u-elena";
}

const CLAIM_HISTORY: Record<string, TicketEvent[]> = {
  "QC-SB-26018": [
    { at: "2026-11-18T09:40", actor: "Roger Lo", status: "draft", change: "Saved draft" },
    { at: "2026-11-18T10:40", actor: "Roger Lo", status: "submitted", change: "Submitted" },
    { at: "2026-11-18T11:20", actor: "Roger Lo", status: "in_review", change: "Assigned for review" },
  ],
  "QC-SB-26014": [{ at: "2026-11-12T09:40", actor: "Chris Yeh", status: "draft", change: "Saved draft" }],
  "QC-SB-26009": [
    { at: "2026-10-02T09:12", actor: "Nina Kuo", status: "draft", change: "Saved draft" },
    { at: "2026-10-02T11:00", actor: "Nina Kuo", status: "submitted", change: "Submitted" },
    { at: "2026-10-02T14:10", actor: "Iris Chang", status: "in_review", change: "Assigned for review" },
    { at: "2026-10-02T16:05", actor: "Iris Chang", status: "resolved", change: "Rejected", reason: "Impact damage is outside the quality claim." },
  ],
  "QC-SB-26006": [
    { at: "2026-09-18T09:00", actor: "Elena Wu", status: "draft", change: "Saved draft" },
    { at: "2026-09-18T09:30", actor: "Elena Wu", status: "submitted", change: "Submitted" },
    { at: "2026-09-18T10:00", actor: "Mars Lin", status: "in_review", change: "Assigned for review" },
    { at: "2026-09-19T15:00", actor: "Brian Wu", status: "approved", change: "Approved" },
    { at: "2026-09-20T11:00", actor: "Brian Wu", status: "resolved", change: "Credit posted" },
    { at: "2026-09-20T11:15", actor: "Mars Lin", status: "closed", change: "Closed" },
  ],
};

export const ticketSeed = [...fromWorkOrders(), ...fromClaims()];
const seed = ticketSeed;

const TicketContext = createContext<TicketCatalogValue>({
  records: seed,
  addTicket: () => "",
  runAction: () => false,
});

function stamp(): string {
  return new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

function nextId(records: TicketRecord[], type: TicketType): string {
  const prefix = type === "claim" ? "QC-SB-" : "WO-SB-";
  const highest = records.reduce((max, record) => {
    if (!record.id.startsWith(prefix)) return max;
    const value = Number(record.id.slice(prefix.length));
    return Number.isFinite(value) ? Math.max(max, value) : max;
  }, 26000);
  return `${prefix}${String(highest + 1).padStart(5, "0")}`;
}

export function possibleDuplicateIds(record: TicketRecord, records: TicketRecord[]): string[] {
  return records
    .filter((other) => {
      if (other.id === record.id || other.type !== record.type) return false;
      if (record.serialNumber && other.serialNumber === record.serialNumber) return true;
      const parts = new Set(record.lines.map((line) => line.partId).filter(Boolean));
      return other.lines.some((line) => line.partId && parts.has(line.partId) && other.request === record.request);
    })
    .map((other) => other.id);
}

export function TicketCatalogProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<TicketRecord[]>(seed);
  const value = useMemo<TicketCatalogValue>(
    () => ({
      records,
      addTicket(input) {
        const id = nextId(records, input.type);
        const at = stamp();
        const record: TicketRecord = {
          id,
          type: input.type,
          status: "draft",
          product: input.product.trim(),
          assembly: input.assembly.trim(),
          dealer: input.dealer.trim(),
          applicant: input.applicant.trim() || input.dealer.trim(),
          owner: input.owner,
          request: input.request.trim(),
          serialNumber: input.serialNumber.trim(),
          bomId: input.bomId,
          bomRevision: revisionOf(input.bomId),
          claimType: input.claimType,
          updatedAt: at,
          lines: input.lines.map((line) => lineFrom(line.partId, line.description, line.quantity, line.unit, null, null, "", null, null)),
          relatedIds: [],
          fulfillment: [],
          statusHistory: [{ at, actor: input.owner, status: "draft", change: "Saved draft" }],
          internalNotes: [],
          applicantMessages: [],
          attachments: [],
          assignments: [],
          shipment: "",
          availability: "On hand is visible in Spare Part Management. This view does not reserve stock.",
          investigation: input.request.trim(),
          creditReference: "",
          createdBy: input.createdBy,
          amount: 0,
          currency: "TWD",
        };
        setRecords((current) => [record, ...current]);
        return id;
      },
      runAction(id, action, input, actor) {
        const source = records.find((record) => record.id === id);
        if (!source) return false;
        if ((action === "reject" || action === "cancel" || action === "reopen" || action === "reassign" || action === "change_qty") && !input.reason?.trim()) {
          return false;
        }
        const at = stamp();
        setRecords((current) =>
          current.map((record) => {
            if (record.id !== id) return record;
            const history = (status: WorkOrderStatus, change: string, reason?: string) => [
              ...record.statusHistory,
              { at, actor, status, change, reason },
            ];
            if (action === "submit") return { ...record, status: "submitted" as const, updatedAt: at, statusHistory: history("submitted", "Submitted") };
            if (action === "review") return { ...record, status: "in_review" as const, updatedAt: at, statusHistory: history("in_review", "Assigned for review") };
            if (action === "await") return { ...record, status: "awaiting_information" as const, updatedAt: at, statusHistory: history("awaiting_information", "Await information") };
            if (action === "approve") {
              return {
                ...record,
                status: "approved" as const,
                updatedAt: at,
                lines: record.lines.map((line) => ({
                  ...line,
                  decision: "approved" as const,
                  decisionQuantity: line.quantity,
                  approvedQuantity: line.quantity,
                  decisionReason: input.reason?.trim() || "Approved",
                })),
                statusHistory: history("approved", "Approved", input.reason?.trim()),
              };
            }
            if (action === "reject") {
              const reason = input.reason?.trim() ?? "";
              return {
                ...record,
                status: "resolved" as const,
                updatedAt: at,
                lines: record.lines.map((line) => ({ ...line, decision: "rejected" as const, decisionQuantity: 0, approvedQuantity: 0, decisionReason: reason })),
                statusHistory: history("resolved", "Rejected", reason),
              };
            }
            if (action === "fulfill") {
              return { ...record, status: "in_fulfillment" as const, updatedAt: at, statusHistory: history("in_fulfillment", record.type === "swap" ? "Fulfill replacement" : "Post credit") };
            }
            if (action === "evidence") {
              const evidence = record.type === "swap" ? "Replacement delivered" : "Credit posted";
              return {
                ...record,
                status: "resolved" as const,
                updatedAt: at,
                shipment: record.type === "swap" ? "Delivered" : record.shipment,
                creditReference: record.type === "claim" ? at : record.creditReference,
                fulfillment: [...record.fulfillment, { evidence, at, actor }],
                statusHistory: history("resolved", evidence),
              };
            }
            if (action === "close") return { ...record, status: "closed" as const, updatedAt: at, statusHistory: history("closed", "Closed") };
            if (action === "cancel") return { ...record, status: "cancelled" as const, updatedAt: at, statusHistory: history("cancelled", "Cancelled", input.reason?.trim()) };
            if (action === "reopen") return { ...record, status: "in_review" as const, updatedAt: at, statusHistory: history("in_review", "Reopened", input.reason?.trim()) };
            if (action === "reassign") {
              return {
                ...record,
                owner: input.assignee?.trim() || record.owner,
                updatedAt: at,
                statusHistory: history(record.status, `Reassigned to ${input.assignee?.trim()}`, input.reason?.trim()),
              };
            }
            if (action === "change_qty") {
              const reason = input.reason?.trim() ?? "";
              return {
                ...record,
                updatedAt: at,
                lines: record.lines.map((line, index) =>
                  index === 0
                    ? { ...line, approvedQuantity: input.quantity ?? line.approvedQuantity, decisionQuantity: input.quantity ?? line.decisionQuantity }
                    : line,
                ),
                statusHistory: history(record.status, "Changed approved quantity or amount", reason),
              };
            }
            return record;
          }),
        );
        return true;
      },
    }),
    [records],
  );
  return <TicketContext.Provider value={value}>{children}</TicketContext.Provider>;
}

export function useTickets(): TicketCatalogValue {
  return useContext(TicketContext);
}

