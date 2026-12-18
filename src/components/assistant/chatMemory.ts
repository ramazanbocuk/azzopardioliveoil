/**
 * Where the shop assistant keeps its transcript in the browser tab, and how to
 * forget it. Signing out forgets it, so the next person at the same computer
 * does not see the last customer's conversation (security assessment 2026-12, H-06).
 */
export const ASSISTANT_STORE_KEY = "azz.assistant.v1";
const FORGET_EVENT = "azz:assistant-forget";

export function forgetAssistantChat() {
  try {
    window.sessionStorage.removeItem(ASSISTANT_STORE_KEY);
  } catch {
    // Storage unavailable: there is nothing stored to forget.
  }
  window.dispatchEvent(new Event(FORGET_EVENT));
}

/** Runs `onForget` whenever the chat is forgotten. Returns the function that stops listening. */
export function onAssistantForget(onForget: () => void) {
  window.addEventListener(FORGET_EVENT, onForget);
  return () => window.removeEventListener(FORGET_EVENT, onForget);
}
