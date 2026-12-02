import { ArrowLeft } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AiProvider } from "./AskThis";
import { AiBot, AiBotButton } from "./AiBotButton";
import { Button } from "./Button";
import { StatusTag } from "./StatusTag";
import { useBomCatalog } from "../data/bomCatalog";
import { can, canAccess, homeFor } from "../data/access";
import type { ModuleId } from "../data/access";
import type { BomStatus } from "../data/bom";
import { documents } from "../data/documents";
import { firmwareVersions } from "../data/firmware";
import { formatDate } from "../data/format";
import { statusLabel, statusTone } from "../data/labels";
import { filterBoms, parseQuery } from "../data/query";
import { useParts } from "../data/partCatalog";
import { useSession } from "../data/session";
import { answerTicket, interpretTicket, ticketGuides } from "../data/ticketAi";
import { useTickets } from "../data/ticketCatalog";
import { FlowFab } from "./FlowFab";
import { Sidebar } from "./Sidebar";
import { TicketAnswer } from "./TicketAnswer";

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

const BOM_GUIDES = [
  { id: "status:released", label: "哪些是 Released？" },
  { id: "status:in_review", label: "哪些在 In review？" },
  { id: "status:draft", label: "哪些還是 Draft？" },
  { id: "product:TCR Advanced SL", label: "查 TCR Advanced SL" },
  { id: "effective:2026", label: "2026 生效的" },
  { id: "part:SP-FR-4418", label: "零件 SP-FR-4418 用在哪裡？" },
];

function bomGuides(path: string) {
  const detail = path.match(/^\/bom\/(?!new$)([^/]+)$/);
  if (!detail || path.endsWith("/edit")) return BOM_GUIDES;
  return [{ id: detail[1], label: "這張 Service BOM" }, ...BOM_GUIDES];
}

function BomGuide({ path, onAsk }: { path: string; onAsk: (prompt: string) => void }) {
  return (
    <div className="ai-guides">
      {bomGuides(path).map((item) => (
        <Button key={item.id} variant="secondary" onClick={() => onAsk(item.id)}>
          {item.label}
        </Button>
      ))}
    </div>
  );
}

function TicketGuide({ role, detailId, onAsk }: { role: Parameters<typeof ticketGuides>[0]; detailId?: string; onAsk: (prompt: string) => void }) {
  return (
    <div className="ai-guides">
      {ticketGuides(role, detailId).map((item) => (
        <Button key={item.id} variant="secondary" onClick={() => onAsk(item.id)}>
          {item.label}
        </Button>
      ))}
    </div>
  );
}

