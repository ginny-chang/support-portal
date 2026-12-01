import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { TopbarSlot } from "../components/AppShell";
import { Button } from "../components/Button";
import { SelectMenu } from "../components/SelectMenu";
import { can } from "../data/access";
import { useBomCatalog } from "../data/bomCatalog";
import { useSession } from "../data/session";
import { NotAuthorizedPage } from "./SystemPages";
import { useTickets } from "../data/ticketCatalog";
import type { TicketType } from "../data/ticketCatalog";

export function TicketCreatePage() {
  const [params] = useSearchParams();
  const type: TicketType = params.get("type") === "claim" ? "claim" : "swap";
  const navigate = useNavigate();
  const { name, role, user } = useSession();
  const { records } = useBomCatalog();
  const { addTicket } = useTickets();
  const [product, setProduct] = useState("");
  const [dealer, setDealer] = useState("");
  const [applicant, setApplicant] = useState("");
  const [request, setRequest] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [bomId, setBomId] = useState("");
  const [partId, setPartId] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const title = type === "claim" ? "New Ticket with Claim" : "New Ticket with Swap";
  const released = records.filter((record) => record.status === "released");
  if (!can(role, type === "claim" ? "claim" : "swap", "create", user)) return <NotAuthorizedPage />;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: string[] = [];
    if (!product.trim()) next.push("Product is required.");
    if (!dealer.trim()) next.push("Dealer is required.");
    if (!request.trim()) next.push("Description is required.");
    if (type === "swap" && !bomId) next.push("Service BOM is required.");
    if (type === "swap" && !partId.trim()) next.push("Part ID is required.");
    setErrors(next);
    if (next.length) return;
    const id = addTicket({ type, product, assembly: "", dealer, applicant, request, serialNumber, bomId, partId, owner: name, createdBy: user?.id ?? "" });
    navigate(`/tickets/${id}`);
  }

  return (
    <form className="page create" id="ticket-draft" onSubmit={submit}>
      <TopbarSlot>
        <Link className="btn btn-secondary" to={type === "claim" ? "/tickets?type=claim" : "/tickets?type=swap"}>
          Cancel
        </Link>
        <Button type="submit" form="ticket-draft">
          Save draft
        </Button>
      </TopbarSlot>
      <h1 className="section-title">{title}</h1>
      {errors.length > 0 ? (
        <ul className="form-errors" role="alert">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}
      <div className="create-grid">
        <label className="field">
          <span className="field-label">Product</span>
          <input className="control" value={product} onChange={(event) => setProduct(event.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">Dealer</span>
          <input className="control" value={dealer} onChange={(event) => setDealer(event.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">Applicant</span>
          <input className="control" value={applicant} onChange={(event) => setApplicant(event.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">Serial number</span>
          <input className="control" value={serialNumber} onChange={(event) => setSerialNumber(event.target.value)} />
        </label>
        {type === "swap" ? (
          <label className="field field-wide">
            <span className="field-label">Service BOM</span>
            <SelectMenu
              label="Service BOM"
              value={bomId}
              options={[{ value: "", label: "—" }, ...released.map((record) => ({ value: record.id, label: `${record.id} ${record.revision}` }))]}
              onChange={setBomId}
            />
          </label>
        ) : null}
        <label className="field">
          <span className="field-label">Part ID</span>
          <input className="control" value={partId} onChange={(event) => setPartId(event.target.value)} />
        </label>
        <label className="field field-wide">
          <span className="field-label">{type === "claim" ? "Fault description" : "Failure description"}</span>
          <input className="control" value={request} onChange={(event) => setRequest(event.target.value)} />
        </label>
      </div>
    </form>
  );
}
