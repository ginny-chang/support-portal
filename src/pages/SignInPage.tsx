import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import hero from "../assets/giant-propel-hero.jpg";
import wordmark from "../assets/giant-wordmark.svg";
import { Button } from "../components/Button";
import { SelectMenu } from "../components/SelectMenu";
import { homeFor } from "../data/access";
import { ROLES, useSession } from "../data/session";
import type { PortalRole } from "../data/session";

export function SignInPage() {
  const { signIn } = useSession();
  const navigate = useNavigate();
  const [role, setRole] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ROLES.includes(role as PortalRole)) return;
    signIn(role as PortalRole);
    navigate(homeFor(role as PortalRole));
  }

  return (
    <main className="sign-in">
      <img className="sign-in-photo" src={hero} alt="Rider on a Giant Propel" />
      <form className="sign-in-panel" onSubmit={submit}>
        <img src={wordmark} alt="Giant" width={128} height={24} />
        <h1>Sign in</h1>
        <label className="field">
          <span className="field-label">Role</span>
          <SelectMenu
            label="Role"
            value={role}
            placeholder="Role"
            options={ROLES.map((item) => ({ value: item, label: item }))}
            onChange={setRole}
          />
        </label>
        <Button type="submit" disabled={!role}>
          Sign in
        </Button>
      </form>
    </main>
  );
}
