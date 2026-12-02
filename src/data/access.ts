import type { RoleId, AccessModule, PermAction } from "./roles";
import { MATRIX } from "./roles";
import type { ApprovalScope, PortalUser } from "./users";

export type ModuleId = "bom" | "bomWrite" | "tickets" | "ticketCreate" | "claim" | "swap" | "parts" | "docs" | "firmware" | "admin";

function allows(role: RoleId, module: AccessModule, action: PermAction): boolean {
  return MATRIX[role][module].includes(action);
}

function scopeFor(module: AccessModule): ApprovalScope | null {
  if (module === "bom") return "bom-revision";
  if (module === "claim") return "ticket-credit";
  if (module === "swap") return "ticket-swap";
  return null;
}

export function can(role: RoleId | null, module: AccessModule, action: PermAction, user: PortalUser | null): boolean {
  if (!role || !user || !user.roles.includes(role)) return false;
  if (!allows(role, module, action)) return false;
  if (role === "R5" && (action === "view" || action === "approve")) {
    const scope = scopeFor(module);
    if (scope && !user.approval?.scopes.includes(scope)) return false;
  }
  return true;
}

export function canAccess(role: RoleId | null, moduleId: ModuleId, user: PortalUser | null = null): boolean {
  if (moduleId === "bom") return can(role, "bom", "view", user);
  if (moduleId === "bomWrite") return can(role, "bom", "create", user) || can(role, "bom", "edit", user);
  if (moduleId === "claim") return can(role, "claim", "view", user);
  if (moduleId === "swap") return can(role, "swap", "view", user);
  if (moduleId === "tickets") return can(role, "claim", "view", user) || can(role, "swap", "view", user);
  if (moduleId === "ticketCreate") return can(role, "claim", "create", user) || can(role, "swap", "create", user);
  if (moduleId === "parts") return can(role, "parts", "view", user);
  if (moduleId === "docs") return can(role, "docs", "view", user);
  if (moduleId === "firmware") return can(role, "firmware", "view", user);
  if (moduleId === "admin") return can(role, "admin", "view", user);
  return false;
}

export function homeFor(role: RoleId, user: PortalUser | null): string {
  if (role === "R9") return "/admin/users";
  if (role === "R8") return "/docs";
  if (role === "R7") return "/tickets?type=swap";
  if (role === "R6" || role === "R4") return "/tickets?type=claim";
  if (role === "R3") return "/bom";
  if (role === "R5") {
    if (can(role, "claim", "view", user) || can(role, "swap", "view", user)) return "/tickets";
    if (can(role, "bom", "view", user)) return "/bom";
  }
  if (can(role, "claim", "view", user) || can(role, "swap", "view", user)) return "/tickets";
  if (can(role, "bom", "view", user)) return "/bom";
  if (can(role, "parts", "view", user)) return "/parts";
  return "/not-authorized";
}

export interface TicketGateInput {
  type: "claim" | "swap";
  status: string;
  createdBy: string;
  amount: number;
  currency: string;
}

const OWN_DRAFT = ["draft"];
const BEFORE_APPROVAL = ["draft", "submitted", "in_review", "awaiting_information"];

export function ticketBlock(user: PortalUser | null, role: RoleId | null, ticket: TicketGateInput, action: string): string {
  if (!user || !role || role === "R9") return "";
  if ((action === "approve" || action === "reject" || action === "change_qty") && ticket.createdBy === user.id) {
    return "You created this ticket.";
  }
  if ((action === "approve" || action === "change_qty") && user.approval && ticket.amount > user.approval.amount) {
    return `Amount exceeds the approval limit of ${user.approval.currency} ${user.approval.amount.toLocaleString("en-US")}.`;
  }
  if (action === "approve" || action === "change_qty") {
    if (ticket.currency && user.approval && ticket.currency !== user.approval.currency) {
      return `Currency ${ticket.currency} is outside this approval limit.`;
    }
  }
  return "";
}

export function ticketReadable(user: PortalUser | null, role: RoleId | null, ticket: Pick<TicketGateInput, "type" | "createdBy">): boolean {
  if (!user || !role) return false;
  if (!canAccess(role, ticket.type === "claim" ? "claim" : "swap", user)) return false;
  if (role === "R1" && ticket.createdBy !== user.id) return false;
  return true;
}

export function seesInternalNotes(role: RoleId | null): boolean {
  return Boolean(role) && role !== "R1";
}

export function ticketVisible(user: PortalUser | null, role: RoleId | null, ticket: TicketGateInput, action: string): boolean {
  if (!user || !role) return false;
  if (role === "R9") return true;
  const module = ticket.type === "claim" ? "claim" : "swap";
  if (action === "submit") return can(role, module, "create", user) && OWN_DRAFT.includes(ticket.status) && ticket.createdBy === user.id;
  if (action === "cancel" && role === "R1") return can(role, module, "edit", user) && ticket.status === "draft" && ticket.createdBy === user.id;
  if (action === "review" || action === "reassign" || action === "close" || action === "reopen") return role === "R2" && can(role, module, "edit", user);
  if (action === "await") return (role === "R2" || (role === "R4" && ticket.type === "claim")) && can(role, module, "edit", user);
  if (action === "cancel") return role === "R2" && can(role, module, "edit", user) && BEFORE_APPROVAL.includes(ticket.status);
  if (action === "approve" || action === "reject" || action === "change_qty") {
    const statusOk = action === "change_qty" ? ticket.status === "approved" || ticket.status === "in_fulfillment" : ticket.status === "in_review";
    return statusOk && can(role, module, "approve", user);
  }
  if (action === "fulfill" || action === "evidence") {
    if (ticket.type === "swap") return role === "R7" && can(role, "swap", "edit", user);
    return role === "R6" && can(role, "claim", "edit", user);
  }
  return false;
}

export function bomSubmitter(audit: { actor: string; action: string }[]): string {
  const event = [...audit].reverse().find((item) => item.action.startsWith("Submit for review"));
  return event?.actor ?? "";
}

export function releaseBlock(userName: string, audit: { actor: string; action: string }[]): string {
  if (bomSubmitter(audit) === userName) return "You submitted this revision for review.";
  return "";
}
