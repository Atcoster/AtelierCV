import { usePageTitle } from '@/contexts/auth-context';
import { CareerToolsClient } from '@/components/career-tools/career-tools-client';

/**
 * Career intelligence tools suite route (`/tools`).
 */
export function ToolsPage() {
  usePageTitle('tools.title');
  return <CareerToolsClient />;
}

export default ToolsPage;
