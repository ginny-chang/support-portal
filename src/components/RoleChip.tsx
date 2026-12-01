import { roleName } from "../data/roles";
import type { RoleId } from "../data/roles";

export function RoleChip({ id, primary = false }: { id: RoleId; primary?: boolean }) {
  return <span className={primary ? "role-chip is-primary" : "role-chip"}>{roleName(id)}</span>;
}
