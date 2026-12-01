import { Plus } from "lucide-react";
import { useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { TopbarSlot } from "../components/AppShell";
import { Button } from "../components/Button";
import type { Column } from "../components/DataTable";
import { DataTable } from "../components/DataTable";
import { SearchField } from "../components/Fields";
import { StatusTag } from "../components/StatusTag";
import { can, canAccess } from "../data/access";
import { formatDateTime } from "../data/format";
import { workOrderStatusLabel, workOrderStatusTone } from "../data/labels";
import { useSession } from "../data/session";
import type { TicketRecord, TicketType } from "../data/ticketCatalog";
import { NotAuthorizedPage } from "./SystemPages";
import { useTickets } from "../data/ticketCatalog";
import type { WorkOrderStatus } from "../data/workOrders";

const STATUSES: WorkOrderStatus[] = [
  "draft",
  "submitted",
  "in_review",
  "awaiting_information",
  "approved",
  "in_fulfillment",
  "resolved",
  "closed",
  "cancelled",
];

function parseType(value: string | null): TicketType | "" {
  return value === "claim" || value === "swap" ? value : "";
}

export function TicketListPage() {
  const navigate = useNavigate();
  const { role, user } = useSession();
  const { records } = useTickets();
  const [params, setParams] = useSearchParams();
  const type = parseType(params.get("type"));
  const query = params.get("q") ?? "";
  const status = STATUSES.includes(params.get("status") as WorkOrderStatus) ? (params.get("status") as WorkOrderStatus) : "";

  function update(next: { type?: TicketType | ""; q?: string; status?: WorkOrderStatus | "" }) {
    const paramsNext = new URLSearchParams(params);
    const typeValue = next.type === undefined ? type : next.type;
    const queryValue = next.q === undefined ? query : next.q;
    const statusValue = next.status === undefined ? status : next.status;
    if (typeValue) paramsNext.set("type", typeValue);
    else paramsNext.delete("type");
    if (queryValue) paramsNext.set("q", queryValue);
    else paramsNext.delete("q");
    if (statusValue) paramsNext.set("status", statusValue);
    else paramsNext.delete("status");
    setParams(paramsNext, { replace: true });
  }

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return records
      .filter((record) => (type ? record.type === type : true))
      .filter((record) => (status ? record.status === status : true))
      .filter((record) => (role === "R1" ? record.createdBy === user?.id : true))
      .filter(() => (type === "claim" ? canAccess(role, "claim", user) : type === "swap" ? canAccess(role, "swap", user) : canAccess(role, "claim", user) || canAccess(role, "swap", user)))
      .filter((record) => !needle || [record.id, record.product, record.assembly, record.request, record.dealer, record.serialNumber].join(" ").toLowerCase().includes(needle))
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
  }, [query, records, role, status, type]);

  const columns = useMemo<Column<TicketRecord>[]>(
    () => [
      {
        id: "id",
        header: "Ticket ID",
        width: "150px",
        render: (row) => (
          <Link className="id-link" to={`/tickets/${row.id}`} state={{ from: `?${params.toString()}` }} onClick={(event) => event.stopPropagation()}>
            {row.id}
          </Link>
        ),
      },
      { id: "type", header: "Type", width: "120px", render: (row) => (row.type === "claim" ? "Quality Claim" : "Spare part swap") },
      { id: "subject", header: "Product or Assembly", render: (row) => row.product || row.assembly },
      {
        id: "status",
        header: "Status",
        width: "176px",
        render: (row) => <StatusTag tone={workOrderStatusTone(row.status)}>{workOrderStatusLabel(row.status)}</StatusTag>,
      },
      { id: "dealer", header: "Dealer", width: "150px", render: (row) => row.dealer },
      { id: "updated", header: "Last Update", width: "156px", render: (row) => formatDateTime(row.updatedAt) },
    ],
    [params],
  );

  if (type === "claim" && !canAccess(role, "claim", user)) return <NotAuthorizedPage />;
  if (type === "swap" && !canAccess(role, "swap", user)) return <NotAuthorizedPage />;

  return (
    <div className="page">
      <TopbarSlot>
        <SearchField label="product, dealer, or ticket." value={query} onValueChange={(value) => update({ q: value })} />
        <label className="field status-filter">
          <span className="field-label">Status</span>
          <select className="control" value={status} onChange={(event) => update({ status: event.target.value as WorkOrderStatus | "" })}>
            <option value="">All</option>
            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {workOrderStatusLabel(item)}
              </option>
            ))}
          </select>
        </label>
        {type !== "swap" && can(role, "claim", "create", user) ? (
          <Button variant="primary" icon={<Plus size={16} />} onClick={() => navigate("/tickets/new?type=claim")}>
            New Ticket with Claim
          </Button>
        ) : null}
        {type !== "claim" && can(role, "swap", "create", user) ? (
          <Button variant={type === "swap" ? "primary" : "secondary"} icon={<Plus size={16} />} onClick={() => navigate("/tickets/new?type=swap")}>
            New Ticket with Swap
          </Button>
        ) : null}
      </TopbarSlot>
      <DataTable
        caption="Service Tickets"
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        empty="No matching Service Ticket"
        onRowClick={(row) => navigate(`/tickets/${row.id}`, { state: { from: `?${params.toString()}` } })}
      />
    </div>
  );
}
