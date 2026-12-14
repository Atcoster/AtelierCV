export async function toggleTemplateFavoriteApi(
  templateId: string,
  fallbackError: string,
): Promise<string[] | undefined> {
  const res = await fetch('/api/templates/favorites', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ templateId }),
  });
  if (!res.ok) {
    throw new Error(fallbackError);
  }
  const data = (await res.json()) as { favorites?: string[]; isFavorite?: boolean };
  return Array.isArray(data.favorites) ? data.favorites : undefined;
}

export async function fetchTemplateFavoritesApi(
  fallbackError: string,
): Promise<string[] | undefined> {
  const res = await fetch('/api/templates/favorites');
  if (!res.ok) {
    throw new Error(fallbackError);
  }
  const data = (await res.json()) as { favorites?: string[] };
  return Array.isArray(data.favorites) ? data.favorites : undefined;
}

export async function deleteCustomTemplateApi(
  templateId: string,
  fallbackError: string,
): Promise<void> {
  const res = await fetch(`/api/templates/custom/${encodeURIComponent(templateId)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || fallbackError);
  }
}
