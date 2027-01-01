import type { LargeIcon } from "../components/Icon";

export interface Message { text: string; title: string; icon: LargeIcon }
const told = new Set<string>();

/** Pops up a message on the visitor's screen. */
export const popUp = (text: string, title = "Pesan dari operator", icon: LargeIcon = "info") =>
  window.dispatchEvent(new CustomEvent<Message>("operator:message", { detail: { text, title, icon } }));

/** A message from the warnet's operator. Every text shows once per visit. */
export function tellVisitor(text: string) {
  if (told.has(text)) return;
  told.add(text);
  popUp(text);
}
