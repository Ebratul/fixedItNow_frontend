"use client";

import { useCallback, useRef, useState } from "react";
import { api } from "./api";
import {
  REFRESH_MESSAGE,
  assistantErrorMessage,
  type AssistantIntent,
  type AssistantResponse,
  type ChatPayload,
  type IntentSource,
} from "./assistant";

export type AssistantTurn =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; response: AssistantResponse }
  | { id: number; role: "error"; text: string; retry: ChatPayload };

/**
 * Conversation state for the AI assistant (`POST /api/v1/ai/chat`), shared by the /assistant page and the floating
 * chat widget. The only memory is the current filters (`intent`), which the server re-validates on every turn;
 * nothing is stored anywhere else.
 */
export function useAssistantChat() {
  const [turns, setTurns] = useState<AssistantTurn[]>([]);
  const [intent, setIntent] = useState<AssistantIntent>({});
  const [sources, setSources] = useState<Record<string, IntentSource>>({});
  const [pending, setPending] = useState(false);
  const nextId = useRef(1);

  const send = useCallback(async (payload: ChatPayload, echo?: string) => {
    setPending(true);
    setTurns((t) => [
      ...t.filter((turn) => turn.role !== "error"),
      ...(echo ? [{ id: nextId.current++, role: "user" as const, text: echo }] : []),
    ]);
    try {
      const response = await api<AssistantResponse>("/ai/chat", { method: "POST", body: payload });
      setIntent(response.intent);
      setSources(response.intentSources);
      setTurns((t) => [...t, { id: nextId.current++, role: "assistant", response }]);
    } catch (error) {
      setTurns((t) => [...t, { id: nextId.current++, role: "error", text: assistantErrorMessage(error), retry: payload }]);
    } finally {
      setPending(false);
    }
  }, []);

  /** A message typed by the user (the previous filters go along, so follow-ups refine the search). */
  const sendMessage = (message: string) => send({ message, intent, locale: "auto" }, message);

  /** The user changed filters in the UI (picked an option, removed a chip): re-run the search, no model call. */
  const refresh = (next: AssistantIntent, echo?: string) => send({ message: REFRESH_MESSAGE, intent: next, action: "search" }, echo);

  const reset = () => {
    setTurns([]);
    setIntent({});
    setSources({});
  };

  const lastAssistantId = [...turns].reverse().find((t) => t.role === "assistant")?.id;

  return { turns, intent, sources, pending, send, sendMessage, refresh, reset, lastAssistantId };
}
