"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import { useState } from "react";

type Block = "paragraph" | "h2" | "h3";

/** Formatting controls for the Draft editor. */
export function Toolbar({ editor, disabled, words }: { editor: Editor | null; disabled: boolean; words: number }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e?.isActive("bold") ?? false,
      italic: e?.isActive("italic") ?? false,
      underline: e?.isActive("underline") ?? false,
      link: e?.isActive("link") ?? false,
      block: (e?.isActive("heading", { level: 2 }) ? "h2" : e?.isActive("heading", { level: 3 }) ? "h3" : "paragraph") as Block,
      canUndo: e?.can().undo() ?? false,
      canRedo: e?.can().redo() ?? false,
    }),
  });
  const [linkOpen, setLinkOpen] = useState(false);
  const [url, setUrl] = useState("");
  const off = disabled || !editor;

  const setBlock = (block: Block) => {
    const chain = editor?.chain().focus();
    if (!chain) return;
    if (block === "paragraph") chain.setParagraph().run();
    else chain.setHeading({ level: block === "h2" ? 2 : 3 }).run();
  };

  const openLink = () => {
    setUrl((editor?.getAttributes("link").href as string | undefined) ?? "https://");
    setLinkOpen(true);
  };

  const applyLink = (event: React.FormEvent) => {
    event.preventDefault();
    const href = url.trim();
    const chain = editor?.chain().focus().extendMarkRange("link");
    if (!chain) return;
    if (!href || href === "https://") chain.unsetLink().run();
    else if (/^(https?:|mailto:)/i.test(href)) chain.setLink({ href }).run();
    setLinkOpen(false);
  };

  return (
    <div className="border-b border-hairline bg-white">
      <div role="toolbar" aria-label="Formatting" className="flex items-center gap-1 overflow-x-auto px-3 py-1.5">
        <ToolButton label="Undo" disabled={off || !state?.canUndo} onClick={() => editor?.chain().focus().undo().run()}>
          <path d="M9 14 4 9l5-5" />
          <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
        </ToolButton>
        <ToolButton label="Redo" disabled={off || !state?.canRedo} onClick={() => editor?.chain().focus().redo().run()}>
          <path d="m15 14 5-5-5-5" />
          <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
        </ToolButton>
        <Divider />
        <label className="sr-only" htmlFor="block-type">
          Text style
        </label>
        <select
          id="block-type"
          disabled={off}
          value={state?.block ?? "paragraph"}
          onChange={(event) => setBlock(event.target.value as Block)}
          className="h-8 rounded-md border border-slate-300 bg-white px-2 text-sm text-body disabled:opacity-50"
        >
          <option value="paragraph">Normal text</option>
          <option value="h2">Heading</option>
          <option value="h3">Subheading</option>
        </select>
        <Divider />
        <ToolButton label="Bold" pressed={state?.bold} disabled={off} onClick={() => editor?.chain().focus().toggleBold().run()}>
          <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" />
        </ToolButton>
        <ToolButton label="Italic" pressed={state?.italic} disabled={off} onClick={() => editor?.chain().focus().toggleItalic().run()}>
          <path d="M14 5h-4M14 19h-4M14.5 5l-5 14" />
        </ToolButton>
        <ToolButton label="Underline" pressed={state?.underline} disabled={off} onClick={() => editor?.chain().focus().toggleUnderline().run()}>
          <path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14" />
        </ToolButton>
        <ToolButton
          label="Insert table"
          disabled={off}
          onClick={() => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
        >
          <rect x="3" y="4" width="18" height="16" rx="1.5" />
          <path d="M3 10h18M3 15h18M9 4v16M15 4v16" />
        </ToolButton>
        <ToolButton label="Link" pressed={state?.link} disabled={off} onClick={openLink}>
          <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
          <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
        </ToolButton>
        <span className="ml-auto shrink-0 pl-3 text-xs tabular-nums text-muted">{words} words</span>
      </div>

      {linkOpen && (
        <form onSubmit={applyLink} className="flex items-center gap-2 border-t border-hairline px-3 py-2">
          <label htmlFor="link-url" className="text-sm text-muted">
            Link
          </label>
          <input
            id="link-url"
            type="url"
            autoFocus
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            onKeyDown={(event) => event.key === "Escape" && setLinkOpen(false)}
            className="h-8 min-w-0 flex-1 rounded-md border border-slate-400 px-2 text-sm"
          />
          <button type="submit" className="h-8 rounded-md bg-brand px-3 text-sm font-medium text-white hover:bg-brand-hover">
            Apply
          </button>
          {state?.link && (
            <button
              type="button"
              onClick={() => {
                editor?.chain().focus().extendMarkRange("link").unsetLink().run();
                setLinkOpen(false);
              }}
              className="h-8 rounded-md px-2 text-sm text-muted hover:text-ink"
            >
              Remove
            </button>
          )}
          <button type="button" onClick={() => setLinkOpen(false)} className="h-8 rounded-md px-2 text-sm text-muted hover:text-ink">
            Cancel
          </button>
        </form>
      )}
    </div>
  );
}

function Divider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-slate-200" />;
}

function ToolButton({
  label,
  pressed,
  disabled,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-body hover:bg-slate-100 disabled:opacity-40 aria-pressed:bg-brand-soft aria-pressed:text-brand-text"
    >
      <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </button>
  );
}