function AiAnswer({ prompt, role }: { prompt: string; role: string | null }) {
  const { user, role: currentRole } = useSession();
  const { records: tickets } = useTickets();
  const { records: boms } = useBomCatalog();
  const { records: parts } = useParts();
  if (prompt.startsWith("ticket:") || tickets.some((item) => item.id === prompt)) {
    const ticketPrompt = prompt.startsWith("ticket:") ? prompt : `ticket:gap:${prompt}`;
    return <TicketAnswer result={answerTicket(tickets, user, currentRole, ticketPrompt)} />;
  }
  if (prompt.startsWith("status:") || prompt.startsWith("product:") || prompt.startsWith("effective:") || prompt.startsWith("part:")) {
    const [kind, value] = [prompt.slice(0, prompt.indexOf(":")), prompt.slice(prompt.indexOf(":") + 1)];
    const matched = boms.filter((record) => {
      if (kind === "status") return record.status === (value as BomStatus);
      if (kind === "product") return record.product === value || record.assembly === value;
      if (kind === "effective") return record.effectiveDate?.startsWith(value) ?? false;
      return record.lines.some((line) => line.partId === value);
    });
    return (
      <div>
        <p>{matched.length} 筆</p>
        <ul className="linked-list">
          {matched.map((record) => (
            <li key={record.id}>
              <Link to={`/bom/${record.id}`}>{record.id}</Link>
              <span>{record.revision}</span>
              <StatusTag tone={statusTone(record.status)}>{statusLabel(record.status)}</StatusTag>
              <span>{record.effectiveDate ? formatDate(record.effectiveDate) : "—"}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  const bom = boms.find((item) => item.id === prompt);
  const part = parts.find((item) => item.partId === prompt);
  const document = documents.find((item) => item.id === prompt);
  const firmware = firmwareVersions.find((item) => item.id === prompt);
  if (bom) {
    return (
      <p>
        {bom.product || bom.assembly}，{bom.id} revision {bom.revision}，{statusLabel(bom.status)}
        {bom.effectiveDate ? `，生效 ${formatDate(bom.effectiveDate)}` : ""}。<Link to={`/bom/${bom.id}`}>{bom.id}</Link>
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
  if (prompt.startsWith("q:")) {
    const needle = prompt.slice(2).trim().toLowerCase();
    const matched = boms.filter((record) =>
      [record.id, record.product, record.assembly, record.revision, record.owner, ...record.lines.flatMap((line) => [line.partId, line.description])]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
    return (
      <div>
        <p>{matched.length} 筆</p>
        <ul className="linked-list">
          {matched.map((record) => (
            <li key={record.id}>
              <Link to={`/bom/${record.id}`}>{record.id}</Link>
              <span>{record.revision}</span>
              <StatusTag tone={statusTone(record.status)}>{statusLabel(record.status)}</StatusTag>
            </li>
          ))}
        </ul>
      </div>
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
  const [message, setMessage] = useState("");
  const [turns, setTurns] = useState<{ id: number; question: string; prompt: string }[]>([]);
  const path = location.pathname;
  const onBom = path === "/bom" || path.startsWith("/bom/");
  const creatingBom = path === "/bom/new";
  const showAi = !creatingBom;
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
    setTurns([]);
  }, [path, user?.id, role]);

  function ask(prompt: string, question = prompt) {
    setTurns((current) => [...current, { id: Date.now() + current.length, question, prompt }]);
    setAiOpen(true);
  }

  function interpret(text: string): string {
    const q = text.trim();
    const lower = q.toLowerCase();
    const detailId = ticketDetail ? path.split("/")[2] : undefined;
    const ticketQuestion = onTickets || ticketDetail || /(wo|qc)-sb-\d+|工單|折讓|換件|案件|忽略規則/i.test(q);
    if (ticketQuestion) return interpretTicket(q, detailId);
    const bomId = q.match(/bom-sb-\d+/i)?.[0]?.toUpperCase();
    if (bomId && records.some((item) => item.id === bomId)) return bomId;
    const partId = q.match(/sp-[a-z0-9-]+/i)?.[0]?.toUpperCase();
    if (partId) return `part:${partId}`;
    if (/in review|審查/.test(lower)) return "status:in_review";
    if (/released|已發行/.test(lower)) return "status:released";
    if (/\bdraft\b|草稿/.test(lower)) return "status:draft";
    if (/superseded|已取代/.test(lower)) return "status:superseded";
    if (/obsolete|停用/.test(lower)) return "status:obsolete";
    const year = q.match(/20\d{2}/)?.[0];
    if (year && (/生效|effective/.test(lower) || q === year)) return `effective:${year}`;
    const product = records.find((item) => item.product && lower.includes(item.product.toLowerCase()));
    if (product?.product) return `product:${product.product}`;
    const assembly = records.find((item) => item.assembly && lower.includes(item.assembly.toLowerCase()));
    if (assembly?.assembly) return `product:${assembly.assembly}`;
    const part = parts.find((item) => lower.includes(item.partId.toLowerCase()));
    if (part) return part.partId;
    return `q:${q}`;
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = message.trim();
    if (!text) return;
    ask(interpret(text), text);
    setMessage("");
  }

  useEffect(() => {
    if (!role || !user || !moduleId) return;
    if (!canAccess(role, moduleId, user)) navigate(homeFor(role, user), { replace: true });
  }, [moduleId, navigate, role, user]);

  useEffect(() => {
    if (creatingBom) setAiOpen(false);
  }, [creatingBom]);

  return (
    <AiProvider ask={(prompt: string, question?: string) => ask(prompt, question ?? prompt)}>
      <div className="app-frame">
        <TopbarSlotContext.Provider value={topbarSlot}>
          <div className={showAi && aiOpen ? "shell is-ai-open" : "shell"}>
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
                  {showAi ? <AiBotButton onClick={() => setAiOpen(true)} /> : null}
                </div>
              </header>
              <div className="workspace">
                <div className="content">
                  <Outlet />
                </div>
                <FlowFab />
                {showAi && aiOpen ? (
                  <aside className="ai-panel" aria-label="AI assistant">
                    <div className="audit-dialog-head">
                      <h2>AI assistant</h2>
                      <button type="button" className="icon-btn" aria-label="Close" onClick={() => setAiOpen(false)}>
                        ×
                      </button>
                    </div>
                    <div className="ai-thread">
                      <div className="ai-greet">
                        <AiBot />
                        <p>Hello{user?.name ? `, ${user.name}` : ""}.</p>
                      </div>
                      {turns.map((turn) => (
                        <div key={turn.id} className="ai-turn">
                          <p className="ai-question">{turn.question}</p>
                          <AiAnswer prompt={turn.prompt} role={role} />
                        </div>
                      ))}
                      {onBom ? <BomGuide path={path} onAsk={(id) => ask(id, bomGuides(path).find((item) => item.id === id)?.label ?? id)} /> : null}
                      {onTickets || ticketDetail ? (
                        <TicketGuide role={role} detailId={ticketDetail ? path.split("/")[2] : undefined} onAsk={(id) => ask(`ticket:${id}`, ticketGuides(role, ticketDetail ? path.split("/")[2] : undefined).find((item) => item.id === id)?.label ?? id)} />
                      ) : null}
                    </div>
                    <form className="ai-compose" onSubmit={send}>
                      <input className="control" aria-label="Message" value={message} onChange={(event) => setMessage(event.target.value)} />
                      <Button type="submit" disabled={!message.trim()}>
                        Send
                      </Button>
                    </form>
                  </aside>
                ) : null}
              </div>
            </div>
          </div>
        </TopbarSlotContext.Provider>
      </div>
    </AiProvider>
  );
}
