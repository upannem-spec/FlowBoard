import { useEffect } from 'react';

const BASE = 'FlowBoard';

/**
 * Keeps the browser tab title in sync with the current screen. Called from
 * every page so a bookmark or a history entry is readable.
 */
export default function useDocumentTitle(title) {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} · ${BASE}` : BASE;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
