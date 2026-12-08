"use client";

import type { Editor } from "@tiptap/react";
import { useRef, useState, useTransition } from "react";
import { parseBoilerplate } from "@/domain/draftContent";
import { askAssistant } from "../actions";
import { useWorkspaceUi } from "./workspaceUi";

interface Exchange {
  readonly id: number;
  readonly prompt: string;
  readonly reply: { readonly ok: true; readonly text: string } | { readonly ok: false; readonly error: string } | null;
  readonly applied?: "inserted" | "replaced";
}

const SUGGESTIONS = ["Draft this section", "Add a paragraph on packaging", "Summarise the stability data"];

/** Right pane: prompt the Assistant, then insert its text at the cursor or replace the Document. */
export function AssistantPanel({
  documentId,
  sectionCode,
  editor,
  disabled,
}: {
  documentId: string;
  sectionCode: string;
  editor: Editor | null;
  disabled: boolean;
}) {
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [prompt, setPrompt] = useState("");
  const [pending, startTransition] = useTransition();
  const nextId = useRef(1);
  const { assistantOpen, setAssistantOpen } = useWorkspaceUi();

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    const id = nextId.current++;
    setExchanges((current) => [...current, { id, prompt: trimmed, reply: null }]);
    setPrompt("");
    startTransition(async () => {
      const reply = await askAssistant(documentId, trimmed);
      setExchanges((current) => current.map((exchange) => (exchange.id === id ? { ...exchange, reply } : exchange)));
    });
  };

  const apply = (exchange: Exchange, mode: "inserted" | "replaced") => {
    if (!editor || !exchange.reply?.ok) return;
    const content = parseBoilerplate(exchange.reply.text);
    if (mode === "replaced") editor.chain().focus().setContent(content as object, { emitUpdate: true }).run();
    else editor.chain().focus().insertContent(content.content as object[]).run();
    setExchanges((current) => current.map((e) => (e.id === exchange.id ? { ...e, applied: mode } : e)));
  };

  return (
    <aside
      id="dossier-assistant"
      aria-label="Assistant"
      className={`min-h-0 flex-col border-l border-hairline bg-white [grid-area:assistant] xl:static xl:z-auto xl:flex xl:w-auto xl:shadow-none ${
        assistantOpen ? "fixed inset-y-0 right-0 z-40 flex w-96 max-w-[90vw] shadow-xl" : "hidden"
      }`}
    >
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-hairline px-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-brand">
            <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z" />
          </svg>
          Assistant
        </h2>
        <span className="flex items-center gap-1 text-xs text-muted">
          Writes into {sectionCode}
          <button
            type="button"
            onClick={() => setAssistantOpen(false)}
            aria-label="Close Assistant"
            className="ml-1 flex h-7 w-7 items-center justify-center rounded-md hover:bg-slate-100 hover:text-ink xl:hidden"
          >
            ×
          </button>
        </span>
      </header>

      <div aria-live="polite" className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {exchanges.length === 0 && (
          <div>
            <p className="text-sm text-muted">Ask the Assistant to draft, rewrite or expand this section. Placeholders appear as [labels] for you to fill.</p>
            <ul className="mt-3 space-y-2">
              {SUGGESTIONS.map((suggestion) => (
                <li key={suggestion}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => send(suggestion)}
                    className="w-full rounded-md border border-hairline px-3 py-2 text-left text-sm text-body hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
                  >
                    {suggestion}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {exchanges.map((exchange) => (
          <div key={exchange.id} className="space-y-2">
            <p className="ml-6 rounded-lg bg-slate-100 px-3 py-2 text-sm text-ink">{exchange.prompt}</p>
            {exchange.reply === null ? (
              <p className="px-1 text-sm text-muted">Writing…</p>
            ) : exchange.reply.ok ? (
              <div className="rounded-lg border border-hairline">
                <p className="whitespace-pre-wrap px-3 py-3 text-sm leading-relaxed text-body">{exchange.reply.text}</p>
                <div className="flex items-center gap-2 border-t border-hairline px-3 py-2">
                  {exchange.applied ? (
                    <span className="text-xs text-muted">{exchange.applied === "inserted" ? "Inserted into document" : "Document replaced"}</span>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={disabled || !editor}
                        onClick={() => apply(exchange, "inserted")}
                        className="h-8 rounded-md bg-brand px-3 text-xs font-medium text-white hover:bg-brand-hover disabled:opacity-50"
                      >
                        Insert into doc
                      </button>
                      <button
                        type="button"
                        disabled={disabled || !editor}
                        onClick={() => apply(exchange, "replaced")}
                        className="h-8 rounded-md border border-slate-300 px-3 text-xs font-medium text-body hover:bg-slate-50 disabled:opacity-50"
                      >
                        Replace doc
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
                {exchange.reply.error}
              </p>
            )}
          </div>
        ))}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          send(prompt);
        }}
        className="shrink-0 border-t border-hairline p-4"
      >
        <label htmlFor="assistant-prompt" className="text-xs font-medium text-muted">
          Prompt
        </label>
        <div className="mt-1.5 flex items-end gap-2">
          <textarea
            id="assistant-prompt"
            rows={3}
            value={prompt}
            disabled={disabled}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                send(prompt);
              }
            }}
            placeholder="Ask the Assistant to draft, rewrite or expand this section…"
            className="min-w-0 flex-1 resize-none rounded-md border border-slate-400 px-3 py-2 text-sm placeholder:text-slate-500"
          />
          <button
            type="submit"
            aria-label="Send prompt"
            disabled={disabled || pending || !prompt.trim()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-brand text-white hover:bg-brand-hover disabled:opacity-50"
          >
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m22 2-7 20-4-9-9-4Z" />
              <path d="M22 2 11 13" />
            </svg>
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">Demo Assistant: replies are template-based for now.</p>
      </form>
    </aside>
  );
}
