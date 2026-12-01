import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PermissionMatrix } from "../components/PermissionMatrix";
import { RoleChip } from "../components/RoleChip";
import { Button } from "../components/Button";
import { Checkbox } from "../components/Checkbox";
import type { Column } from "../components/DataTable";
import { DataTable } from "../components/DataTable";
import { SearchField } from "../components/Fields";
import { SelectMenu } from "../components/SelectMenu";
import { StatusTag } from "../components/StatusTag";
import { Tabs } from "../components/Tabs";
import { useDirectory } from "../data/directory";
import { formatDateTime } from "../data/format";
import { ROLE_IDS, ROLES, roleName } from "../data/roles";
import type { RoleId } from "../data/roles";
import { useSession } from "../data/session";
import { APPROVAL_SCOPES, CURRENCIES, SCOPE_LABEL } from "../data/users";
import type { ApprovalScope, PortalUser, UserStatus } from "../data/users";

export function UserListPage() {
  const navigate = useNavigate();
  const { users } = useDirectory();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const role = ROLE_IDS.includes(params.get("role") as RoleId) ? (params.get("role") as RoleId) : "";
  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return users.filter((user) => {
      if (role && !user.roles.includes(role)) return false;
      if (!needle) return true;
      return [user.name, user.title, user.department, user.roles.map(roleName).join(" ")].join(" ").toLowerCase().includes(needle);
    });
  }, [query, role, users]);

  function update(next: { q?: string; role?: string }) {
    const paramsNext = new URLSearchParams(params);
    const q = next.q === undefined ? query : next.q;
    const roleValue = next.role === undefined ? role : next.role;
    if (q) paramsNext.set("q", q);
    else paramsNext.delete("q");
    if (roleValue) paramsNext.set("role", roleValue);
    else paramsNext.delete("role");
    setParams(paramsNext, { replace: true });
  }

  const columns = useMemo<Column<PortalUser>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        width: "160px",
        render: (row) => (
          <Link className="id-link" to={`/admin/users/${row.id}`} onClick={(event) => event.stopPropagation()}>
            {row.name}
          </Link>
        ),
      },
      { id: "title", header: "Title", width: "140px", render: (row) => row.title },
      { id: "department", header: "Department", width: "120px", render: (row) => row.department },
      {
        id: "roles",
        header: "Roles",
        render: (row) => (
          <span className="chip-row">
            {row.roles.map((id) => (
              <RoleChip key={id} id={id} primary={id === row.primaryRole} />
            ))}
          </span>
        ),
      },
      { id: "primary", header: "Primary role", width: "160px", render: (row) => roleName(row.primaryRole) },
      {
        id: "status",
        header: "Status",
        width: "110px",
        render: (row) => <StatusTag tone={row.status === "Active" ? "approved" : "closed"}>{row.status}</StatusTag>,
      },
    ],
    [],
  );

  return (
    <div className="page">
      <div className="admin-tools">
        <SearchField label="name, title, or department." value={query} onValueChange={(value) => update({ q: value })} />
        <label className="field status-filter">
          <span className="field-label">Role</span>
          <SelectMenu
            label="Role"
            value={role}
            options={[{ value: "", label: "All" }, ...ROLES.map((item) => ({ value: item.id, label: item.name }))]}
            onChange={(value) => update({ role: value })}
          />
        </label>
      </div>
      <DataTable
        caption="Users"
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        empty="No matching user"
        onRowClick={(row) => navigate(`/admin/users/${row.id}`)}
      />
    </div>
  );
}

