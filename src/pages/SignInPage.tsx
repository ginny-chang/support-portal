import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import hero from "../assets/giant-propel-hero.jpg";
import wordmark from "../assets/giant-wordmark.svg";
import { Button } from "../components/Button";
import { SelectMenu } from "../components/SelectMenu";
import { homeFor } from "../data/access";
import { useDirectory } from "../data/directory";
import { ROLES } from "../data/roles";
import type { RoleId } from "../data/roles";
import { useSession } from "../data/session";

export function SignInPage() {
  const { signIn } = useSession();
  const { users } = useDirectory();
  const navigate = useNavigate();
  const [roleId, setRoleId] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const user = users.find((item) => item.status === "Active" && item.primaryRole === roleId);
    if (!user) return;
    signIn(user.id);
    navigate(homeFor(user.primaryRole, user));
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
            value={roleId}
            placeholder="Role"
            options={ROLES.map((role) => ({ value: role.id, label: role.name }))}
            onChange={(value) => setRoleId(value as RoleId)}
          />
        </label>
        <Button type="submit" disabled={!roleId}>
          Sign in
        </Button>
      </form>
    </main>
  );
}
