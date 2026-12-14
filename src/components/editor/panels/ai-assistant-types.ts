export interface AppliedEditUndoRecord {
  id: string;
  title: string;
  description: string;
  modelLabel: string;
  appliedText: string;
  warnings: string[];
  evidenceUsed: string[];
  revert: () => void;
}

export interface TargetContext {
  section: string;
  itemId: string | undefined;
  text: string;
}
