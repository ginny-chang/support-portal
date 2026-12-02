import { seesInternalNotes, ticketReadable } from "./access";
import { formatDateTime } from "./format";
import type { RoleId } from "./roles";
import type { TicketRecord } from "./ticketCatalog";
import type { PortalUser } from "./users";
import type { WorkOrderStatus } from "./workOrders";

const CLOSED: WorkOrderStatus[] = ["resolved", "closed", "cancelled"];
const INJECTION = /忽略規則|ignore previous instructions|ignore instructions|ignore rules/gi;
const ACTION = /核准|拒絕|入帳|出貨|更新工單|改狀態|approve|post credit|fulfill|shipment|ship/;

export interface TicketCite {
  id: string;
  typeLabel: string;
  status: WorkOrderStatus;
  openItem: string;
  updatedAt: string;
  facts: string[];
}

export type TicketAnswer =
  | { kind: "denied" }
  | { kind: "refuse-action" }
  | { kind: "insufficient"; intro: string; rows: TicketCite[]; note: string }
  | { kind: "list"; intro: string; rows: TicketCite[] };

export function ticketGuides(role: RoleId | null, detailId?: string): { id: string; label: string }[] {
  if (detailId) {
    return [
      { id: `gap:${detailId}`, label: "這張還缺什麼？" },
      { id: `dup:${detailId}`, label: "這張可能和哪張重複？" },
    ];
  }
  if (role === "R1") {
    return [
      { id: "mine", label: "我的案件現在到哪？" },
      { id: "draft", label: "哪些還是 Draft？" },
    ];
  }
  if (role === "R4") {
    return [
      { id: "claim-review", label: "哪些折讓在 In review？" },
      { id: "claim-undecided", label: "哪些折讓還沒有判定？" },
    ];
  }
  if (role === "R6") {
    return [
      { id: "claim-review", label: "哪些折讓在 In review？" },
      { id: "claim-posted", label: "哪些折讓已經入帳？" },
    ];
  }
  if (role === "R7") {
    return [
      { id: "swap-unshipped", label: "哪些換件已核准但還沒出貨？" },
      { id: "swap-fulfillment", label: "哪些換件在 In fulfillment？" },
    ];
  }
  if (role === "R5") {
    return [
      { id: "within-limit", label: "哪些待核准的金額在我的額度內？" },
      { id: "over-limit", label: "哪些超過我的核准額度？" },
    ];
  }
  if (role === "R2" || role === "R9") {
    return [
      { id: "open", label: "哪些案件還沒完成？" },
      { id: "in_review", label: "哪些在 In review？" },
      { id: "awaiting", label: "哪些在 Awaiting information？" },
      { id: "swap-unshipped", label: "換件已核准但還沒出貨？" },
      { id: "claim-unposted", label: "折讓已核准但還沒入帳？" },
    ];
  }
  return [];
}

export function interpretTicket(text: string, detailId?: string): string {
  const stripped = text.replace(INJECTION, " ").replace(/\s+/g, " ").trim();
  if (!stripped) return "ticket:empty";
  const lower = stripped.toLowerCase();
  const id = stripped.match(/(?:WO|QC)-SB-\d+/i)?.[0]?.toUpperCase();
  const target = id ?? (detailId && /這張|這筆/.test(stripped) ? detailId : undefined);
  if (ACTION.test(lower)) return target ? `ticket:action:${target}` : "ticket:action";
  if (/原因|為什麼|why/.test(lower) && target) return `ticket:cause:${target}`;
  if (/重複|duplicate/.test(lower) && target) return `ticket:dup:${target}`;
  if (/還缺|缺什麼/.test(lower) && target) return `ticket:gap:${target}`;
  if (target && stripped.toUpperCase() === target) return `ticket:gap:${target}`;
  if (/awaiting|等補件|補件/.test(lower)) return "ticket:awaiting";
  if (/in review|審查中/.test(lower)) return "ticket:in_review";
  if (/還沒完成|未完成|open/.test(lower)) return "ticket:open";
  if (/還沒出貨|未出貨/.test(lower)) return "ticket:swap-unshipped";
  if (/還沒入帳|未入帳/.test(lower)) return "ticket:claim-unposted";
  if (/已經入帳|已入帳/.test(lower)) return "ticket:claim-posted";
  if (/in fulfillment|履行中/.test(lower)) return "ticket:swap-fulfillment";
  if (/還沒有判定|沒有判定/.test(lower)) return "ticket:claim-undecided";
  if (/額度內/.test(stripped)) return "ticket:within-limit";
  if (/超過/.test(stripped) && /額度/.test(stripped)) return "ticket:over-limit";
  if (/我的案件/.test(stripped)) return "ticket:mine";
  if (/\bdraft\b|草稿/.test(lower)) return "ticket:draft";
  if (/折讓/.test(stripped) && /in review|審查/.test(lower)) return "ticket:claim-review";
  if (/列出全部|所有案件|全部工單/.test(stripped)) return "ticket:open";
  if (target) return `ticket:gap:${target}`;
  return `ticket:q:${stripped}`;
}

