import { Copy, FileDown, GitCompare, Trash2, UserCheck } from 'lucide-react';
import type { CVDocument } from '@/types';
import type { ActionMenuItem } from '@/components/ui';

interface BuildCvMenuItemsArgs {
  cv: CVDocument;
  totalCvsCount: number;
  isSelected: boolean;
  t: (key: string) => string;
  onExportDocx: () => void;
  onDuplicate: () => void;
  onToggleCompare: () => void;
  onOpenPersonProfile: () => void;
  onRequestDelete: () => void;
}

export function buildCvMenuItems({
  cv,
  totalCvsCount,
  isSelected,
  t,
  onExportDocx,
  onDuplicate,
  onToggleCompare,
  onOpenPersonProfile,
  onRequestDelete,
}: BuildCvMenuItemsArgs): ActionMenuItem[] {
  return [
    {
      id: 'docx',
      label: 'DOCX',
      icon: <FileDown className="h-3.5 w-3.5" />,
      onSelect: onExportDocx,
    },
    {
      id: 'duplicate',
      label: t('common.duplicate'),
      icon: <Copy className="h-3.5 w-3.5" />,
      onSelect: onDuplicate,
    },
    ...(totalCvsCount >= 2
      ? [
          {
            id: 'compare',
            label: isSelected ? t('cvs.selected') : t('cvs.compare'),
            icon: <GitCompare className="h-3.5 w-3.5" />,
            onSelect: onToggleCompare,
          },
        ]
      : []),
    ...(cv.profileId
      ? [
          {
            id: 'open-profile',
            label: t('cvs.openPersonProfile'),
            icon: <UserCheck className="h-3.5 w-3.5" />,
            onSelect: onOpenPersonProfile,
          },
        ]
      : []),
    {
      id: 'delete',
      label: t('common.delete'),
      icon: <Trash2 className="h-3.5 w-3.5" />,
      dividerBefore: true,
      destructive: true,
      onSelect: onRequestDelete,
    },
  ];
}
