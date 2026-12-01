import bot from "../assets/giant-ai-bot-open.png";

export function AiBotButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="ai-bot-btn" aria-label="AI assistant" onClick={onClick}>
      <img className="ai-bot" src={bot} alt="" />
    </button>
  );
}

export function AiBot() {
  return <img className="ai-bot ai-bot-greet" src={bot} alt="" />;
}
