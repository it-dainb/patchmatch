export type Priority = 'critical' | 'high' | 'normal' | 'low';

export const PRIORITY_VALUES: Record<Priority, number> = {
  'critical': 0,
  'high': 1,
  'normal': 2,
  'low': 3
} as const;

export interface ContextEntry {
  id: string;
  source: string;
  priority: Priority;
  ts: string;
  content: string;
}

export interface PendingContext {
  entries: ContextEntry[];
  totalSize: number;
}

export interface Message {
  role: string;
  content: string;
}

export const MAX_ARTIFACT_SIZE = 50 * 1024;
export const TARGET_RATIO = 0.7;
export const CHARS_PER_TOKEN = 3.5;
