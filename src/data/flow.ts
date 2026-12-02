import { can } from "./access";
import type { RoleId } from "./roles";
import type { PortalUser } from "./users";

export type FlowIcon = "plus" | "send" | "users" | "message" | "check" | "x" | "card" | "archive" | "list" | "package" | "file" | "cpu" | "admin";

export interface FlowStep {
  id: string;
  label: string;
  text: string;
  href: string;
  icon: FlowIcon;
  lane: "main" | "up" | "mid" | "down";
  decision?: boolean;
  allow: (role: RoleId, user: PortalUser) => boolean;
}

export interface FlowProcess {
  id: string;
  label: string;
  steps: FlowStep[];
}

const viewBom = (role: RoleId, user: PortalUser) => can(role, "bom", "view", user);
const writeBom = (role: RoleId, user: PortalUser) => can(role, "bom", "create", user) || can(role, "bom", "edit", user);
const approveBom = (role: RoleId, user: PortalUser) => can(role, "bom", "approve", user);
const createClaim = (role: RoleId, user: PortalUser) => can(role, "claim", "create", user);
const editClaim = (role: RoleId, user: PortalUser) => can(role, "claim", "edit", user);
const approveClaim = (role: RoleId, user: PortalUser) => can(role, "claim", "approve", user);
const createSwap = (role: RoleId, user: PortalUser) => can(role, "swap", "create", user);
const editSwap = (role: RoleId, user: PortalUser) => can(role, "swap", "edit", user);
const approveSwap = (role: RoleId, user: PortalUser) => can(role, "swap", "approve", user);

function ops(role: RoleId, user: PortalUser, module: "claim" | "swap"): boolean {
  return role === "R2" && (module === "claim" ? editClaim(role, user) : editSwap(role, user));
}

