import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { AskThis } from "../components/AskThis";
import { TopbarSlot } from "../components/AppShell";
import { Button } from "../components/Button";
import { Tabs } from "../components/Tabs";
import { StatusTag } from "../components/StatusTag";
import { formatDateTime } from "../data/format";
import { decisionLabel, decisionTone, workOrderStatusLabel, workOrderStatusTone } from "../data/labels";
import { canAccess, ticketBlock, ticketVisible } from "../data/access";
import { useSession } from "../data/session";
import { NotAuthorizedPage } from "./SystemPages";
import { possibleDuplicateIds, useTickets } from "../data/ticketCatalog";
import { useParts } from "../data/partCatalog";

const SWAP_TABS = [
  { id: "replacement", label: "Replacement" },
  { id: "availability", label: "Availability" },
  { id: "shipment", label: "Shipment" },
  { id: "return", label: "Return" },
];

const CLAIM_TABS = [
  { id: "investigation", label: "Investigation" },
  { id: "credit", label: "Credit" },
  { id: "return", label: "Return" },
];

export function TicketDetailPage() {
  const { ticketId = "" } = useParams();
  const { role, user, name } = useSession();
  const { records, runAction } = useTickets();
  const { records: parts } = useParts();
  const record = records.find((item) => item.id === ticketId);
  const [tab, setTab] = useState(record?.type === "claim" ? "investigation" : "replacement");
  const [action, setAction] = useState("");
  const [reason, setReason] = useState("");
  const [assignee, setAssignee] = useState("Mars Lin");
  const [quantity, setQuantity] = useState("1");
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (action && !dialog.open) dialog.showModal();
    if (!action && dialog.open) dialog.close();
  }, [action]);

  if (record && !canAccess(role, record.type === "claim" ? "claim" : "swap", user)) return <NotAuthorizedPage />;
  if (record && role === "R1" && record.createdBy !== user?.id) return <NotAuthorizedPage />;

  if (!record) {
    return (
      <div className="empty-page">
        <p>Service Ticket not found</p>
        <Link to="/tickets">Back to list</Link>
      </div>
    );
  }

  const tabs = record.type === "claim" ? CLAIM_TABS : SWAP_TABS;
  const duplicates = possibleDuplicateIds(record, records);
  const actions = [
    { id: "submit", label: "Submit", when: record.status === "draft" },
    { id: "review", label: "Assign for review", when: record.status === "submitted" || record.status === "awaiting_information" },
    { id: "await", label: "Await information", when: record.status === "in_review" },
    { id: "approve", label: "Approve", when: record.status === "in_review" },
    { id: "reject", label: "Reject", when: record.status === "in_review" },
    { id: "fulfill", label: record.type === "swap" ? "Fulfill replacement" : "Post credit", when: record.status === "approved" },
    { id: "evidence", label: record.type === "swap" ? "Replacement delivered" : "Credit posted", when: record.status === "in_fulfillment" },
    { id: "close", label: "Close", when: record.status === "resolved" },
    { id: "cancel", label: "Cancel", when: ["draft", "submitted", "in_review", "awaiting_information"].includes(record.status) },
    { id: "reassign", label: "Reassign", when: !["resolved", "closed", "cancelled", "draft"].includes(record.status) },
    { id: "reopen", label: "Reopen", when: record.status === "resolved" || record.status === "closed" },
    { id: "change_qty", label: "Change approved quantity or amount", when: record.status === "approved" || record.status === "in_fulfillment" },
  ]
    .filter((item) => item.when && ticketVisible(user, role, record, item.id))
    .map((item) => ({ ...item, reason: ticketBlock(user, role, record, item.id) }));
  const needsReason = ["reject", "cancel", "reopen", "reassign", "change_qty"].includes(action);

  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (needsReason && !reason.trim()) {
      setError("Reason is required.");
      return;
    }
    const saved = runAction(record!.id, action, { reason, assignee, quantity: Number(quantity) }, name);
    if (!saved) {
      setError("Reason is required.");
      return;
    }
    setAction("");
    setReason("");
    setError("");
  }

  return (
    <div className="page">
      <TopbarSlot>
        <AskThis id={record.id} />
      </TopbarSlot>
      <div className="detail">
        <div className="detail-title">
          <h1>{record.product || record.assembly || record.id}</h1>
          <StatusTag tone={workOrderStatusTone(record.status)}>{workOrderStatusLabel(record.status)}</StatusTag>
        </div>
        <p className="detail-assembly">{record.type === "claim" ? "Quality Claim" : "Spare part swap"}</p>
        <dl className="meta-grid">
          <div>
            <dt>Ticket ID</dt>
            <dd>{record.id}</dd>
          </div>
          <div>
            <dt>Dealer</dt>
            <dd>{record.dealer}</dd>
          </div>
          <div>
            <dt>Applicant</dt>
            <dd>{record.applicant}</dd>
          </div>
          <div>
            <dt>Owner</dt>
            <dd>{record.owner}</dd>
          </div>
          <div>
            <dt>Serial number</dt>
            <dd>{record.serialNumber || "—"}</dd>
          </div>
          <div>
            <dt>Service BOM</dt>
            <dd>
              {record.bomId ? (
                <Link to={`/bom/${record.bomId}`}>
                  {record.bomId} {record.bomRevision}
                </Link>
              ) : (
                "—"
              )}
            </dd>
          </div>
          <div className="meta-span">
            <dt>Request</dt>
            <dd>{record.request}</dd>
          </div>
        </dl>
        <div className="page-actions">
          {actions.map((item) => (
            <Button key={item.id} variant="secondary" disabled={Boolean(item.reason)} onClick={() => { setAction(item.id); setError(""); }}>
              {item.label}
            </Button>
          ))}
        </div>
        {actions.filter((item) => item.reason).map((item) => (
          <p key={item.id} className="action-note">
            {item.label}: {item.reason}
          </p>
        ))}
        <Tabs label="Ticket sections" items={tabs} value={tabs.some((item) => item.id === tab) ? tab : tabs[0].id} onChange={setTab} />
        <section className="record-card">
          {tab === "replacement" ? (
            <ul className="linked-list">
              {record.lines.map((line) => (
                <li key={line.partId || line.description}>
                  {line.partId ? <Link to={`/parts/${line.partId}`}>{line.partId}</Link> : <span>{line.description}</span>}
                  <span>{line.description}</span>
                  <span>
                    {line.quantity} {line.unit}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          {tab === "availability" ? <p>{record.availability}</p> : null}
          {tab === "shipment" ? <p>{record.shipment || "No shipment reference"}</p> : null}
          {tab === "return" ? <p>{record.type === "swap" ? "Return the failed part when the shipment requires it." : "A physical return is not required for every claim."}</p> : null}
          {tab === "investigation" ? <p>{record.investigation || record.request}</p> : null}
          {tab === "credit" ? <p>{record.creditReference ? `Credit reference ${record.creditReference}` : "No credit reference"}</p> : null}
        </section>
        {duplicates.length > 0 ? (
          <>
            <h2 className="section-title">Possible duplicate</h2>
            <ul className="linked-list">
              {duplicates.map((id) => (
                <li key={id}>
                  <Link to={`/tickets/${id}`}>{id}</Link>
                  <StatusTag tone={workOrderStatusTone(records.find((item) => item.id === id)?.status ?? "draft")}>
                    {workOrderStatusLabel(records.find((item) => item.id === id)?.status ?? "draft")}
                  </StatusTag>
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {record.relatedIds.length > 0 ? (
          <>
            <h2 className="section-title">Related tickets</h2>
            <ul className="linked-list">
              {record.relatedIds.map((id) => (
                <li key={id}>
                  <Link to={`/tickets/${id}`}>{id}</Link>
                </li>
              ))}
            </ul>
          </>
        ) : null}
        <h2 className="section-title">Decision</h2>
        <ul className="linked-list">
          {record.lines.filter((line) => line.decision).length === 0 ? <li>None</li> : null}
          {record.lines
            .filter((line) => line.decision)
            .map((line) => (
              <li key={`${line.partId}-${line.decision}`}>
                <span>{line.partId || line.description}</span>
                <StatusTag tone={decisionTone(line.decision!)}>{decisionLabel(line.decision!)}</StatusTag>
                <span>{line.decisionQuantity}</span>
                <span>{line.decisionReason}</span>
              </li>
            ))}
        </ul>
        <h2 className="section-title">Fulfillment</h2>
        <ul className="linked-list">
          {record.fulfillment.length === 0 ? <li>None</li> : null}
          {record.fulfillment.map((item) => (
            <li key={`${item.at}-${item.evidence}`}>
              <strong>{item.evidence}</strong>
              <span>{item.actor}</span>
              <time dateTime={item.at}>{formatDateTime(item.at)}</time>
            </li>
          ))}
        </ul>
        {record.lines.some((line) => line.partId) ? (
          <p>
            {record.lines
              .filter((line) => line.partId && parts.some((part) => part.partId === line.partId))
              .map((line) => (
                <Link key={line.partId} to={`/parts/${line.partId}`}>
                  {line.partId}
                </Link>
              ))}
          </p>
        ) : null}
        <h2 className="section-title">Status history</h2>
        <ol className="audit-list">
          {[...record.statusHistory].reverse().map((item) => (
            <li key={`${item.at}-${item.change}`} className="audit-item">
              <span className="audit-dot" aria-hidden="true" />
              <time className="audit-time" dateTime={item.at}>
                {formatDateTime(item.at)}
              </time>
              <span className="audit-actor">{item.actor}</span>
              <span className="status-change">
                <StatusTag tone={workOrderStatusTone(item.status)}>{workOrderStatusLabel(item.status)}</StatusTag>
                <span>
                  {item.change}
                  {item.reason ? ` — ${item.reason}` : ""}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <dialog
        ref={dialogRef}
        className="audit-dialog"
        onClose={() => setAction("")}
      >
          <form onSubmit={confirm}>
            <div className="audit-dialog-head">
              <h2>{actions.find((item) => item.id === action)?.label}</h2>
              <button type="button" className="icon-btn" aria-label="Close" onClick={() => setAction("")}>
                ×
              </button>
            </div>
            <div className="dialog-body">
              {action === "reassign" ? (
                <label className="field">
                  <span className="field-label">Owner</span>
                  <input className="control" value={assignee} onChange={(event) => setAssignee(event.target.value)} />
                </label>
              ) : null}
              {action === "change_qty" ? (
                <label className="field">
                  <span className="field-label">Quantity</span>
                  <input className="control" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
                </label>
              ) : null}
              {needsReason ? (
                <label className="field">
                  <span className="field-label">Reason</span>
                  <input className="control" value={reason} onChange={(event) => setReason(event.target.value)} />
                </label>
              ) : null}
              {error ? <p className="form-errors">{error}</p> : null}
              <Button type="submit">Confirm</Button>
            </div>
          </form>
      </dialog>
    </div>
  );
}
