import { useNavigate } from "react-router-dom";
import wordmark from "../assets/giant-wordmark.svg";
import { homeFor } from "../data/access";
import { ROLES, useSession } from "../data/session";
import type { PortalRole } from "../data/session";

export function SignInPage() {
  const { signIn } = useSession();
  const navigate = useNavigate();

  function choose(role: PortalRole) {
    signIn(role);
    navigate(homeFor(role));
  }

  return (
    <main className="sign-in">
      <img src={wordmark} alt="Giant" width={128} height={24} />
      <h1>Giant Support Portal</h1>
      <p className="sign-in-lead">Choose a role</p>
      <div className="sign-in-roles">
        {ROLES.map((role) => (
          <button key={role} type="button" className="btn btn-secondary" onClick={() => choose(role)}>
            {role}
          </button>
        ))}
      </div>
    </main>
  );
}
