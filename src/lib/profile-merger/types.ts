/** User-selected conflict resolution choices when merging a CareerProfile. */
export interface ProfileMergeChoices {
  headline?: 'keep' | 'incoming';
  summary?: 'keep' | 'incoming';
}
