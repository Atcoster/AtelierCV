import { useParams } from 'react-router';
import { usePageTitle } from '@/contexts/auth-context';
import { CVEditorStudio } from '@/components/editor';
import { NotFoundPage } from './not-found-page';

/**
 * Visual CV editor studio route (`/editor/:id`).
 */
export function EditorPage() {
  usePageTitle('editor.title');
  const { id } = useParams<{ id: string }>();

  if (!id) {
    return <NotFoundPage />;
  }

  return <CVEditorStudio cvId={id} />;
}

export default EditorPage;
