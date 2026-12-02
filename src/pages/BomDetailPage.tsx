import { X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AskThis } from "../components/AskThis";
import { TopbarSlot } from "../components/AppShell";
import { Button } from "../components/Button";
import type { BomLine, Supersession } from "../data/bom";
import { can, releaseBlock } from "../data/access";
import { useBomCatalog } from "../data/bomCatalog";
import { useSession } from "../data/session";
import { formatDate, formatDateTime } from "../data/format";
import { serviceabilityLabel, serviceabilityTone, statusLabel, statusTone } from "../data/labels";
import type { Column } from "../components/DataTable";
import { DataTable } from "../components/DataTable";
import { StatusTag } from "../components/StatusTag";

export function BomDetailPage() {
  const navigate = useNavigate();
  const { bomId = "" } = useParams();
  const { records, submitForReview, releaseBom, returnToDraft } = useBomCatalog();
  const { role, user, name } = useSession();
  const record = records.find((item) => item.id === bomId);
  const [panel, setPanel] = useState<"review" | "release" | "return" | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const auditRef = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [change, setChange] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const history = useMemo(() => (record ? [...record.audit].reverse() : []), [record]);

  useEffect(() => {
    const dialog = auditRef.current;
    if (!dialog) return;
    if (auditOpen && !dialog.open) dialog.showModal();
    if (!auditOpen && dialog.open) dialog.close();
  }, [auditOpen]);

  const lineColumns = useMemo<Column<BomLine>[]>(
    () => [
      { id: "level", header: "Level", width: "72px", render: (line) => line.level },
      {
        id: "part",
        header: "Part ID",
        width: "150px",
        render: (line) => <span className={line.obsolete ? "strike" : undefined}>{line.partId}</span>,
      },
      {
        id: "description",
        header: "Description",
        render: (line) => (
          <span className={line.level > 0 ? "indent-1" : undefined}>
            <span className={line.obsolete ? "strike" : undefined}>{line.description}</span>
          </span>
        ),
      },
      {
        id: "quantity",
        header: "Quantity",
        width: "80px",
        align: "right",
        render: (line) => line.quantity,
      },
      { id: "unit", header: "Unit", width: "72px", render: (line) => line.unit },
      {
        id: "parent",
        header: "Parent",
        width: "140px",
        render: (line) => line.parentPartId || "—",
      },
      {
        id: "serviceability",
        header: "Serviceability",
        width: "180px",
        render: (line) => (
          <span className="tag-row">
            <StatusTag tone={serviceabilityTone(line.serviceability)}>
              {serviceabilityLabel(line.serviceability)}
            </StatusTag>
            {line.obsolete ? <StatusTag tone="obsolete">Obsolete</StatusTag> : null}
          </span>
        ),
      },
    ],
    [],
  );

  const supersessionColumns = useMemo<Column<Supersession>[]>(
    () => [
      { id: "from", header: "Original part ID", render: (item) => item.fromPartId },
      { id: "to", header: "Superseding part ID", render: (item) => item.toPartId },
      { id: "relation", header: "Relation", width: "120px", render: (item) => item.relation },
      {
        id: "effective",
        header: "Effective Date",
        width: "124px",
        render: (item) => formatDate(item.effectiveDate),
      },
    ],
    [],
  );

  if (!record) {
    return (
      <div className="empty-page">
        <p>Service BOM not found</p>
        <Link to="/bom">Back to list</Link>
      </div>
    );
  }
  const bom = record;

  function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reason.trim()) return;
    submitForReview(bom.id, reason, name);
    setPanel(null);
    setReason("");
  }

  function submitRelease(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!effectiveDate || !change.trim() || (role !== "R9" && releaseBlock(name, bom.audit))) return;
    releaseBom(bom.id, { approver: name, effectiveDate, change });
    setPanel(null);
  }

  function submitReturn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reason.trim()) return;
    returnToDraft(bom.id, reason);
    setPanel(null);
    setReason("");
  }

  return (
    <div className="page">
      <TopbarSlot>
        <AskThis id={bom.id} />
        <Button variant="secondary" onClick={() => setAuditOpen(true)}>
          Audit history
        </Button>
        {can(role, "bom", "edit", user) ? (
          <Button variant="secondary" onClick={() => navigate(`/bom/${bom.id}/edit`)}>
            Update
          </Button>
        ) : null}
        {bom.status === "draft" && can(role, "bom", "edit", user) ? (
          <Button onClick={() => setPanel("review")}>Submit for review</Button>
        ) : null}
        {bom.status === "in_review" && can(role, "bom", "approve", user) ? (
          <Button disabled={role !== "R9" && Boolean(releaseBlock(name, bom.audit))} onClick={() => setPanel("release")}>
            Release
          </Button>
        ) : null}
        {bom.status === "in_review" && can(role, "bom", "approve", user) ? (
          <Button variant="secondary" onClick={() => setPanel("return")}>
            Return for revision
          </Button>
        ) : null}
      </TopbarSlot>
      {bom.status === "in_review" && role !== "R9" && releaseBlock(name, bom.audit) ? <p className="action-note">{releaseBlock(name, bom.audit)}</p> : null}
      {panel === "return" ? (
        <form className="action-panel" onSubmit={submitReturn}>
          <label className="field field-wide">
            <span className="field-label">Reason</span>
            <input className="control" value={reason} onChange={(event) => setReason(event.target.value)} />
          </label>
          <Button type="submit">Return for revision</Button>
        </form>
      ) : null}
      {panel === "review" ? (
        <form className="action-panel" onSubmit={submitReview}>
          <label className="field">
            <span className="field-label">Reason</span>
            <input className="control" value={reason} onChange={(event) => setReason(event.target.value)} />
          </label>
          <Button type="submit">Submit for review</Button>
        </form>
      ) : null}
      {panel === "release" ? (
        <form className="action-panel" onSubmit={submitRelease}>
          <label className="field">
            <span className="field-label">Effective date</span>
            <input className="control" type="date" value={effectiveDate} onChange={(event) => setEffectiveDate(event.target.value)} />
          </label>
          <label className="field field-wide">
            <span className="field-label">Change</span>
            <input className="control" value={change} onChange={(event) => setChange(event.target.value)} />
          </label>
          <Button type="submit">Release</Button>
        </form>
      ) : null}
      <div className="detail">
        <div>
          <div className="detail-title">
            <h1>{record.product || record.assembly}</h1>
            <StatusTag tone={statusTone(record.status)}>{statusLabel(record.status)}</StatusTag>
          </div>
          {record.product && record.assembly ? (
            <p className="detail-assembly">{record.assembly}</p>
          ) : (
            <p className="detail-assembly">{record.product ? "Product" : "Assembly"}</p>
          )}
          <dl className="meta-grid">
            <div>
              <dt>BOM ID</dt>
              <dd>{record.id}</dd>
            </div>
            <div>
              <dt>Revision</dt>
              <dd>{record.revision}</dd>
            </div>
            <div>
              <dt>Owner</dt>
              <dd>{record.owner}</dd>
            </div>
            <div>
              <dt>Effective date</dt>
              <dd>{formatDate(record.effectiveDate)}</dd>
            </div>
            <div>
              <dt>Last updated</dt>
              <dd>{formatDateTime(record.updatedAt)}</dd>
            </div>
            <div>
              <dt>Superseded by</dt>
              <dd>
                {record.supersededBy ? (
                  <Link to={`/bom/${record.supersededBy}`}>{record.supersededBy}</Link>
                ) : (
                  "—"
                )}
              </dd>
            </div>
          </dl>

          <h2 className="section-title">Applicability</h2>
          <section className="scope-card" aria-label="Applicability">
            <dl className="spec-grid">
              <div>
                <dt>Model</dt>
                <dd>{record.applicability.model}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{record.applicability.category}</dd>
              </div>
              <div>
                <dt>Model year</dt>
                <dd>{record.applicability.modelYears}</dd>
              </div>
              <div>
                <dt>Size</dt>
                <dd>{record.applicability.sizes}</dd>
              </div>
              <div>
                <dt>Market</dt>
                <dd>{record.applicability.market}</dd>
              </div>
            </dl>
          </section>

          <h2 className="section-title">Lines</h2>
          <DataTable
            caption="Lines"
            columns={lineColumns}
            rows={record.lines}
            rowKey={(line) => line.partId}
            rowClassName={(line) => (line.obsolete ? "is-obsolete" : undefined)}
            empty="None"
          />

          <h2 className="section-title">Substitutes / supersession</h2>
          <DataTable
            caption="Substitutes / supersession"
            columns={supersessionColumns}
            rows={record.supersessions}
            rowKey={(item) => `${item.fromPartId}-${item.toPartId}`}
            empty="None"
          />
        </div>
      </div>
      <dialog
        ref={auditRef}
        className="audit-dialog"
        aria-labelledby="audit-history-title"
        onClose={() => setAuditOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="audit-dialog-head">
          <h2 id="audit-history-title">Audit history</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={() => auditRef.current?.close()}>
            <X size={16} />
          </button>
        </div>
        <ol className="audit-list">
          {history.map((item, index) => (
            <li key={`${item.at}-${item.action}`} className={index === 0 ? "audit-item is-latest" : "audit-item"}>
              <span className="audit-dot" aria-hidden="true" />
              <time className="audit-time" dateTime={item.at}>
                {formatDateTime(item.at)}
              </time>
              <span className="audit-actor">{item.actor}</span>
              <span className="audit-action">{item.action}</span>
            </li>
          ))}
        </ol>
      </dialog>
    </div>
  );
}
