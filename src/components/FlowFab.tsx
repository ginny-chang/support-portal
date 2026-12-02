import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FLOW, findStep, processOpen, readFlowPointer, stepMatches, stepOpen, writeFlowPointer } from "../data/flow";
import type { FlowProcess } from "../data/flow";
import { ACCESS_MODULES, MATRIX, ROLES } from "../data/roles";
import type { RoleId } from "../data/roles";
import { useSession } from "../data/session";
import { Button } from "./Button";

function accessText(role: RoleId): string {
  return ACCESS_MODULES.flatMap((module) => {
    const actions = MATRIX[role][module.id];
    return actions.length ? [`${module.label}: ${actions.join(", ")}`] : [];
  }).join(" · ");
}

function Box({ to, children }: { to?: string; children: string }) {
  if (!to) return <span className="nav-box">{children}</span>;
  return <Link className="nav-box" to={to}>{children}</Link>;
}

function Guide({ onBack }: { onBack: () => void }) {
  return (
    <div className="flow-guide">
      <div className="flow-chart-head">
        <h2>Navigation flow</h2>
        <button type="button" className="flow-back" onClick={onBack}>返回</button>
      </div>
      <div className="flow-guide-body">
        <div className="nav-chart" aria-label="Navigation flow">
          <Box to="/sign-in">Sign in</Box>
          <span className="nav-down" aria-hidden="true" />
          <Box>依角色進入首頁</Box>
          <span className="nav-down" aria-hidden="true" />
          <div className="nav-branches">
            <Box to="/bom">Service BOM</Box>
            <Box to="/tickets">Service Tickets</Box>
            <Box to="/tickets?type=claim">Quality Claim</Box>
            <Box to="/tickets?type=swap">Spare part swap</Box>
            <Box to="/parts">Spare Parts</Box>
            <Box to="/docs">Documents</Box>
            <Box to="/firmware">Firmware</Box>
            <Box to="/admin/users">Users</Box>
            <Box to="/not-authorized">Not authorized</Box>
          </div>
        </div>
        <div className="nav-chart" aria-label="Service BOM">
          <h3>Service BOM</h3>
          <div className="nav-row">
            <Box to="/bom/new">Draft</Box>
            <span className="nav-across" aria-hidden="true" />
            <Box to="/bom?status=in_review">In review</Box>
            <span className="nav-across" aria-hidden="true" />
            <Box to="/bom?status=released">Released</Box>
            <span className="nav-across" aria-hidden="true" />
            <Box to="/bom?status=superseded">Superseded</Box>
          </div>
          <p className="nav-note">In review 可退回 Draft。新版發行後，同一產品的舊 Released 變成 Superseded。</p>
        </div>
        <div className="nav-chart" aria-label="Service Tickets">
          <h3>Service Tickets</h3>
          <div className="nav-row">
            <Box to="/tickets?status=draft">Draft</Box>
            <span className="nav-across" aria-hidden="true" />
            <Box to="/tickets?status=submitted">Submitted</Box>
            <span className="nav-across" aria-hidden="true" />
            <Box to="/tickets?status=in_review">In review</Box>
            <span className="nav-across" aria-hidden="true" />
            <Box to="/tickets?status=approved">Approved</Box>
            <span className="nav-across" aria-hidden="true" />
            <Box to="/tickets?status=in_fulfillment">In fulfillment</Box>
            <span className="nav-across" aria-hidden="true" />
            <Box to="/tickets?status=resolved">Resolved</Box>
            <span className="nav-across" aria-hidden="true" />
            <Box to="/tickets?status=closed">Closed</Box>
          </div>
          <div className="nav-row">
            <Box to="/tickets?status=awaiting_information">Awaiting information</Box>
            <Box to="/tickets?status=cancelled">Cancelled</Box>
          </div>
          <p className="nav-note">In review 可改為 Awaiting information，補件後再回到 In review。拒絕直接到 Resolved。核准後履行，再結案。Resolved 或 Closed 可重開到 In review。Draft 到 Awaiting information 都可取消。</p>
        </div>
        <table className="flow-roles">
          <caption>Roles</caption>
          <thead>
            <tr>
              <th>Role</th>
              <th>Name</th>
              <th>Access</th>
            </tr>
          </thead>
          <tbody>
            {ROLES.map((role) => (
              <tr key={role.id}>
                <th scope="row">{role.id}</th>
                <td>{role.name}</td>
                <td>{accessText(role.id) || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>R5 的 View 與 Approve 還要落在該帳號的核准範圍與額度內。</p>
      </div>
    </div>
  );
}

function Steps({ process, onBack, onGuide }: { process: FlowProcess; onBack: () => void; onGuide: () => void }) {
  const navigate = useNavigate();
  const { role, user } = useSession();
  return (
    <div className="flow-steps">
      <div className="flow-chart-head">
        <h2>{process.label}</h2>
        <span className="flow-head-actions">
          <button type="button" className="flow-back" onClick={onGuide}>Navigation flow</button>
          <button type="button" className="flow-back" onClick={onBack}>其他流程</button>
        </span>
      </div>
      <ol>
        {process.steps.map((step) => {
          const open = stepOpen(step, role, user);
          return (
            <li key={step.id} className={open ? undefined : "is-locked"}>
              <strong>{step.label}</strong>
              <span>{open ? "可前往" : "其他角色"}</span>
              <p>{step.text}</p>
              {open ? (
                <Button
                  onClick={() => {
                    writeFlowPointer(`${process.id}:${step.id}`);
                    navigate(step.href);
                  }}
                >
                  前往
                </Button>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function FlowFab() {
  const location = useLocation();
  const { role, user } = useSession();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"menu" | "guide" | string>("menu");
  const [pointer, setPointer] = useState<string | null>(null);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const saved = readFlowPointer();
    if (!saved) {
      setPointer(null);
      return;
    }
    const [savedProcess, savedStep] = saved.split(":");
    const found = findStep(savedProcess, savedStep);
    if (!found || !stepMatches(found.step.href, location.pathname, location.search)) {
      writeFlowPointer(null);
      setPointer(null);
      return;
    }
    setPointer(saved);
  }, [location.pathname, location.search]);

  const active = pointer ? findStep(pointer.split(":")[0], pointer.split(":")[1]) : null;
  const process = mode === "menu" || mode === "guide" ? null : FLOW.find((item) => item.id === mode);

  return (
    <>
      {open && mode === "menu" ? (
        <div className="flow-panel flow-menu" role="dialog" aria-label="流程">
          <h2>流程</h2>
          {FLOW.map((item) =>
            processOpen(item, role, user) ? (
              <button key={item.id} type="button" onClick={() => setMode(item.id)}>
                {item.label}
              </button>
            ) : (
              <p key={item.id} className="is-locked">{item.label}<small>此角色沒有可執行步驟</small></p>
            ),
          )}
          <div className="flow-guide-link">
            <Button variant="secondary" onClick={() => setMode("guide")}>Navigation flow</Button>
          </div>
        </div>
      ) : null}
      {open && mode === "guide" ? (
        <div className="flow-panel" role="dialog" aria-label="Navigation flow">
          <Guide onBack={() => setMode("menu")} />
        </div>
      ) : null}
      {open && process ? (
        <div className="flow-panel" role="dialog" aria-label={process.label}>
          <Steps process={process} onBack={() => setMode("menu")} onGuide={() => setMode("guide")} />
        </div>
      ) : null}
      <button
        type="button"
        className="flow-fab"
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
          if (!open && active) setMode(active.process.id);
        }}
      >
        {active ? (
          <span>{active.step.label}<small>{active.process.label}</small></span>
        ) : (
          "流程"
        )}
      </button>
    </>
  );
}
