import * as React from 'react';
import type { JobApplication } from '@/types';

export function useApplicationsDnd(
  applications: JobApplication[],
  onDropStatus: (app: JobApplication, colId: string) => Promise<void>,
) {
  const [dragAppId, setDragAppId] = React.useState<string | null>(null);
  const [dragOverColId, setDragOverColId] = React.useState<string | null>(null);

  const handleCardDragStart = (
    event: React.DragEvent<HTMLDivElement>,
    appId: string,
  ) => {
    setDragAppId(appId);
    event.dataTransfer.setData('text/plain', appId);
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleCardDragEnd = () => {
    setDragAppId(null);
    setDragOverColId(null);
  };

  const handleColumnDragOver = (
    event: React.DragEvent<HTMLElement>,
    colId: string,
  ) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (dragOverColId !== colId) {
      setDragOverColId(colId);
    }
  };

  const handleColumnDrop = (
    event: React.DragEvent<HTMLElement>,
    colId: string,
  ) => {
    event.preventDefault();
    const droppedId = dragAppId || event.dataTransfer.getData('text/plain');
    setDragAppId(null);
    setDragOverColId(null);
    if (!droppedId) return;
    const dragged = applications.find((a) => a.id === droppedId);
    if (dragged) {
      void onDropStatus(dragged, colId);
    }
  };

  return {
    dragAppId,
    dragOverColId,
    setDragOverColId,
    handleCardDragStart,
    handleCardDragEnd,
    handleColumnDragOver,
    handleColumnDrop,
  };
}
