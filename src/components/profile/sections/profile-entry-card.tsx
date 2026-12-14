import * as React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';

export interface ProfileSectionCardProps {
  title: string;
  description: string;
  addLabel: string;
  onAdd: () => void;
  addButtonVariant?: 'primary' | 'outline';
  coachTarget?: string;
  children: React.ReactNode;
}

export function ProfileSectionCard({
  title,
  description,
  addLabel,
  onAdd,
  addButtonVariant = 'outline',
  coachTarget,
  children,
}: ProfileSectionCardProps) {
  return (
    <Card surface="tile" padding="lg" data-coach-target={coachTarget} className="space-y-4">
      <CardHeader className="mb-0">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Button
          variant={addButtonVariant}
          size="sm"
          onClick={onAdd}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          {addLabel}
        </Button>
      </CardHeader>
      {children}
    </Card>
  );
}

export interface ProfileEntryHeaderProps {
  title: string;
  badgeLabel?: string;
  secondaryBadgeLabel?: string | null;
  removeAriaLabel: string;
  onRemove: () => void;
  moveUpAriaLabel?: string;
  moveDownAriaLabel?: string;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

export function ProfileEntryHeader({
  title,
  badgeLabel,
  secondaryBadgeLabel,
  removeAriaLabel,
  onRemove,
  moveUpAriaLabel,
  moveDownAriaLabel,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
}: ProfileEntryHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        {badgeLabel && (
          <Badge tone="neutral" className="tabular-nums">
            {badgeLabel}
          </Badge>
        )}
        <span className="text-[14px] font-semibold text-[var(--ink-primary)]">{title}</span>
        {secondaryBadgeLabel && (
          <Badge tone="neutral" className="font-mono-tabular tabular-nums">
            {secondaryBadgeLabel}
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-1">
        {onMoveUp && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={moveUpAriaLabel}
            disabled={!canMoveUp}
            onClick={onMoveUp}
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
        {onMoveDown && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={moveDownAriaLabel}
            disabled={!canMoveDown}
            onClick={onMoveDown}
          >
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
        <Button variant="ghost" size="icon" aria-label={removeAriaLabel} onClick={onRemove}>
          <Trash2 className="h-4 w-4 text-[var(--semantic-danger)]" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
