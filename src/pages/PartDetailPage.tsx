import { Link, useParams } from "react-router-dom";
import { AskThis } from "../components/AskThis";
import { TopbarSlot } from "../components/AppShell";
import { StatusTag } from "../components/StatusTag";
import { useBomCatalog } from "../data/bomCatalog";
import { formatDateTime } from "../data/format";
import { serviceabilityLabel, serviceabilityTone } from "../data/labels";
import { useParts } from "../data/partCatalog";
import { useTickets } from "../data/ticketCatalog";

export function PartDetailPage() {
  const { partId = "" } = useParams();
  const { records } = useParts();
  const { records: boms } = useBomCatalog();
  const { records: tickets } = useTickets();
  const record = records.find((item) => item.partId === partId);
  const relatedBoms = boms.filter((item) => item.lines.some((line) => line.partId === partId));
  const relatedSwaps = tickets.filter((item) => item.type === "swap" && item.lines.some((line) => line.partId === partId));

  if (!record) {
    return (
      <div className="empty-page">
        <p>Spare part not found</p>
        <Link to="/parts">Back to list</Link>
      </div>
    );
  }

  return (
    <div className="page">
      <TopbarSlot>
        <AskThis id={record.partId} />
      </TopbarSlot>
      <div className="detail">
        <div>
          <div className="detail-title">
            <h1>{record.description}</h1>
            <StatusTag tone={serviceabilityTone(record.serviceability)}>{serviceabilityLabel(record.serviceability)}</StatusTag>
          </div>
          <dl className="meta-grid">
            <div>
              <dt>Part ID</dt>
              <dd>{record.partId}</dd>
            </div>
            <div>
              <dt>Quantity</dt>
              <dd>
                {record.quantity} {record.unit}
              </dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{record.location}</dd>
            </div>
            <div>
              <dt>Owner</dt>
              <dd>{record.owner}</dd>
            </div>
            <div>
              <dt>Last updated</dt>
              <dd>{formatDateTime(record.updatedAt)}</dd>
            </div>
          </dl>
          <h2 className="section-title">Service BOM</h2>
          <ul className="linked-list">
            {relatedBoms.length === 0 ? <li>None</li> : null}
            {relatedBoms.map((item) => (
              <li key={item.id}>
                <Link to={`/bom/${item.id}`}>
                  {item.id} {item.revision}
                </Link>
              </li>
            ))}
          </ul>
          <h2 className="section-title">Spare part swap</h2>
          <ul className="linked-list">
            {relatedSwaps.length === 0 ? <li>None</li> : null}
            {relatedSwaps.map((item) => (
              <li key={item.id}>
                <Link to={`/tickets/${item.id}`}>{item.id}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
