import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { roleName } from "../data/roles";
import { useSession } from "../data/session";

export function RoleSwitch() {
  const { user, role, name, switchRole, signOut } = useSession();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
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

  if (!user || !role) return null;

  return (
    <div className="role-switch" ref={ref}>
      <button type="button" className="role-switch-trigger" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((value) => !value)}>
        <span className="avatar" aria-hidden="true">
          {name.slice(0, 1)}
        </span>
        <span className="role-switch-copy">
          <span>{name}</span>
          <span>{roleName(role)}</span>
        </span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open ? (
        <div className="role-switch-menu" role="menu" aria-label="Current role">
          {user.roles.map((item) => (
            <button
              key={item}
              type="button"
              role="menuitemradio"
              aria-checked={item === role}
              className={item === role ? "select-option is-selected" : "select-option"}
              onClick={() => {
                switchRole(item);
                setOpen(false);
              }}
            >
              <span>{roleName(item)}</span>
              {item === role ? <Check size={14} aria-hidden="true" /> : null}
            </button>
          ))}
          <button
            type="button"
            role="menuitem"
            className="select-option"
            onClick={() => {
              signOut();
              navigate("/sign-in");
            }}
          >
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}
