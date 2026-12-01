import type { PortalRole } from "./session";

export type ModuleId = "bom" | "bomWrite" | "tickets" | "claim" | "swap" | "parts" | "docs" | "firmware";

const ALL: PortalRole[] = [
  "Service Operations",
  "Engineering / BOM owner",
  "Quality",
  "Finance",
  "Parts and Logistics",
  "Content owners",
  "Administrators",
];

const ACCESS: Record<ModuleId, PortalRole[]> = {
  bom: ALL,
  bomWrite: ["Engineering / BOM owner", "Administrators"],
  tickets: ["Service Operations", "Engineering / BOM owner", "Quality", "Finance", "Parts and Logistics", "Administrators"],
  claim: ["Service Operations", "Engineering / BOM owner", "Quality", "Finance", "Administrators"],
  swap: ["Service Operations", "Engineering / BOM owner", "Parts and Logistics", "Administrators"],
  parts: ["Service Operations", "Engineering / BOM owner", "Quality", "Parts and Logistics", "Administrators"],
  docs: ["Service Operations", "Engineering / BOM owner", "Quality", "Parts and Logistics", "Content owners", "Administrators"],
  firmware: ["Service Operations", "Engineering / BOM owner", "Quality", "Parts and Logistics", "Content owners", "Administrators"],
};

export function canAccess(role: PortalRole | null, moduleId: ModuleId): boolean {
  if (!role) return false;
  return ACCESS[moduleId].includes(role);
}

export function homeFor(role: PortalRole): string {
  if (canAccess(role, "bom")) return "/bom";
  if (canAccess(role, "tickets")) return "/tickets";
  if (canAccess(role, "parts")) return "/parts";
  if (canAccess(role, "docs")) return "/docs";
  if (canAccess(role, "firmware")) return "/firmware";
  return "/not-authorized";
}
