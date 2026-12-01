import { ArrowLeft } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AiProvider } from "./AskThis";
import { AiBot, AiBotButton } from "./AiBotButton";
import { useBomCatalog } from "../data/bomCatalog";
import { can, canAccess, homeFor } from "../data/access";
import type { ModuleId } from "../data/access";
import { documents } from "../data/documents";
import { firmwareVersions } from "../data/firmware";
import { workOrderStatusLabel } from "../data/labels";
import { filterBoms, parseQuery } from "../data/query";
import { useParts } from "../data/partCatalog";
import { useSession } from "../data/session";
import { useTickets } from "../data/ticketCatalog";
import { Sidebar } from "./Sidebar";

const TopbarSlotContext = createContext<HTMLDivElement | null>(null);

export function TopbarSlot({ children }: { children: ReactNode }) {
  const slot = useContext(TopbarSlotContext);
  if (!slot) return null;
  return createPortal(children, slot);
}

function listFrom(state: unknown): string {
  if (state && typeof state === "object" && "from" in state && typeof state.from === "string") return state.from;
  return "";
}

function AiAnswer({ prompt, role }: { prompt: string; role: string | null }) {
  const { records: tickets } = useTickets();
  const { records: boms } = useBomCatalog();
  const { records: parts } = useParts();
  const ticket = tickets.find((item) => item.id === prompt);
  const bom = boms.find((item) => item.id === prompt);
  const part = parts.find((item) => item.partId === prompt);
  const document = documents.find((item) => item.id === prompt);
  const firmware = firmwareVersions.find((item) => item.id === prompt);
  if (ticket) {
    return (
      <p>
        {ticket.type === "claim" ? "Quality Claim" : "Spare part swap"} {ticket.id} is {workOrderStatusLabel(ticket.status)}
        {ticket.bomId ? `, Service BOM ${ticket.bomId} ${ticket.bomRevision}` : ""}.{" "}
        <Link to={`/tickets/${ticket.id}`}>{ticket.id}</Link>
        {role ? ` Read-only for ${role}.` : ""}
      </p>
    );
  }
  if (bom) {
    return (
      <p>
        Service BOM {bom.id} revision {bom.revision}. <Link to={`/bom/${bom.id}`}>{bom.id}</Link>
        {role ? ` Read-only for ${role}.` : ""}
      </p>
    );
  }
  if (part) {
    return (
      <p>
        {part.partId} on hand {part.quantity} {part.unit}. <Link to={`/parts/${part.partId}`}>{part.partId}</Link>
        {role ? ` Read-only for ${role}.` : ""}
      </p>
    );
  }
  if (document) {
    return (
      <p>
        {document.title} revision {document.revision}. <Link to={`/docs/${document.id}`}>{document.id}</Link>
        {role ? ` Read-only for ${role}.` : ""}
      </p>
    );
  }
  if (firmware) {
    return (
      <p>
        {firmware.product} {firmware.version}, {firmware.status}. <Link to={`/firmware/${firmware.id}`}>{firmware.id}</Link>
        {role ? ` Read-only for ${role}.` : ""}
      </p>
    );
  }
  return <p>{prompt ? `${prompt} is outside this role.` : "AI assistant"}</p>;
}

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, role } = useSession();
  const { records } = useBomCatalog();
  const { records: tickets } = useTickets();
  const { records: parts } = useParts();
  const [topbarSlot, setTopbarSlot] = useState<HTMLDivElement | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const path = location.pathname;
  const creatingBom = path === "/bom/new";
  const editMatch = path.match(/^\/bom\/([^/]+)\/edit$/);
  const bomDetail = path.startsWith("/bom/") && !creatingBom && !editMatch;
  const ticketDetail = /^\/tickets\/(?!new$)[^/]+$/.test(path);
  const partDetail = /^\/parts\/(?!new$)[^/]+$/.test(path);
  const docDetail = /^\/docs\/[^/]+$/.test(path);
  const firmwareDetail = /^\/firmware\/[^/]+$/.test(path);
  const onBomList = path === "/bom";
  const onTickets = path === "/tickets";
  const onParts = path === "/parts";
  const onDocs = path === "/docs";
  const onFirmware = path === "/firmware";
  const moduleId: ModuleId | null = creatingBom || editMatch
    ? "bomWrite"
    : path.startsWith("/bom")
      ? "bom"
      : path.startsWith("/tickets")
        ? "tickets"
        : path.startsWith("/parts")
          ? "parts"
          : path.startsWith("/docs")
            ? "docs"
            : path.startsWith("/firmware")
              ? "firmware"
              : path.startsWith("/admin")
                ? "admin"
                : null;
  const unknown = !moduleId && path !== "/" && path !== "/not-authorized";
  const denied = path === "/not-authorized" || Boolean(moduleId && !canAccess(role, moduleId, user));
  const title = unknown ? "Not found" : denied ? "Not authorized" : creatingBom
      ? "Create BOM"
      : editMatch
        ? "Update BOM"
        : path === "/tickets/new"
          ? "New Ticket"
          : onTickets
            ? "Service Tickets"
            : ticketDetail
              ? "Service Ticket"
              : onParts || partDetail
                ? "Spare Part Management"
                : onDocs
                  ? "Technical Documents"
                  : docDetail
                    ? "Technical Document"
                    : onFirmware
                      ? "Firmware Library"
                      : firmwareDetail
                        ? "Firmware"
                        : path.startsWith("/admin/roles")
                          ? "Roles"
                          : path.startsWith("/admin")
                            ? "Users"
                            : "Service BOM";
  const ticketQuery = new URLSearchParams(location.search);
  const ticketType = ticketQuery.get("type");
  const ticketStatus = ticketQuery.get("status");
  const ticketNeedle = (ticketQuery.get("q") ?? "").trim().toLowerCase();
  const visibleTickets = tickets.filter((record) => {
    if (ticketType === "claim" || ticketType === "swap") {
      if (record.type !== ticketType) return false;
    }
    if (!canAccess(role, record.type === "claim" ? "claim" : "swap", user)) return false;
    if (role === "R1" && record.createdBy !== user?.id) return false;
    if (ticketStatus && record.status !== ticketStatus) return false;
    if (ticketNeedle && ![record.id, record.product, record.assembly, record.request, record.dealer, record.serialNumber].join(" ").toLowerCase().includes(ticketNeedle)) return false;
    return true;
  });
  const count = unknown || denied
    ? null
    : onBomList
    ? filterBoms(records, parseQuery(new URLSearchParams(location.search))).length
    : onTickets
      ? visibleTickets.length
      : onParts
        ? parts.length
        : onDocs
          ? documents.length
          : onFirmware
            ? firmwareVersions.filter((item) => item.status === "Released" || can(role, "firmware", "edit", user) || role === "R9").length
            : null;
  const crumb = unknown || denied
    ? null
    : ticketDetail
    ? { to: `/tickets${listFrom(location.state)}`, label: "Service Tickets" }
    : partDetail
      ? { to: "/parts", label: "Spare Part Management" }
      : docDetail
        ? { to: "/docs", label: "Technical Documents" }
        : firmwareDetail
          ? { to: "/firmware", label: "Firmware Library" }
          : bomDetail
            ? { to: `/bom${listFrom(location.state)}`, label: "Service BOM" }
            : null;
  useEffect(() => {
    document.title = `${title} · Giant Support Portal`;
  }, [title]);

  useEffect(() => {
    if (!role || !user || !moduleId) return;
    if (!canAccess(role, moduleId, user)) navigate(homeFor(role, user), { replace: true });
  }, [moduleId, navigate, role, user]);

  return (
    <AiProvider ask={(prompt) => { setAiPrompt(prompt); setAiOpen(true); }}>
      <div className="app-frame">
        <TopbarSlotContext.Provider value={topbarSlot}>
          <div className="shell">
            <Sidebar />
            <div className="main">
              <header className="topbar">
                <div className="topbar-title">
                  {crumb ? (
                    <Link className="crumb crumb-parent" to={crumb.to}>
                      <ArrowLeft size={14} aria-hidden="true" />
                      {crumb.label}
                    </Link>
                  ) : (
                    <h1>{title}</h1>
                  )}
                  {count !== null ? <span className="title-count">{count}</span> : null}
                </div>
                <div className="topbar-cluster">
                  <div className="topbar-actions" ref={setTopbarSlot} />
                  <AiBotButton onClick={() => setAiOpen(true)} />
                </div>
              </header>
              <div className="content">
                <Outlet />
              </div>
            </div>
          </div>
          {aiOpen ? (
            <aside className="ai-panel" aria-label="AI assistant">
              <div className="audit-dialog-head">
                <h2>AI assistant</h2>
                <button type="button" className="icon-btn" aria-label="Close" onClick={() => setAiOpen(false)}>
                  ×
                </button>
              </div>
              {aiPrompt ? (
                <AiAnswer prompt={aiPrompt} role={role} />
              ) : (
                <div className="ai-greet">
                  <AiBot />
                  <p>Hello{user?.name ? `, ${user.name}` : ""}.</p>
                </div>
              )}
            </aside>
          ) : null}
        </TopbarSlotContext.Provider>
      </div>
    </AiProvider>
  );
}
