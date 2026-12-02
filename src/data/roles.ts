export const ROLE_IDS = ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8", "R9"] as const;

export type RoleId = (typeof ROLE_IDS)[number];

export type AccessModule = "bom" | "claim" | "swap" | "parts" | "docs" | "firmware" | "admin";

export type PermAction = "view" | "create" | "edit" | "approve" | "publish";

export const PERM_ACTIONS: { id: PermAction; label: string }[] = [
  { id: "view", label: "View" },
  { id: "create", label: "Create" },
  { id: "edit", label: "Edit" },
  { id: "approve", label: "Approve" },
  { id: "publish", label: "Publish" },
];

export const ACCESS_MODULES: { id: AccessModule; label: string }[] = [
  { id: "bom", label: "Service BOM" },
  { id: "claim", label: "Quality Claim" },
  { id: "swap", label: "Spare part swap" },
  { id: "parts", label: "Spare Part Management" },
  { id: "docs", label: "Technical Documents" },
  { id: "firmware", label: "Firmware Library" },
  { id: "admin", label: "Administration" },
];

export interface RoleDefinition {
  id: RoleId;
  name: string;
  description: string;
}

export const ROLES: RoleDefinition[] = [
  { id: "R1", name: "申請人", description: "Create a ticket, add information, and edit or withdraw it while it is a draft. See only their own tickets." },
  { id: "R2", name: "服務營運", description: "Assign and track tickets, move status, and correspond with the applicant." },
  { id: "R3", name: "BOM 負責人", description: "Create and update a service BOM, and submit it for review." },
  { id: "R4", name: "品保審查", description: "Review claim evidence and the stated cause." },
  { id: "R5", name: "核准者", description: "Approve or reject a ticket or a BOM revision within the assigned limit." },
  { id: "R6", name: "財務", description: "Confirm the credit amount, currency, and tax, and reconcile the posting." },
  { id: "R7", name: "零件與物流", description: "Carry out a spare part swap and shipment, and view inventory." },
  { id: "R8", name: "內容負責人", description: "Publish and withdraw technical documents and firmware." },
  { id: "R9", name: "管理員", description: "Operate every module, including creating a Service BOM, and manage accounts and role assignment." },
];

const NONE: PermAction[] = [];

function cell(...actions: PermAction[]): PermAction[] {
  return actions;
}

export const MATRIX: Record<RoleId, Record<AccessModule, PermAction[]>> = {
  R1: { bom: NONE, claim: cell("view", "create", "edit"), swap: cell("view", "create", "edit"), parts: NONE, docs: NONE, firmware: NONE, admin: NONE },
  R2: { bom: cell("view"), claim: cell("view", "edit"), swap: cell("view", "edit"), parts: NONE, docs: NONE, firmware: NONE, admin: NONE },
  R3: { bom: cell("view", "create", "edit"), claim: NONE, swap: NONE, parts: NONE, docs: NONE, firmware: NONE, admin: NONE },
  R4: { bom: NONE, claim: cell("view", "edit"), swap: NONE, parts: NONE, docs: NONE, firmware: NONE, admin: NONE },
  R5: { bom: cell("view", "approve"), claim: cell("view", "approve"), swap: cell("view", "approve"), parts: NONE, docs: NONE, firmware: NONE, admin: NONE },
  R6: { bom: NONE, claim: cell("view", "edit"), swap: NONE, parts: NONE, docs: NONE, firmware: NONE, admin: NONE },
  R7: { bom: NONE, claim: NONE, swap: cell("view", "edit"), parts: cell("view"), docs: NONE, firmware: NONE, admin: NONE },
  R8: { bom: NONE, claim: NONE, swap: NONE, parts: NONE, docs: cell("view", "create", "edit", "publish"), firmware: cell("view", "create", "edit", "publish"), admin: NONE },
  R9: {
    bom: cell("view", "create", "edit", "approve"),
    claim: cell("view", "create", "edit", "approve"),
    swap: cell("view", "create", "edit", "approve"),
    parts: cell("view"),
    docs: cell("view", "create", "edit", "publish"),
    firmware: cell("view", "create", "edit", "publish"),
    admin: cell("view", "create", "edit"),
  },
};

export function roleName(id: RoleId): string {
  return ROLES.find((role) => role.id === id)?.name ?? id;
}

export function roleById(id: RoleId): RoleDefinition {
  return ROLES.find((role) => role.id === id) ?? ROLES[0];
}
