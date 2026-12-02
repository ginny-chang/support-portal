import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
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

function Guide({ onBack }: { onBack: () => void }) {
  return (
    <div className="flow-guide">
      <div className="flow-chart-head">
        <h2>Navigation flow</h2>
        <button type="button" className="flow-back" onClick={onBack}>返回</button>
      </div>
      <div className="flow-guide-body">
        <p>登入後依角色進入第一個模組。側欄是 Service BOM、Service Tickets、Spare Part Management、Technical Documents、Firmware Library、Users、Roles。</p>
        <p>Service Tickets 只有一個入口。列表用全部、Claim、Swap，寫在網址的 type。建立只有 Create Ticket，再選折讓或換件。列表一列進詳情。</p>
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
