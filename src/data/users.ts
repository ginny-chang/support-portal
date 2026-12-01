import type { RoleId } from "./roles";

export const APPROVAL_SCOPES = ["ticket-credit", "ticket-swap", "bom-revision"] as const;

export type ApprovalScope = (typeof APPROVAL_SCOPES)[number];

export type UserStatus = "Active" | "Inactive";

export interface ApprovalLimit {
  scopes: ApprovalScope[];
  amount: number;
  currency: string;
}

export interface PortalUser {
  id: string;
  name: string;
  title: string;
  department: string;
  roles: RoleId[];
  primaryRole: RoleId;
  status: UserStatus;
  approval: ApprovalLimit | null;
}

export const SCOPE_LABEL: Record<ApprovalScope, string> = {
  "ticket-credit": "Ticket credit",
  "ticket-swap": "Ticket swap",
  "bom-revision": "BOM revision",
};

export const CURRENCIES = ["TWD", "USD", "EUR"];

export const users: PortalUser[] = [
  { id: "u-elena", name: "Elena Wu", title: "售後服務專員", department: "售後服務", roles: ["R1", "R2"], primaryRole: "R2", status: "Active", approval: null },
  {
    id: "u-roger",
    name: "Roger Lo",
    title: "售後服務主管",
    department: "售後服務",
    roles: ["R2", "R5"],
    primaryRole: "R2",
    status: "Active",
    approval: { scopes: ["ticket-credit", "ticket-swap"], amount: 5000, currency: "TWD" },
  },
  { id: "u-chris", name: "Chris Yeh", title: "區域業務", department: "業務", roles: ["R1"], primaryRole: "R1", status: "Active", approval: null },
  { id: "u-iris", name: "Iris Chang", title: "產品工程師", department: "工程", roles: ["R3", "R8"], primaryRole: "R3", status: "Active", approval: null },
  {
    id: "u-kevin",
    name: "Kevin Huang",
    title: "工程主管",
    department: "工程",
    roles: ["R5", "R3"],
    primaryRole: "R5",
    status: "Active",
    approval: { scopes: ["bom-revision"], amount: 0, currency: "TWD" },
  },
  { id: "u-nina", name: "Nina Kuo", title: "品保工程師", department: "品保", roles: ["R4", "R3"], primaryRole: "R4", status: "Active", approval: null },
  {
    id: "u-brian",
    name: "Brian Wu",
    title: "品保主管",
    department: "品保",
    roles: ["R5", "R4"],
    primaryRole: "R5",
    status: "Active",
    approval: { scopes: ["ticket-credit"], amount: 80000, currency: "TWD" },
  },
  { id: "u-amy", name: "Amy Chen", title: "財務專員", department: "財務", roles: ["R6"], primaryRole: "R6", status: "Active", approval: null },
  {
    id: "u-helen",
    name: "Helen Tsai",
    title: "財務主管",
    department: "財務",
    roles: ["R5", "R6"],
    primaryRole: "R5",
    status: "Active",
    approval: { scopes: ["ticket-credit"], amount: 500000, currency: "TWD" },
  },
  { id: "u-mars", name: "Mars Lin", title: "備品倉管", department: "零件與物流", roles: ["R7"], primaryRole: "R7", status: "Active", approval: null },
  { id: "u-leo", name: "Leo Huang", title: "技術支援", department: "技術支援", roles: ["R8", "R1"], primaryRole: "R8", status: "Active", approval: null },
  { id: "u-pat", name: "Pat Yuan", title: "IT 管理員", department: "資訊", roles: ["R9"], primaryRole: "R9", status: "Active", approval: null },
];

export function assignmentText(user: Pick<PortalUser, "roles" | "primaryRole" | "approval" | "status">): string {
  const roles = user.roles.join(", ");
  const approval = user.approval
    ? ` · ${user.approval.scopes.map((scope) => SCOPE_LABEL[scope]).join(", ")} · ${user.approval.currency} ${user.approval.amount.toLocaleString("en-US")}`
    : "";
  return `${roles} · Primary ${user.primaryRole}${approval} · ${user.status}`;
}
