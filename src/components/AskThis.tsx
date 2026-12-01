import { createContext, useContext } from "react";
import { Button } from "./Button";

interface AiValue {
  ask: (prompt: string) => void;
}

const AiContext = createContext<AiValue>({ ask: () => {} });

export function AiProvider({ ask, children }: { ask: (prompt: string) => void; children: React.ReactNode }) {
  return <AiContext.Provider value={{ ask }}>{children}</AiContext.Provider>;
}

export function useAi(): AiValue {
  return useContext(AiContext);
}

export function AskThis({ id }: { id: string }) {
  const { ask } = useAi();
  return (
    <Button variant="secondary" onClick={() => ask(id)}>
      Ask about this record
    </Button>
  );
}
