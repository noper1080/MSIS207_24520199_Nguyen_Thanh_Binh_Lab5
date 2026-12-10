import { useEffect, useState } from 'react';
import { useAppDispatch } from '../context/AppProvider.jsx';
import { fetchReels } from '../lib/api.js';

/**
 * Loads reels from the API into `evidenceList`. Abortable: a StrictMode remount or unmount
 * cancels the request, and AbortError is never shown.
 * @returns {{ status: 'loading' | 'ready' | 'error', error: string }}
 */
export function useReels() {
  const dispatch = useAppDispatch();
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetchReels(controller.signal)
      .then((reels) => {
        dispatch({ type: 'SET_EVIDENCE', payload: reels });
        setStatus('ready');
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message);
        setStatus('error');
      });
    return () => controller.abort();
  }, [dispatch]);

  return { status, error };
}
