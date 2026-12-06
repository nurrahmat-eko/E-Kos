import { useEffect, useState } from 'react';
import { fetchPrivateFileBlob } from '@/services/fileService';

export function usePrivateFile(category, filename) {
  const [state, setState] = useState({
    url: null,
    contentType: null,
    isLoading: false,
    error: null,
  });

  useEffect(() => {
    if (!category || !filename) {
      setState({ url: null, contentType: null, isLoading: false, error: null });
      return undefined;
    }

    let cancelled = false;
    let objectUrl = null;

    setState({ url: null, contentType: null, isLoading: true, error: null });

    fetchPrivateFileBlob(category, filename)
      .then(({ blob, contentType }) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setState({ url: objectUrl, contentType, isLoading: false, error: null });
      })
      .catch(() => {
        if (cancelled) return;
        setState({
          url: null,
          contentType: null,
          isLoading: false,
          error: 'Berkas privat tidak dapat dimuat atau Anda tidak memiliki akses.',
        });
      });

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [category, filename]);

  return state;
}
