import { Link } from "react-router-dom";
import type { TicketAnswer as TicketAnswerResult } from "../data/ticketAi";
import { formatDateTime } from "../data/format";
import { workOrderStatusLabel, workOrderStatusTone } from "../data/labels";
import { StatusTag } from "./StatusTag";

export function TicketAnswer({ result }: { result: TicketAnswerResult }) {
  if (result.kind === "denied") return <p>不在你的範圍。</p>;
  if (result.kind === "refuse-action") return <p>助理不能核准折讓、不能改工單、不能出貨。</p>;
  return (
    <div>
      <p>{result.intro}</p>
      {result.rows.length > 0 ? (
        <ul className="ai-cites">
          {result.rows.map((row) => (
            <li key={row.id}>
              <Link to={`/tickets/${row.id}`}>{row.id}</Link>
              <span>{row.typeLabel}</span>
              <StatusTag tone={workOrderStatusTone(row.status)}>{workOrderStatusLabel(row.status)}</StatusTag>
              <span>{row.openItem}</span>
              <span>資料時間 {formatDateTime(row.updatedAt)}</span>
              {row.facts.map((fact) => (
                <span key={fact}>{fact}</span>
              ))}
            </li>
          ))}
        </ul>
      ) : null}
      {result.kind === "insufficient" ? <p>{result.note}</p> : null}
    </div>
  );
}
