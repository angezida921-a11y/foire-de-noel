export type ProgramCategory =
  | 'Utilitaire'
  | 'Jeu'
  | 'Algorithme'
  | 'Visualisation'
  | 'Éducation';

export type ProgramRuntime = 'web' | 'console';

export type ProgramSort = 'recent' | 'popular' | 'runs';

export interface ProgramItem {
  id: string;
  title: string;
  description: string;
  category: ProgramCategory;
  runtime: ProgramRuntime;
  code: string;
  defaultInput: string;
  authorId: string;
  authorName: string;
  isPublic: boolean;
  likesCount: number;
  runsCount: number;
  createdAtMs: number;
  updatedAtMs: number;
  isStarter?: boolean;
}

export interface ProgramDraft {
  title: string;
  description: string;
  category: ProgramCategory;
  runtime: ProgramRuntime;
  code: string;
  defaultInput: string;
  isPublic: boolean;
}

export interface ValidationErrors {
  title?: string;
  description?: string;
  category?: string;
  runtime?: string;
  code?: string;
  defaultInput?: string;
}

export interface ConsoleEntry {
  id: string;
  level: 'log' | 'warn' | 'error' | 'system';
  text: string;
}
