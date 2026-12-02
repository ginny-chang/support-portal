import { createContext, useContext } from "react";
import { Button } from "./Button";

interface AiValue {
  ask: (prompt: string, question?: string) => void;
}

const AiContext = createContext<AiValue>({ ask: () => undefined });

export function AiProvider({ ask, children }: { ask: (prompt: string, question?: string) => void; children: React.ReactNode }) {
  return <AiContext.Provider value={{ ask }}>{children}</AiContext.Provider>;
}

export function useAi(): AiValue {
  return useContext(AiContext);
}

export function AskThis({ id, prompt, question }: { id: string; prompt?: string; question?: string }) {
  const { ask } = useAi();
  return (
    <Button variant="secondary" onClick={() => ask(prompt ?? id, question ?? "Ask about this record")}>
      Ask about this record
    </Button>
  );
}
