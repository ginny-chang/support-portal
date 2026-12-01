import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import hero from "../assets/giant-propel-hero.jpg";
import wordmark from "../assets/giant-wordmark.svg";
import { Button } from "../components/Button";
import { SelectMenu } from "../components/SelectMenu";
import { homeFor } from "../data/access";
import { useDirectory } from "../data/directory";
import { useSession } from "../data/session";

export function SignInPage() {
  const { signIn } = useSession();
  const { users } = useDirectory();
  const navigate = useNavigate();
  const [userId, setUserId] = useState("");
  const active = users.filter((user) => user.status === "Active");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const user = active.find((item) => item.id === userId);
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
          <span className="field-label">User</span>
          <SelectMenu
            label="User"
            value={userId}
            placeholder="User"
            options={active.map((user) => ({
              value: user.id,
              label: `${user.name} · ${user.title} · ${user.roles.length} ${user.roles.length === 1 ? "role" : "roles"}`,
            }))}
            onChange={setUserId}
          />
        </label>
        <Button type="submit" disabled={!userId}>
          Sign in
        </Button>
      </form>
    </main>
  );
}
