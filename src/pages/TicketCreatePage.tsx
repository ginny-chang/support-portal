import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { TopbarSlot } from "../components/AppShell";
import { Button } from "../components/Button";
import { SelectMenu } from "../components/SelectMenu";
import { can } from "../data/access";
import type { BomLine } from "../data/bom";
import { useBomCatalog } from "../data/bomCatalog";
import type { ClaimType } from "../data/claims";
import { useSession } from "../data/session";
import type { TicketLine, TicketType } from "../data/ticketCatalog";
import { useTickets } from "../data/ticketCatalog";
import { NotAuthorizedPage } from "./SystemPages";

const claimTypes: ClaimType[] = ["Warranty", "Quality", "Damage"];

function lineFromBom(source: BomLine): TicketLine {
  return {
    partId: source.partId,
    description: source.description,
    quantity: source.quantity,
    unit: source.unit,
    approvedQuantity: null,
    approvedAmount: null,
    decision: null,
    decisionQuantity: null,
    decisionReason: "",
  };
}

export function TicketCreatePage() {
  const [params] = useSearchParams();
  const type: TicketType = params.get("type") === "claim" ? "claim" : "swap";
  const navigate = useNavigate();
  const { name, role, user } = useSession();
  const { records } = useBomCatalog();
  const { addTicket } = useTickets();
  const [target, setTarget] = useState<"product" | "assembly">("product");
  const [subject, setSubject] = useState("");
  const [claimType, setClaimType] = useState<ClaimType>("Warranty");
  const [dealer, setDealer] = useState("");
  const [applicant, setApplicant] = useState("");
  const [request, setRequest] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [bomId, setBomId] = useState("");
  const [lines, setLines] = useState<TicketLine[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const title = type === "claim" ? "New Ticket with Claim" : "New Ticket with Swap";
  const released = records.filter((record) => record.status === "released");
  const bom = released.find((record) => record.id === bomId);
  const partSources = (bom?.lines ?? []).filter((line) => line.partId.trim() && !line.obsolete);
  const partOptions = partSources.map((line) => ({
    value: line.partId,
    label: line.description ? `${line.partId} ${line.description}` : line.partId,
  }));
  const allowedParts = new Set(partSources.map((line) => line.partId));

  if (!can(role, type === "claim" ? "claim" : "swap", "create", user)) return <NotAuthorizedPage />;

  function chooseBom(nextId: string) {
    setBomId(nextId);
    setLines([]);
  }

  function updateLine(index: number, partId: string) {
    const source = partSources.find((line) => line.partId === partId);
    if (!source || !allowedParts.has(partId)) return;
    setLines((current) => current.map((line, lineIndex) => (lineIndex === index ? lineFromBom(source) : line)));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: string[] = [];
    if (type === "claim") {
      if (!subject.trim()) next.push("Product or Assembly is required.");
      if (!dealer.trim()) next.push("Dealer is required.");
      if (!request.trim()) next.push("Description is required.");
    } else {
      if (!bom) next.push("Service BOM is required.");
      if (!serialNumber.trim()) next.push("Serial number is required.");
      if (!dealer.trim()) next.push("Dealer is required.");
      if (!request.trim()) next.push("Request is required.");
      if (lines.length === 0) next.push("At least one line is required.");
      const seen = new Set<string>();
      for (const line of lines) {
        if (!line.partId) next.push("Part ID is required.");
        else if (!allowedParts.has(line.partId)) next.push(`${line.partId} is not on this Service BOM.`);
        else if (seen.has(line.partId)) next.push(`Duplicate part ID ${line.partId}.`);
        seen.add(line.partId);
        if (!Number.isFinite(line.quantity) || line.quantity <= 0) next.push(`Quantity for ${line.partId || "a line"} must be a positive number.`);
      }
    }
    setErrors(next);
    if (next.length) return;
    const id = addTicket({
      type,
      product: type === "claim" ? (target === "product" ? subject.trim() : "") : bom?.product ?? "",
      assembly: type === "claim" ? (target === "assembly" ? subject.trim() : "") : bom?.assembly ?? "",
      claimType: type === "claim" ? claimType : "",
      dealer,
      applicant,
      request,
      serialNumber: type === "swap" ? serialNumber : "",
      bomId: type === "swap" ? bomId : "",
      partId: "",
      lines: type === "swap" ? lines.map((line) => ({ partId: line.partId, description: line.description, quantity: line.quantity, unit: line.unit })) : [],
      owner: name,
      createdBy: user?.id ?? "",
    });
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
      {type === "claim" ? (
        <div className="create-grid">
          <div className="field field-wide">
            <span className="field-label">Product or Assembly</span>
            <div className="target-row">
              <div className="segment" role="radiogroup" aria-label="Product or Assembly">
                <button type="button" role="radio" aria-checked={target === "product"} className={target === "product" ? "is-selected" : undefined} onClick={() => setTarget("product")}>
                  Product
                </button>
                <button type="button" role="radio" aria-checked={target === "assembly"} className={target === "assembly" ? "is-selected" : undefined} onClick={() => setTarget("assembly")}>
                  Assembly
                </button>
              </div>
              <input className="control" aria-label={target === "product" ? "Product" : "Assembly"} value={subject} onChange={(event) => setSubject(event.target.value)} />
            </div>
          </div>
          <label className="field">
            <span className="field-label">Type</span>
            <SelectMenu label="Type" value={claimType} options={claimTypes.map((item) => ({ value: item, label: item }))} onChange={(value) => setClaimType(value as ClaimType)} />
          </label>
          <label className="field">
            <span className="field-label">Status</span>
            <input className="control" value="Draft" readOnly />
          </label>
          <label className="field">
            <span className="field-label">Dealer</span>
            <input className="control" value={dealer} onChange={(event) => setDealer(event.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">Applicant</span>
            <input className="control" value={applicant} onChange={(event) => setApplicant(event.target.value)} />
          </label>
          <label className="field field-wide">
            <span className="field-label">Fault description</span>
            <input className="control" value={request} onChange={(event) => setRequest(event.target.value)} />
          </label>
        </div>
      ) : (
        <>
          <div className="create-grid">
            <label className="field field-wide">
              <span className="field-label">Service BOM</span>
              <SelectMenu
                label="Service BOM"
                value={bomId}
                options={[{ value: "", label: "—" }, ...released.map((record) => ({ value: record.id, label: `${record.product || record.assembly} · ${record.id} ${record.revision}` }))]}
                onChange={chooseBom}
              />
            </label>
            <label className="field">
              <span className="field-label">Product or Assembly</span>
              <input className="control" value={bom ? bom.product || bom.assembly : ""} readOnly />
            </label>
            <label className="field">
              <span className="field-label">Serial number</span>
              <input className="control" value={serialNumber} onChange={(event) => setSerialNumber(event.target.value)} />
            </label>
            <label className="field">
              <span className="field-label">Dealer</span>
              <input className="control" value={dealer} onChange={(event) => setDealer(event.target.value)} />
            </label>
            <label className="field">
              <span className="field-label">Status</span>
              <input className="control" value="Draft" readOnly />
            </label>
            <label className="field field-wide">
              <span className="field-label">Failure description</span>
              <input className="control" value={request} onChange={(event) => setRequest(event.target.value)} />
            </label>
          </div>
          <h2 className="section-title">Lines</h2>
          {lines.length > 0 ? (
            <div className="work-line-head">
              <span>Part ID</span>
              <span>Description</span>
              <span>Quantity</span>
              <span>Unit</span>
              <span />
            </div>
          ) : null}
          {lines.map((line, index) => (
            <div className="work-line-editor" key={`${line.partId}-${index}`}>
              <SelectMenu label="Part ID" value={line.partId} options={partOptions} onChange={(partId) => updateLine(index, partId)} />
              <input className="control" value={line.description} readOnly aria-label="Description" />
              <input
                className="control"
                type="number"
                min={1}
                aria-label="Quantity"
                value={line.quantity}
                onChange={(event) =>
                  setLines((current) => current.map((item, lineIndex) => (lineIndex === index ? { ...item, quantity: Number(event.target.value) } : item)))
                }
              />
              <input className="control" value={line.unit} readOnly aria-label="Unit" />
              <button type="button" className="icon-btn" aria-label="Remove line" onClick={() => setLines((current) => current.filter((_, lineIndex) => lineIndex !== index))}>
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <Button
            variant="secondary"
            icon={<Plus size={16} />}
            disabled={!bom || partOptions.length === 0}
            onClick={() => {
              const source = partSources.find((item) => !lines.some((line) => line.partId === item.partId)) ?? partSources[0];
              if (!source) return;
              setLines((current) => [...current, lineFromBom(source)]);
            }}
          >
            Create line
          </Button>
        </>
      )}
    </form>
  );
}
