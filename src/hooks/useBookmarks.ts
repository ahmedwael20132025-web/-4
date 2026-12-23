import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'fahhemny_bookmarks_v1';

function readBookmarks(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && id.length > 0).slice(0, 100);
  } catch {
    return [];
  }
}

export function useBookmarks() {
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => readBookmarks());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarkedIds));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [bookmarkedIds]);

  const toggleBookmark = useCallback((lessonId: string) => {
    if (!lessonId) return;
    setBookmarkedIds((prev) =>
      prev.includes(lessonId) ? prev.filter((id) => id !== lessonId) : [lessonId, ...prev].slice(0, 100),
    );
  }, []);

  const isBookmarked = useCallback(
    (lessonId: string) => bookmarkedIds.includes(lessonId),
    [bookmarkedIds],
  );

  return { bookmarkedIds, toggleBookmark, isBookmarked };
}
