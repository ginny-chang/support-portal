import { Archive, Check, Cpu, CreditCard, FileText, MessageSquare, Package, Plus, Send, UserRoundPlus, Users, X } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FLOW, findStep, processOpen, readFlowPointer, stepMatches, stepOpen, writeFlowPointer } from "../data/flow";
import type { FlowIcon, FlowProcess, FlowStep } from "../data/flow";
import { useSession } from "../data/session";
import { Button } from "./Button";

const ICONS: Record<FlowIcon, ReactNode> = {
  plus: <Plus size={16} aria-hidden="true" />,
  send: <Send size={16} aria-hidden="true" />,
  users: <UserRoundPlus size={16} aria-hidden="true" />,
  message: <MessageSquare size={16} aria-hidden="true" />,
  check: <Check size={16} aria-hidden="true" />,
  x: <X size={16} aria-hidden="true" />,
  card: <CreditCard size={16} aria-hidden="true" />,
  archive: <Archive size={16} aria-hidden="true" />,
  list: <FileText size={16} aria-hidden="true" />,
  package: <Package size={16} aria-hidden="true" />,
  file: <FileText size={16} aria-hidden="true" />,
  cpu: <Cpu size={16} aria-hidden="true" />,
  admin: <Users size={16} aria-hidden="true" />,
};

function StepButton({ step, open, selected, onSelect }: { step: FlowStep; open: boolean; selected: boolean; onSelect: (step: FlowStep) => void }) {
  const className = ["flow-step", open ? "" : "is-locked", selected ? "is-selected" : "", step.decision ? "is-decision" : ""].filter(Boolean).join(" ");
  return (
    <button type="button" className={className} aria-pressed={selected} onClick={() => onSelect(step)}>
      {ICONS[step.icon]}
      <span>
        {step.label}
        {step.decision ? null : <span className="flow-who">{open ? "可前往" : "其他角色"}</span>}
      </span>
    </button>
  );
}

function Chain({ steps, selectedId, role, user, onSelect }: { steps: FlowStep[]; selectedId: string; role: ReturnType<typeof useSession>["role"]; user: ReturnType<typeof useSession>["user"]; onSelect: (step: FlowStep) => void }) {
  return (
    <div className="flow-chain">
      {steps.map((step, index) => (
        <span key={step.id} className="flow-chain-item">
          {index > 0 ? <span className="flow-arrow" aria-hidden="true" /> : null}
          {step.decision ? <span className="flow-diamond"><span>審查結果</span></span> : <StepButton step={step} open={stepOpen(step, role, user)} selected={step.id === selectedId} onSelect={onSelect} />}
        </span>
      ))}
    </div>
  );
}

function Chart({ process, selected, onSelect, onBack }: { process: FlowProcess; selected: FlowStep; onSelect: (step: FlowStep) => void; onBack: () => void }) {
  const navigate = useNavigate();
  const { role, user } = useSession();
  const open = stepOpen(selected, role, user);
  const lanes = {
    main: process.steps.filter((step) => step.lane === "main"),
    up: process.steps.filter((step) => step.lane === "up"),
    mid: process.steps.filter((step) => step.lane === "mid"),
    down: process.steps.filter((step) => step.lane === "down"),
  };
  return (
    <div className="flow-chart">
      <div className="flow-chart-head">
        <h2>{process.label}</h2>
        <button type="button" className="flow-back" onClick={onBack}>其他流程</button>
      </div>
      <div className="flow-chart-body">
        <div className="flow-lanes">
          <Chain steps={lanes.main} selectedId={selected.id} role={role} user={user} onSelect={onSelect} />
          {lanes.up.length || lanes.down.length ? <div className="flow-split"><span>審查結果</span></div> : null}
          {lanes.up.length ? <Chain steps={lanes.up} selectedId={selected.id} role={role} user={user} onSelect={onSelect} /> : null}
          {lanes.mid.length ? <Chain steps={lanes.mid} selectedId={selected.id} role={role} user={user} onSelect={onSelect} /> : null}
          {lanes.down.length ? <Chain steps={lanes.down} selectedId={selected.id} role={role} user={user} onSelect={onSelect} /> : null}
        </div>
        <aside className="flow-detail">
          <h2>{selected.label}</h2>
          <p>{selected.text}</p>
          {open ? (
            <Button
              onClick={() => {
                writeFlowPointer(`${process.id}:${selected.id}`);
                navigate(selected.href);
              }}
            >
              前往
            </Button>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

export function FlowFab() {
  const location = useLocation();
  const { role, user } = useSession();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"menu" | string>("menu");
  const [stepId, setStepId] = useState<string | null>(null);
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
  const process = mode === "menu" ? null : FLOW.find((item) => item.id === mode);
  const selected = process?.steps.find((step) => step.id === stepId) ?? process?.steps.find((step) => stepOpen(step, role, user)) ?? process?.steps[0];

  return (
    <>
      {open && !process ? (
        <div className="flow-panel flow-menu" role="dialog" aria-label="流程">
          <h2>流程</h2>
          {FLOW.map((item) =>
            processOpen(item, role, user) ? (
              <button key={item.id} type="button" onClick={() => { setMode(item.id); setStepId(null); }}>
                {item.label}
              </button>
            ) : (
              <p key={item.id} className="is-locked">{item.label}<small>此角色沒有可執行步驟</small></p>
            ),
          )}
        </div>
      ) : null}
      {open && process && selected ? (
        <div className="flow-panel" role="dialog" aria-label={process.label}>
          <Chart
            process={process}
            selected={selected}
            onSelect={(step) => setStepId(step.id)}
            onBack={() => { setMode("menu"); setStepId(null); }}
          />
        </div>
      ) : null}
      <button
        type="button"
        className="flow-fab"
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
          if (!open && active) {
            setMode(active.process.id);
            setStepId(active.step.id);
          }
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
