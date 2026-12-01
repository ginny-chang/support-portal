import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

export const ROLES = [
  "Service Operations",
  "Engineering / BOM owner",
  "Quality",
  "Finance",
  "Parts and Logistics",
  "Content owners",
  "Administrators",
] as const;

export type PortalRole = (typeof ROLES)[number];

const KEY = "gsp-role";

interface SessionValue {
  role: PortalRole | null;
  name: string;
  signIn: (role: PortalRole) => void;
  signOut: () => void;
}

const fallback: SessionValue = {
  role: "Engineering / BOM owner",
  name: "Roger Lo",
  signIn: () => {},
  signOut: () => {},
};

const SessionContext = createContext<SessionValue | null>(null);

function readRole(): PortalRole | null {
  const saved = sessionStorage.getItem(KEY);
  return ROLES.includes(saved as PortalRole) ? (saved as PortalRole) : null;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<PortalRole | null>(readRole);
  const value = useMemo<SessionValue>(
    () => ({
      role,
      name: "Roger Lo",
      signIn(next) {
        sessionStorage.setItem(KEY, next);
        setRole(next);
      },
      signOut() {
        sessionStorage.removeItem(KEY);
        setRole(null);
      },
    }),
    [role],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  return useContext(SessionContext) ?? fallback;
}
