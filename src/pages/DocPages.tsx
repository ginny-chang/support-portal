import { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AskThis } from "../components/AskThis";
import { TopbarSlot } from "../components/AppShell";
import { Button } from "../components/Button";
import { SearchField } from "../components/Fields";
import { StatusTag } from "../components/StatusTag";
import { can } from "../data/access";
import { documents } from "../data/documents";
import { useSession } from "../data/session";
import { formatDate } from "../data/format";

export function DocListPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return documents.filter((record) =>
      !needle || [record.id, record.title, record.product, record.type, record.revision].join(" ").toLowerCase().includes(needle),
    );
  }, [query]);

  return (
    <div className="page">
      <div className="list-toolbar">
        <SearchField
          label="product, title, or type."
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
            <Link to={`/docs/${record.id}`}>{record.id}</Link>
            <span>{record.title}</span>
            <span>{record.revision}</span>
            <span>{record.product}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DocDetailPage() {
  const { docId = "" } = useParams();
  const { role, user } = useSession();
  const [status, setStatus] = useState<"Published" | "Withdrawn">("Published");
  const record = documents.find((item) => item.id === docId);
  if (!record) {
    return (
      <div className="empty-page">
        <p>Technical document not found</p>
        <Link to="/docs">Back to list</Link>
      </div>
    );
  }
  return (
    <div className="page">
      <TopbarSlot>
        <AskThis id={record.id} />
        {can(role, "docs", "publish", user) ? (
          <Button variant="secondary" onClick={() => setStatus(status === "Published" ? "Withdrawn" : "Published")}>
            {status === "Published" ? "Withdraw" : "Publish"}
          </Button>
        ) : null}
      </TopbarSlot>
      <div className="detail">
        <div className="detail-title">
          <h1>{record.title}</h1>
          <StatusTag tone={status === "Published" ? "approved" : "draft"}>{status}</StatusTag>
        </div>
        <dl className="meta-grid">
          <div>
            <dt>Document ID</dt>
            <dd>{record.id}</dd>
          </div>
          <div>
            <dt>Revision</dt>
            <dd>{record.revision}</dd>
          </div>
          <div>
            <dt>Type</dt>
            <dd>{record.type}</dd>
          </div>
          <div>
            <dt>Language</dt>
            <dd>{record.language}</dd>
          </div>
          <div>
            <dt>Effective date</dt>
            <dd>{formatDate(record.effectiveDate)}</dd>
          </div>
          <div>
            <dt>Product</dt>
            <dd>{record.product}</dd>
          </div>
          <div>
            <dt>Service BOM</dt>
            <dd>
              <Link to={`/bom/${record.bomId}`}>{record.bomId}</Link>
            </dd>
          </div>
        </dl>
        <p>{record.summary}</p>
      </div>
    </div>
  );
}
