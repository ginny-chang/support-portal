import { Calendar } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatDate } from "../data/format";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function iso(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseIso(value: string): { year: number; month: number } | null {
  if (!value) return null;
  const [year, month] = value.split("-").map(Number);
  if (!year || !month) return null;
  return { year, month: month - 1 };
}

export function EffectiveRange({
  from,
  to,
  onChange,
}: {
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const initial = parseIso(from) ?? parseIso(to);
  const today = new Date();
  const [cursor, setCursor] = useState({ year: initial?.year ?? today.getFullYear(), month: initial?.month ?? today.getMonth() });
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const first = new Date(cursor.year, cursor.month, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(cursor.year, cursor.month + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, index) => index + 1)];
  const label = from && to ? `${formatDate(from)} – ${formatDate(to)}` : from ? `${formatDate(from)} –` : "Effective Date";

  function pick(day: number) {
    const next = iso(cursor.year, cursor.month, day);
    if (!from || (from && to) || next < from) {
      onChange(next, "");
      return;
    }
    onChange(from, next);
    setOpen(false);
  }

  return (
    <div className="range-field" ref={ref}>
      <button type="button" className="control range-trigger" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((value) => !value)}>
        <Calendar size={15} aria-hidden="true" />
        <span>{label}</span>
      </button>
      {open ? (
        <div className="range-pop" role="dialog" aria-label="Effective Date">
          <div className="range-nav">
            <button type="button" className="icon-btn" aria-label="Previous month" onClick={() => setCursor((value) => (value.month === 0 ? { year: value.year - 1, month: 11 } : { ...value, month: value.month - 1 }))}>
              ‹
            </button>
            <span>
              {cursor.year}/{String(cursor.month + 1).padStart(2, "0")}
            </span>
            <button type="button" className="icon-btn" aria-label="Next month" onClick={() => setCursor((value) => (value.month === 11 ? { year: value.year + 1, month: 0 } : { ...value, month: value.month + 1 }))}>
              ›
            </button>
          </div>
          <div className="range-grid">
            {WEEKDAYS.map((day) => (
              <span key={day} className="range-weekday">
                {day}
              </span>
            ))}
            {cells.map((day, index) => {
              if (!day) return <span key={`empty-${index}`} />;
              const value = iso(cursor.year, cursor.month, day);
              const selected = value === from || value === to;
              const inside = Boolean(from && to && value > from && value < to);
              return (
                <button key={value} type="button" className={["range-day", selected ? "is-selected" : "", inside ? "is-inside" : ""].filter(Boolean).join(" ")} onClick={() => pick(day)}>
                  {day}
                </button>
              );
            })}
          </div>
          {from || to ? (
            <button type="button" className="btn btn-secondary" onClick={() => onChange("", "")}>
              Clear
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
