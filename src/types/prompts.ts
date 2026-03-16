export interface PromptItem {
  n: number;
  prompt: string;
}

export type PromptTypesMap = Record<string, string[]>;

export function formatCategoryLabel(key: string): string {
  return key
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}
