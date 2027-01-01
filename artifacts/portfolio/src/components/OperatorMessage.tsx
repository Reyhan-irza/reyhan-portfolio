import { useEffect, useState } from "react";
import type { Message } from "../lib/operator";
import Icon from "./Icon";
import "./operator-message.css";

/** The pop-up the counter of an internet cafe sends to a PC. It never takes a click, so it cannot cover a button. */
export default function OperatorMessage() {
  const [message, setMessage] = useState<(Message & { id: number }) | null>(null);
  useEffect(() => {
    let timer = 0, id = 0;
    const show = (event: Event) => {
      setMessage({ id: ++id, ...(event as CustomEvent<Message>).detail });
      clearTimeout(timer);
      timer = window.setTimeout(() => setMessage(null), 5200);
    };
    window.addEventListener("operator:message", show);
    return () => { clearTimeout(timer); window.removeEventListener("operator:message", show); };
  }, []);
  return (
    <div className="operator" role="status">
      {message && (
        <div key={message.id} className="window" data-active>
          <p className="window-bar"><span>{message.title}</span></p>
          <div className="operator-text"><Icon size={32} name={message.icon} /><p>{message.text}</p></div>
        </div>
      )}
    </div>
  );
}
