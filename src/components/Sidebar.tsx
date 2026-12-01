import { ClipboardList, Cpu, FileText, Network, Package, ShieldAlert } from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import wordmark from "../assets/giant-wordmark.svg";
import { canAccess } from "../data/access";
import { useSession } from "../data/session";

export function Sidebar() {
  const { role, name, signOut } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const type = new URLSearchParams(location.search).get("type");
  const onTickets = location.pathname.startsWith("/tickets");

  return (
    <aside className="sidebar">
      <div className="brand">
        <img src={wordmark} alt="Giant" width={128} height={24} />
      </div>
      <nav className="nav" aria-label="Main">
        {canAccess(role, "bom") || canAccess(role, "tickets") ? (
        <div className="nav-group">
          <div className="nav-group-label">Service operations</div>
          {canAccess(role, "bom") ? (
            <NavLink to="/bom" className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}>
              <Network size={16} strokeWidth={1.75} aria-hidden="true" />
              Service BOM
            </NavLink>
          ) : null}
          {canAccess(role, "tickets") ? (
            <>
              <NavLink to="/tickets" className={() => (onTickets && !type ? "nav-item is-active" : "nav-item")}>
                <ClipboardList size={16} strokeWidth={1.75} aria-hidden="true" />
                Service Tickets
              </NavLink>
              <div className="nav-sub">
                {canAccess(role, "claim") ? (
                  <NavLink to="/tickets?type=claim" className={() => (onTickets && type === "claim" ? "nav-item is-active" : "nav-item")}>
                    <ShieldAlert size={16} strokeWidth={1.75} aria-hidden="true" />
                    Quality Claim
                  </NavLink>
                ) : null}
                {canAccess(role, "swap") ? (
                  <NavLink to="/tickets?type=swap" className={() => (onTickets && type === "swap" ? "nav-item is-active" : "nav-item")}>
                    <ClipboardList size={16} strokeWidth={1.75} aria-hidden="true" />
                    Spare part swap
                  </NavLink>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
        ) : null}
        {canAccess(role, "parts") || canAccess(role, "docs") || canAccess(role, "firmware") ? (
        <div className="nav-group">
          <div className="nav-group-label">Inventory and documents</div>
          {canAccess(role, "parts") ? (
            <NavLink to="/parts" className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}>
              <Package size={16} strokeWidth={1.75} aria-hidden="true" />
              Spare Part Management
            </NavLink>
          ) : null}
          {canAccess(role, "docs") ? (
            <NavLink to="/docs" className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}>
              <FileText size={16} strokeWidth={1.75} aria-hidden="true" />
              Technical Documents
            </NavLink>
          ) : null}
          {canAccess(role, "firmware") ? (
            <NavLink to="/firmware" className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}>
              <Cpu size={16} strokeWidth={1.75} aria-hidden="true" />
              Firmware Library
            </NavLink>
          ) : null}
        </div>
        ) : null}
      </nav>
      <div className="sidebar-account">
        <div className="avatar" aria-hidden="true">
          {name.slice(0, 1)}
        </div>
        <div>
          <div className="user-name">{name}</div>
          <button
            type="button"
            className="user-role sign-out"
            onClick={() => {
              signOut();
              navigate("/sign-in");
            }}
          >
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}
