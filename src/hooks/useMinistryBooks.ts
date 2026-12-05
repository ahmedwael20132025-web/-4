import { useEffect, useState } from 'react';
import { MINISTRY_BOOKS, MinistryBook } from '../data/ministryBooks';

interface MinistryResponse {
  ok?: boolean;
  books?: MinistryBook[];
  updatedAt?: number;
}

/**
 * كتب الوزارة: بتتحدث تلقائياً من المزامنة على الخادم (بما فيها أي ترم جديد ينشر)،
 * ولو الخادم مش متاح بنستخدم النسخة المحفوظة مع المشروع.
 */
export function useMinistryBooks() {
  const [books, setBooks] = useState<MinistryBook[]>(MINISTRY_BOOKS);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/ministry/books')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: MinistryResponse | null) => {
        if (!active || !data || !Array.isArray(data.books) || data.books.length === 0) return;
        setBooks(data.books);
        setUpdatedAt(typeof data.updatedAt === 'number' ? data.updatedAt : null);
        setLive(true);
      })
      .catch(() => {
        // نكمل بالنسخة المحفوظة داخل المشروع
      });
    return () => {
      active = false;
    };
  }, []);

  return { books, updatedAt, live };
}