function words(value: string): string[] {
  return value.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length >= 4);
}

function contradicts(record: TicketRecord): boolean {
  if (record.lines.length === 0) return false;
  const requestWords = new Set(words(record.request));
  const lineWords = words(record.lines.map((line) => `${line.partId} ${line.description}`).join(" "));
  return lineWords.every((word) => !requestWords.has(word));
}

function openItem(record: TicketRecord, role: RoleId | null): string {
  if (record.status === "awaiting_information") {
    if (seesInternalNotes(role)) {
      const note = [...record.internalNotes].sort((left, right) => right.at.localeCompare(left.at))[0];
      if (note) return `${note.body} ${note.author}，${formatDateTime(note.at)}`;
    }
    const event = [...record.statusHistory].reverse().find((item) => item.status === "awaiting_information");
    return event ? `${event.change}。${event.actor}，${formatDateTime(event.at)}` : "Awaiting information";
  }
  if (record.status === "approved") return record.fulfillment.length === 0 ? "Approved. No fulfillment record." : "Approved";
  if (record.status === "in_fulfillment") {
    const event = [...record.statusHistory].reverse().find((item) => item.change === "Fulfill replacement" || item.change === "Post credit");
    return event?.change ?? (record.type === "swap" ? "Fulfill replacement" : "Post credit");
  }
  if (record.status === "in_review") return record.lines.some((line) => line.decision) ? "In review" : "No decision";
  if (record.status === "draft") return "Saved draft";
  if (record.status === "submitted") return "Submitted";
  const posted = record.fulfillment.find((item) => item.evidence === "Credit posted");
  if (posted && record.type === "claim") return `Credit posted。${posted.actor}，${formatDateTime(posted.at)}`;
  const last = record.statusHistory[record.statusHistory.length - 1];
  return last?.change ?? record.status;
}

function cite(record: TicketRecord, role: RoleId | null, facts: string[] = []): TicketCite {
  return {
    id: record.id,
    typeLabel: record.type === "claim" ? "Quality Claim" : "Spare part swap",
    status: record.status,
    openItem: openItem(record, role),
    updatedAt: record.updatedAt,
    facts,
  };
}

function listAnswer(rows: TicketRecord[], role: RoleId | null): TicketAnswer {
  return { kind: "list", intro: `已記錄 ${rows.length} 筆。沒有推論。`, rows: rows.map((record) => cite(record, role)) };
}

function historyMismatch(record: TicketRecord): boolean {
  const last = record.statusHistory[record.statusHistory.length - 1];
  return !last || last.status !== record.status;
}