export const FLOW: FlowProcess[] = [
  {
    id: "bom",
    label: "建立並發行 Service BOM",
    steps: [
      { id: "bom-list", label: "列表", text: "從側欄進入 /bom，打開一筆 Service BOM。", href: "/bom", icon: "list", lane: "main", allow: viewBom },
      { id: "bom-new", label: "建立", text: "Create BOM 進入 /bom/new。已發行的版本儲存後會產生新的 Draft。", href: "/bom/new", icon: "plus", lane: "main", allow: writeBom },
      { id: "bom-review", label: "送審", text: "Draft 由 BOM 負責人或管理員送審，並留下原因。", href: "/bom?status=draft", icon: "send", lane: "main", allow: writeBom },
      { id: "bom-release", label: "發行", text: "In review 由具 BOM revision 範圍的核准者發行。送審者不能發行自己送出的版次。", href: "/bom?status=in_review", icon: "check", lane: "mid", allow: approveBom },
      { id: "bom-return", label: "退回", text: "同一狀態可退回修改，版次回到 Draft。", href: "/bom?status=in_review", icon: "x", lane: "down", allow: approveBom },
    ],
  },
  {
    id: "claim",
    label: "品質索賠折讓",
    steps: [
      { id: "claim-new", label: "建立草稿", text: "申請人建立 Quality Claim，並選擇 Warranty、Quality 或 Damage。", href: "/tickets/new?type=claim", icon: "plus", lane: "main", allow: createClaim },
      { id: "claim-submit", label: "送出", text: "建立者把自己的 Draft 送出。", href: "/tickets?type=claim&status=draft", icon: "send", lane: "main", allow: createClaim },
      { id: "claim-review", label: "指派審查", text: "服務營運把 Submitted 或 Awaiting information 的折讓指派為 In review。", href: "/tickets?type=claim&status=submitted", icon: "users", lane: "main", allow: (role, user) => ops(role, user, "claim") },
      { id: "claim-await", label: "要求補件", text: "服務營運或品保審查把 In review 的折讓改為 Awaiting information。補件後回到指派審查。", href: "/tickets?type=claim&status=in_review", icon: "message", lane: "up", allow: (role, user) => ops(role, user, "claim") || (role === "R4" && editClaim(role, user)) },
      { id: "claim-approve", label: "核准", text: "核准者在額度與幣別內核准。建立者不能核准自己的折讓。", href: "/tickets?type=claim&status=in_review", icon: "check", lane: "mid", allow: approveClaim },
      { id: "claim-reject", label: "拒絕", text: "核准者拒絕後，折讓成為 Resolved。", href: "/tickets?type=claim&status=in_review", icon: "x", lane: "down", allow: approveClaim },
      { id: "claim-post", label: "入帳", text: "財務把已核准的折讓入帳。", href: "/tickets?type=claim&status=approved", icon: "card", lane: "mid", allow: (role, user) => role === "R6" && editClaim(role, user) },
      { id: "claim-close", label: "結案", text: "服務營運把 Resolved 的折讓結案。", href: "/tickets?type=claim&status=resolved", icon: "archive", lane: "mid", allow: (role, user) => ops(role, user, "claim") },
    ],
  },
  {
    id: "swap",
    label: "備品更換",
    steps: [
      { id: "swap-new", label: "建立草稿", text: "申請人選擇已發行的 Service BOM，並從該版次加入零件列。", href: "/tickets/new?type=swap", icon: "plus", lane: "main", allow: createSwap },
      { id: "swap-submit", label: "送出", text: "建立者把自己的 Draft 送出。", href: "/tickets?type=swap&status=draft", icon: "send", lane: "main", allow: createSwap },
      { id: "swap-review", label: "指派審查", text: "服務營運把 Submitted 或 Awaiting information 的換件指派為 In review。", href: "/tickets?type=swap&status=submitted", icon: "users", lane: "main", allow: (role, user) => ops(role, user, "swap") },
      { id: "swap-await", label: "要求補件", text: "服務營運把 In review 的換件改為 Awaiting information。", href: "/tickets?type=swap&status=in_review", icon: "message", lane: "up", allow: (role, user) => ops(role, user, "swap") },
      { id: "swap-approve", label: "核准", text: "核准者在額度與幣別內核准。建立者不能核准自己的換件。", href: "/tickets?type=swap&status=in_review", icon: "check", lane: "mid", allow: approveSwap },
      { id: "swap-reject", label: "拒絕", text: "核准者拒絕後，換件成為 Resolved。", href: "/tickets?type=swap&status=in_review", icon: "x", lane: "down", allow: approveSwap },
      { id: "swap-ship", label: "出貨", text: "零件與物流履行已核准的更換。", href: "/tickets?type=swap&status=approved", icon: "package", lane: "mid", allow: (role, user) => role === "R7" && editSwap(role, user) },
      { id: "swap-close", label: "結案", text: "服務營運把 Resolved 的換件結案。", href: "/tickets?type=swap&status=resolved", icon: "archive", lane: "mid", allow: (role, user) => ops(role, user, "swap") },
    ],
  },
  {
    id: "parts",
    label: "查閱零件庫存",
    steps: [{ id: "parts-list", label: "列表", text: "Spare Part Management 顯示庫存、可用別與地點。", href: "/parts", icon: "package", lane: "main", allow: (role, user) => can(role, "parts", "view", user) }],
  },
  {
    id: "docs",
    label: "發布技術文件",
    steps: [{ id: "docs-list", label: "列表", text: "打開一份文件後可發布或撤回。狀態只留在該次畫面。", href: "/docs", icon: "file", lane: "main", allow: (role, user) => can(role, "docs", "view", user) }],
  },
  {
    id: "firmware",
    label: "發布韌體",
    steps: [{ id: "firmware-list", label: "列表", text: "Draft 只給可編輯韌體的角色。發布與撤回留在該次畫面。", href: "/firmware", icon: "cpu", lane: "main", allow: (role, user) => can(role, "firmware", "view", user) }],
  },
  {
    id: "admin",
    label: "管理使用者",
    steps: [{ id: "users-list", label: "使用者", text: "調整角色、主要角色與核准額度。角色矩陣在 Roles。", href: "/admin/users", icon: "admin", lane: "main", allow: (role, user) => can(role, "admin", "view", user) }],
  },
];

export function stepOpen(step: FlowStep, role: RoleId | null, user: PortalUser | null): boolean {
  if (step.decision || !role || !user) return false;
  if (role === "R9") return true;
  return step.allow(role, user);
}

export function processOpen(process: FlowProcess, role: RoleId | null, user: PortalUser | null): boolean {
  return process.steps.some((step) => stepOpen(step, role, user));
}

export function stepMatches(href: string, pathname: string, search: string): boolean {
  const target = new URL(href, "http://localhost");
  if (target.pathname !== pathname) return false;
  const current = new URLSearchParams(search);
  for (const [key, value] of target.searchParams) {
    if (current.get(key) !== value) return false;
  }
  return true;
}

export function findStep(processId: string, stepId: string): { process: FlowProcess; step: FlowStep } | null {
  const process = FLOW.find((item) => item.id === processId);
  const step = process?.steps.find((item) => item.id === stepId);
  if (!process || !step) return null;
  return { process, step };
}

const FLOW_KEY = "gsp-flow-step";

export function readFlowPointer(): string | null {
  return sessionStorage.getItem(FLOW_KEY);
}

export function writeFlowPointer(value: string | null): void {
  if (value) sessionStorage.setItem(FLOW_KEY, value);
  else sessionStorage.removeItem(FLOW_KEY);
}