export function UserDetailPage() {
  const { userId = "" } = useParams();
  const { users, audits, saveUser } = useDirectory();
  const { name } = useSession();
  const source = users.find((item) => item.id === userId);
  const [draft, setDraft] = useState<PortalUser | null>(source ?? null);
  const [loadedId, setLoadedId] = useState(userId);
  const [error, setError] = useState("");
  if (loadedId !== userId) {
    setLoadedId(userId);
    setDraft(source ?? null);
    setError("");
  }
  const history = audits.filter((item) => item.userId === userId);

  if (!source || !draft) {
    return (
      <div className="empty-page">
        <p>User not found</p>
        <Link to="/admin/users">Users</Link>
      </div>
    );
  }

  function toggleRole(id: RoleId) {
    setDraft((current) => {
      if (!current) return current;
      const roles = current.roles.includes(id) ? current.roles.filter((item) => item !== id) : [...current.roles, id];
      const primaryRole = roles.includes(current.primaryRole) ? current.primaryRole : roles[0] ?? current.primaryRole;
      const approval = roles.includes("R5") ? current.approval ?? { scopes: [], amount: 0, currency: "TWD" } : null;
      return { ...current, roles, primaryRole, approval };
    });
  }

  function toggleScope(scope: ApprovalScope) {
    setDraft((current) => {
      if (!current?.approval) return current;
      const scopes = current.approval.scopes.includes(scope)
        ? current.approval.scopes.filter((item) => item !== scope)
        : [...current.approval.scopes, scope];
      return { ...current, approval: { ...current.approval, scopes } };
    });
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    if (draft.roles.length === 0) {
      setError("Select at least one role.");
      return;
    }
    if (!draft.roles.includes(draft.primaryRole)) {
      setError("Primary role must be one of the assigned roles.");
      return;
    }
    if (draft.roles.includes("R5")) {
      if (!draft.approval || draft.approval.scopes.length === 0) {
        setError("Select an approval scope.");
        return;
      }
      if (!Number.isFinite(draft.approval.amount) || draft.approval.amount < 0) {
        setError("Amount limit is required.");
        return;
      }
    }
    saveUser(draft, name);
    setError("");
  }

  return (
    <form className="page" onSubmit={save}>
      <div className="detail">
        <div className="detail-title">
          <h1>{source.name}</h1>
          <StatusTag tone={draft.status === "Active" ? "approved" : "closed"}>{draft.status}</StatusTag>
        </div>
        <dl className="meta-grid">
          <div>
            <dt>Title</dt>
            <dd>{source.title}</dd>
          </div>
          <div>
            <dt>Department</dt>
            <dd>{source.department}</dd>
          </div>
        </dl>
        <label className="field">
          <span className="field-label">Status</span>
          <SelectMenu
            label="Status"
            value={draft.status}
            options={[
              { value: "Active", label: "Active" },
              { value: "Inactive", label: "Inactive" },
            ]}
            onChange={(value) => setDraft({ ...draft, status: value as UserStatus })}
          />
        </label>
        <h2 className="section-title">Roles</h2>
        <div className="role-checks">
          {ROLES.map((item) => (
            <div key={item.id} className="role-check">
              <Checkbox checked={draft.roles.includes(item.id)} label={item.name} onChange={() => toggleRole(item.id)} />
              <span>{item.name}</span>
            </div>
          ))}
        </div>
        <label className="field">
          <span className="field-label">Primary role</span>
          <SelectMenu
            label="Primary role"
            value={draft.roles.includes(draft.primaryRole) ? draft.primaryRole : ""}
            options={draft.roles.map((id) => ({ value: id, label: roleName(id) }))}
            onChange={(value) => setDraft({ ...draft, primaryRole: value as RoleId })}
          />
        </label>
        {draft.roles.includes("R5") && draft.approval ? (
          <>
            <h2 className="section-title">Approval limit</h2>
            <div className="role-checks">
              {APPROVAL_SCOPES.map((scope) => (
                <div key={scope} className="role-check">
                  <Checkbox checked={draft.approval?.scopes.includes(scope) ?? false} label={SCOPE_LABEL[scope]} onChange={() => toggleScope(scope)} />
                  <span>{SCOPE_LABEL[scope]}</span>
                </div>
              ))}
            </div>
            <div className="page-actions">
              <label className="field">
                <span className="field-label">Amount limit</span>
                <input
                  className="control"
                  inputMode="numeric"
                  value={String(draft.approval.amount)}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      approval: { ...draft.approval!, amount: Number(event.target.value) },
                    })
                  }
                />
              </label>
              <label className="field">
                <span className="field-label">Currency</span>
                <SelectMenu
                  label="Currency"
                  value={draft.approval.currency}
                  options={CURRENCIES.map((item) => ({ value: item, label: item }))}
                  onChange={(value) => setDraft({ ...draft, approval: { ...draft.approval!, currency: value } })}
                />
              </label>
            </div>
          </>
        ) : null}
        {error ? <p className="form-errors">{error}</p> : null}
        <Button type="submit">Save</Button>
        <h2 className="section-title">Audit history</h2>
        <ol className="audit-list">
          {history.length === 0 ? <li>None</li> : null}
          {history.map((item) => (
            <li key={item.id} className="audit-item">
              <span className="audit-dot" aria-hidden="true" />
              <time className="audit-time" dateTime={item.at}>
                {formatDateTime(item.at)}
              </time>
              <span className="audit-actor">{item.actorName}</span>
              <span>
                {item.before} → {item.after}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </form>
  );
}

export function RoleListPage() {
  const { users } = useDirectory();
  const [role, setRole] = useState<RoleId>("R1");
  const count = users.filter((user) => user.roles.includes(role)).length;
  return (
    <div className="page">
      <Tabs label="Roles" items={ROLES.map((item) => ({ id: item.id, label: item.name }))} value={role} onChange={(id) => setRole(id as RoleId)} />
      <p className="section-title">
        {count} {count === 1 ? "user" : "users"}
      </p>
      <PermissionMatrix role={role} />
    </div>
  );
}
