"use client";

import { createContext, useContext } from "react";

export interface Crumb {
  readonly label: string;
  readonly href?: string;
}

/** Shared by the workspace frame and whichever pane is showing (editor, PDF, empty section). */
export interface WorkspaceUi {
  readonly breadcrumb: readonly Crumb[];
  readonly user: { readonly name: string; readonly email: string | null };
  readonly sectionsOpen: boolean;
  readonly setSectionsOpen: (open: boolean) => void;
  readonly assistantOpen: boolean;
  readonly setAssistantOpen: (open: boolean) => void;
}

export const WorkspaceUiContext = createContext<WorkspaceUi | null>(null);

export function useWorkspaceUi(): WorkspaceUi {
  const ui = useContext(WorkspaceUiContext);
  if (!ui) throw new Error("useWorkspaceUi must be used inside the editor workspace");
  return ui;
}
