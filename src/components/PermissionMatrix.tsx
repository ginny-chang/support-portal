import { useMemo } from "react";
import type { Column } from "./DataTable";
import { DataTable } from "./DataTable";
import { ACCESS_MODULES, MATRIX, PERM_ACTIONS, roleById } from "../data/roles";
import type { AccessModule, RoleId } from "../data/roles";

export function PermissionMatrix({ role }: { role: RoleId }) {
  const definition = roleById(role);
  const columns = useMemo<Column<{ id: AccessModule; label: string }>[]>(
    () => [
      { id: "module", header: "Module", render: (row) => row.label },
      ...PERM_ACTIONS.map((action) => ({
        id: action.id,
        header: action.label,
        width: "110px",
        render: (row: { id: AccessModule }) => {
          const allowed = MATRIX[role][row.id].includes(action.id);
          return <span className={allowed ? "matrix-yes" : "matrix-no"}>{allowed ? "Yes" : "No"}</span>;
        },
      })),
    ],
    [role],
  );
  return (
    <>
      <p className="section-title">
        {definition.name}. {definition.description}
      </p>
      <DataTable caption={`${definition.name} permissions`} columns={columns} rows={[...ACCESS_MODULES]} rowKey={(row) => row.id} empty="No modules" />
    </>
  );
}