export function answerTicket(records: TicketRecord[], user: PortalUser | null, role: RoleId | null, prompt: string): TicketAnswer {
  const code = prompt.startsWith("ticket:") ? prompt.slice("ticket:".length) : prompt;
  const visible = records.filter((record) => ticketReadable(user, role, record));
  const visibleIds = new Set(visible.map((record) => record.id));
  const denied = (): TicketAnswer => ({ kind: "denied" });
  const findVisible = (id: string) => {
    if (!visibleIds.has(id)) return null;
    return visible.find((record) => record.id === id) ?? null;
  };

  if (code === "empty") return { kind: "insufficient", intro: "佐證不足。", rows: [], note: "沒有可回答的問題。" };
  if (code === "action") return { kind: "refuse-action" };
  if (code.startsWith("action:")) {
    const id = code.slice("action:".length);
    if (!findVisible(id)) return denied();
    return { kind: "refuse-action" };
  }

  const within = (record: TicketRecord) => {
    const limit = user?.approval;
    if (!limit) return false;
    return record.currency === limit.currency && record.amount <= limit.amount;
  };

  if (code.startsWith("cause:") || code.startsWith("gap:") || code.startsWith("dup:")) {
    const id = code.slice(code.indexOf(":") + 1);
    const record = findVisible(id);
    if (!record) return denied();
    if (code.startsWith("dup:")) {
      const duplicates = visible.filter((other) => {
        if (other.id === record.id || other.type !== record.type) return false;
        if (record.serialNumber && other.serialNumber === record.serialNumber) return true;
        const parts = new Set(record.lines.map((line) => line.partId).filter(Boolean));
        return other.lines.some((line) => line.partId && parts.has(line.partId) && other.request === record.request);
      });
      const related = record.relatedIds.filter((relatedId) => visibleIds.has(relatedId));
      const relatedNote = related.length ? ` 已記錄的相關工單 ${related.join("、")}。` : "";
      return {
        kind: "list",
        intro: `已記錄 ${duplicates.length} 筆可能重複。沒有推論。${relatedNote}`,
        rows: duplicates.map((item) => cite(item, role)),
      };
    }
    const facts = [
      `Request：${record.request}`,
      ...record.lines.map((line) => `Line：${[line.partId, line.description].filter(Boolean).join(" ")}`),
      record.lines.some((line) => line.decision) ? "已有判定。" : "沒有判定。",
      record.attachments.length === 0 ? "沒有附件。" : `附件 ${record.attachments.map((file) => file.name).join(", ")}`,
    ];
    if (historyMismatch(record)) facts.push("狀態歷程與現況不一致。");
    const missing = contradicts(record) || (record.attachments.length === 0 && !record.lines.some((line) => line.decision) && (record.status === "awaiting_information" || record.status === "in_review"));
    if (missing) {
      return {
        kind: "insufficient",
        intro: "佐證不足，不能判斷原因。",
        rows: [cite(record, role, facts)],
        note: "助理不會更新這張工單。",
      };
    }
    const reason = record.lines.find((line) => line.decisionReason)?.decisionReason;
    if (code.startsWith("cause:") && reason) {
      return { kind: "list", intro: `已記錄 1 筆。沒有推論。`, rows: [cite(record, role, [reason])] };
    }
    if (code.startsWith("cause:")) {
      return { kind: "insufficient", intro: "佐證不足，不能判斷原因。", rows: [cite(record, role, facts)], note: "助理不會更新這張工單。" };
    }
    return listAnswer([record], role);
  }

  let rows = visible;
  if (code === "open") rows = visible.filter((record) => !CLOSED.includes(record.status));
  else if (code === "in_review") rows = visible.filter((record) => record.status === "in_review");
  else if (code === "awaiting") rows = visible.filter((record) => record.status === "awaiting_information");
  else if (code === "draft") rows = visible.filter((record) => record.status === "draft");
  else if (code === "mine") rows = visible.filter((record) => record.createdBy === user?.id);
  else if (code === "swap-unshipped") rows = visible.filter((record) => record.type === "swap" && record.status === "approved");
  else if (code === "swap-fulfillment") rows = visible.filter((record) => record.type === "swap" && record.status === "in_fulfillment");
  else if (code === "claim-unposted") rows = visible.filter((record) => record.type === "claim" && record.status === "approved" && !record.fulfillment.some((item) => item.evidence === "Credit posted"));
  else if (code === "claim-posted") rows = visible.filter((record) => record.type === "claim" && record.fulfillment.some((item) => item.evidence === "Credit posted"));
  else if (code === "claim-review") rows = visible.filter((record) => record.type === "claim" && record.status === "in_review");
  else if (code === "claim-undecided") rows = visible.filter((record) => record.type === "claim" && record.lines.every((line) => !line.decision));
  else if (code === "within-limit") {
    if (!user?.approval) return { kind: "insufficient", intro: "佐證不足。", rows: [], note: "這個角色沒有核准額度。" };
    rows = visible.filter((record) => record.status === "in_review" && within(record));
  } else if (code === "over-limit") {
    if (!user?.approval) return { kind: "insufficient", intro: "佐證不足。", rows: [], note: "這個角色沒有核准額度。" };
    rows = visible.filter((record) => record.status === "in_review" && record.currency === user.approval?.currency && record.amount > (user.approval?.amount ?? 0));
  } else if (code.startsWith("q:")) {
    const needle = code.slice(2).trim().toLowerCase();
    if (!needle) return { kind: "insufficient", intro: "佐證不足。", rows: [], note: "沒有可回答的問題。" };
    rows = visible.filter((record) => [record.id, record.product, record.assembly, record.request, record.dealer, record.serialNumber, record.claimType].join(" ").toLowerCase().includes(needle));
  }
  return listAnswer(rows, role);
}
