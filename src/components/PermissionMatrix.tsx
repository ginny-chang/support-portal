import { ACCESS_MODULES, MATRIX, PERM_ACTIONS, roleById } from "../data/roles";
import type { RoleId } from "../data/roles";

export function PermissionMatrix({ role }: { role: RoleId }) {
  const definition = roleById(role);
  return (
    <table className="matrix">
      <caption>
        {definition.name}. {definition.description}
      </caption>
      <thead>
        <tr>
          <th scope="col">Module</th>
          {PERM_ACTIONS.map((action) => (
            <th key={action.id} scope="col">
              {action.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {ACCESS_MODULES.map((module) => (
          <tr key={module.id}>
            <th scope="row">{module.label}</th>
            {PERM_ACTIONS.map((action) => {
              const allowed = MATRIX[role][module.id].includes(action.id);
              return (
                <td key={action.id}>
                  <span className={allowed ? "matrix-yes" : "matrix-no"}>{allowed ? "Yes" : "No"}</span>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
