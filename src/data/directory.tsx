import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { assignmentText, users as seedUsers } from "./users";
import type { PortalUser } from "./users";

export interface RoleAudit {
  id: string;
  at: string;
  actorName: string;
  userId: string;
  userName: string;
  before: string;
  after: string;
}

interface DirectoryValue {
  users: PortalUser[];
  audits: RoleAudit[];
  saveUser: (next: PortalUser, actorName: string) => void;
}

const seedAudits: RoleAudit[] = [
  {
    id: "aud-roger-1",
    at: "2026-11-20T09:00",
    actorName: "Pat Yuan",
    userId: "u-roger",
    userName: "Roger Lo",
    before: "R2 · Primary R2 · Active",
    after: "R2, R5 · Primary R2 · Ticket credit, Ticket swap · TWD 5,000 · Active",
  },
];

const DirectoryContext = createContext<DirectoryValue | null>(null);

function stamp(): string {
  return new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

export function DirectoryProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<PortalUser[]>(seedUsers);
  const [audits, setAudits] = useState<RoleAudit[]>(seedAudits);
  const value = useMemo<DirectoryValue>(
    () => ({
      users,
      audits,
      saveUser(next, actorName) {
        const previous = users.find((user) => user.id === next.id);
        if (!previous) return;
        const before = assignmentText(previous);
        const after = assignmentText(next);
        setUsers((current) => current.map((user) => (user.id === next.id ? next : user)));
        if (before === after) return;
        setAudits((current) => [
          { id: `aud-${next.id}-${current.length + 1}`, at: stamp(), actorName, userId: next.id, userName: next.name, before, after },
          ...current,
        ]);
      },
    }),
    [audits, users],
  );
  return <DirectoryContext.Provider value={value}>{children}</DirectoryContext.Provider>;
}

export function useDirectory(): DirectoryValue {
  return useContext(DirectoryContext) ?? { users: seedUsers, audits: seedAudits, saveUser: () => {} };
}
