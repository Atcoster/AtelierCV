import { useParams } from 'react-router';
import { usePageTitle } from '@/contexts/auth-context';
import { CoverLetterEditorClient } from '@/components/cover-letters/cover-letter-editor-client';
import { NotFoundPage } from './not-found-page';

/**
 * Cover letter studio detail route (`/cover-letters/:id`).
 */
export function CoverLetterDetailPage() {
  usePageTitle('coverLetters.title');
  const { id } = useParams<{ id: string }>();

  if (!id) {
    return <NotFoundPage />;
  }

  return <CoverLetterEditorClient id={id} />;
}

export default CoverLetterDetailPage;
