import { Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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
  const claimOk = canAccess(role, "claim", user);
  const swapOk = canAccess(role, "swap", user);
  const canCreateClaim = can(role, "claim", "create", user);
  const canCreateSwap = can(role, "swap", "create", user);
  const preset = params.get("create");
  const [chooser, setChooser] = useState<TicketType | "ask" | null>(preset === "claim" || preset === "swap" ? preset : null);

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

  useEffect(() => {
    if (claimOk && !swapOk && type !== "claim") update({ type: "claim" });
    if (swapOk && !claimOk && type !== "swap") update({ type: "swap" });
  }, [claimOk, swapOk, type]);

  useEffect(() => {
    if (!params.get("create")) return;
    const next = new URLSearchParams(params);
    next.delete("create");
    setParams(next, { replace: true });
  }, [params, setParams]);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return records
      .filter((record) => (type ? record.type === type : true))
      .filter((record) => (status ? record.status === status : true))
      .filter((record) => (role === "R1" ? record.createdBy === user?.id : true))
      .filter(() => (type === "claim" ? canAccess(role, "claim", user) : type === "swap" ? canAccess(role, "swap", user) : canAccess(role, "claim", user) || canAccess(role, "swap", user)))
      .filter((record) => !needle || [record.id, record.product, record.assembly, record.request, record.dealer, record.serialNumber].join(" ").toLowerCase().includes(needle))
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
  }, [query, records, role, status, type, user]);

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
        {canCreateClaim || canCreateSwap ? (
          <Button variant="primary" icon={<Plus size={16} />} onClick={() => setChooser(canCreateClaim && canCreateSwap ? "ask" : canCreateClaim ? "claim" : "swap")}>
            Create Ticket
          </Button>
        ) : null}
      </TopbarSlot>
      <div className="list-toolbar">
        <SearchField label="product, dealer, or ticket." value={query} onValueChange={(value) => update({ q: value })} />
        <div className="type-segment" role="tablist" aria-label="Type">
          {claimOk && swapOk ? (
            <button type="button" className={type === "" ? "is-selected" : undefined} aria-selected={type === ""} onClick={() => update({ type: "" })}>
              全部
            </button>
          ) : null}
          {claimOk ? (
            <button type="button" className={type === "claim" ? "is-selected" : undefined} aria-selected={type === "claim"} onClick={() => update({ type: "claim" })}>
              Claim
            </button>
          ) : null}
          {swapOk ? (
            <button type="button" className={type === "swap" ? "is-selected" : undefined} aria-selected={type === "swap"} onClick={() => update({ type: "swap" })}>
              Swap
            </button>
          ) : null}
        </div>
        <label className="field status-filter">
          <span className="sr-only">Status</span>
          <select className="control" aria-label="Status" value={status} onChange={(event) => update({ status: event.target.value as WorkOrderStatus | "" })}>
            <option value="">All</option>
            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {workOrderStatusLabel(item)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <DataTable
        caption="Service Tickets"
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        empty="No matching Service Ticket"
        onRowClick={(row) => navigate(`/tickets/${row.id}`, { state: { from: `?${params.toString()}` } })}
      />
      {chooser && (canCreateClaim || canCreateSwap) ? (
        <div className="chooser-backdrop" onMouseDown={() => setChooser(null)}>
          <div className="chooser" role="dialog" aria-labelledby="create-ticket-title" onMouseDown={(event) => event.stopPropagation()}>
            <h2 id="create-ticket-title">Create Ticket</h2>
            {canCreateClaim ? (
              <button type="button" className={chooser === "claim" ? "choice is-selected" : "choice"} onClick={() => navigate("/tickets/new?type=claim")}>
                Quality Claim
                <small>Warranty, Quality, or Damage</small>
              </button>
            ) : null}
            {canCreateSwap ? (
              <button type="button" className={chooser === "swap" ? "choice is-selected" : "choice"} onClick={() => navigate("/tickets/new?type=swap")}>
                Spare part swap
                <small>Parts from a released Service BOM</small>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
