import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useDirectory } from "./directory";
import type { RoleId } from "./roles";
import { ROLE_IDS } from "./roles";
import { users as seedUsers } from "./users";
import type { PortalUser } from "./users";

const USER_KEY = "gsp-user";
const ROLE_KEY = "gsp-role";

interface SessionValue {
  user: PortalUser | null;
  role: RoleId | null;
  name: string;
  signIn: (userId: string) => void;
  signOut: () => void;
  switchRole: (role: RoleId) => void;
}

const fallbackUser = seedUsers.find((user) => user.id === "u-iris") ?? seedUsers[0];

const fallback: SessionValue = {
  user: fallbackUser,
  role: fallbackUser.primaryRole,
  name: fallbackUser.name,
  signIn: () => {},
  signOut: () => {},
  switchRole: () => {},
};

const SessionContext = createContext<SessionValue | null>(null);

function readUserId(): string | null {
  return sessionStorage.getItem(USER_KEY);
}

function readRole(): RoleId | null {
  const saved = sessionStorage.getItem(ROLE_KEY);
  return ROLE_IDS.includes(saved as RoleId) ? (saved as RoleId) : null;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const directory = useDirectory();
  const [userId, setUserId] = useState<string | null>(readUserId);
  const [role, setRole] = useState<RoleId | null>(readRole);
  const user = directory.users.find((item) => item.id === userId) ?? null;
  const current = user && role && user.roles.includes(role) ? role : null;

  useEffect(() => {
    if (!user) return;
    if (current) return;
    sessionStorage.setItem(ROLE_KEY, user.primaryRole);
    setRole(user.primaryRole);
  }, [current, user]);

  const value = useMemo<SessionValue>(
    () => ({
      user,
      role: current,
      name: user?.name ?? "",
      signIn(nextId) {
        const next = directory.users.find((item) => item.id === nextId && item.status === "Active");
        if (!next) return;
        sessionStorage.setItem(USER_KEY, next.id);
        sessionStorage.setItem(ROLE_KEY, next.primaryRole);
        setUserId(next.id);
        setRole(next.primaryRole);
      },
      signOut() {
        sessionStorage.removeItem(USER_KEY);
        sessionStorage.removeItem(ROLE_KEY);
        setUserId(null);
        setRole(null);
      },
      switchRole(next) {
        if (!user?.roles.includes(next)) return;
        sessionStorage.setItem(ROLE_KEY, next);
        setRole(next);
      },
    }),
    [current, directory.users, user],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  return useContext(SessionContext) ?? fallback;
}
