import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AskThis } from "../components/AskThis";
import { TopbarSlot } from "../components/AppShell";
import { Button } from "../components/Button";
import { SearchField } from "../components/Fields";
import { StatusTag } from "../components/StatusTag";
import { can } from "../data/access";
import { firmwareVersions } from "../data/firmware";
import { useSession } from "../data/session";

export function FirmwareListPage() {
  const { role, user } = useSession();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return firmwareVersions.filter((record) => {
      if (record.status !== "Released" && !can(role, "firmware", "edit", user) && role !== "R9") return false;
      return !needle || [record.id, record.product, record.hardware, record.version, record.status, record.channel].join(" ").toLowerCase().includes(needle);
    });
  }, [query, role, user]);
  return (
    <div className="page">
      <div className="list-toolbar">
        <SearchField
          label="product, hardware, or version."
          value={query}
          onValueChange={(value) => {
            const next = new URLSearchParams(params);
            if (value) next.set("q", value);
            else next.delete("q");
            setParams(next, { replace: true });
          }}
        />
      </div>
      <ul className="record-list">
        {rows.map((record) => (
          <li key={record.id}>
            <Link to={`/firmware/${record.id}`}>{record.id}</Link>
            <span>{record.product}</span>
            <span>{record.hardware}</span>
            <span>{record.version}</span>
            <StatusTag tone={record.status === "Released" ? "approved" : "draft"}>{record.status}</StatusTag>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FirmwareDetailPage() {
  const { versionId = "" } = useParams();
  const { role, user } = useSession();
  const record = firmwareVersions.find((item) => item.id === versionId);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(record?.status ?? "Draft");
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  if (!record || (record.status !== "Released" && !can(role, "firmware", "edit", user) && role !== "R9")) {
    return (
      <div className="empty-page">
        <p>Firmware version not found</p>
        <Link to="/firmware">Back to list</Link>
      </div>
    );
  }
  const allowed = can(role, "firmware", "view", user) && status === "Released";
  return (
    <div className="page">
      <TopbarSlot>
        <AskThis id={record.id} />
        {can(role, "firmware", "publish", user) ? (
          <Button variant="secondary" onClick={() => setStatus(status === "Released" ? "Draft" : "Released")}>
            {status === "Released" ? "Withdraw" : "Publish"}
          </Button>
        ) : null}
        <Button onClick={() => setOpen(true)}>Download</Button>
      </TopbarSlot>
      <div className="detail">
        <div className="detail-title">
          <h1>
            {record.product} {record.version}
          </h1>
          <StatusTag tone={status === "Released" ? "approved" : "draft"}>{status}</StatusTag>
        </div>
        <dl className="meta-grid">
          <div>
            <dt>Version ID</dt>
            <dd>{record.id}</dd>
          </div>
          <div>
            <dt>Hardware</dt>
            <dd>{record.hardware}</dd>
          </div>
          <div>
            <dt>Channel</dt>
            <dd>{record.channel}</dd>
          </div>
        </dl>
        <p>{record.notes}</p>
      </div>
      <dialog ref={dialogRef} className="audit-dialog" onClose={() => setOpen(false)}>
          <div className="audit-dialog-head">
            <h2>Download</h2>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => setOpen(false)}>
              ×
            </button>
          </div>
          <div className="dialog-body">
            {allowed ? (
              <p>
                {record.id} {record.version} is authorized for {role}.
              </p>
            ) : (
              <p>Not authorized</p>
            )}
            <Button disabled={!allowed} onClick={() => setOpen(false)}>
              Download
            </Button>
          </div>
      </dialog>
    </div>
  );
}
