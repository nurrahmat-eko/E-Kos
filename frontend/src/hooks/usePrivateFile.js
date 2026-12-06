import { useEffect, useState } from 'react';
import { fetchPrivateFileBlob } from '@/services/fileService';

export function usePrivateFile(fileUrlOrCategory, maybeFilename) {
  const [state, setState] = useState({
    url: null,
    contentType: null,
    isLoading: false,
    error: null,
  });

  useEffect(() => {
    const hasTarget = maybeFilename
      ? Boolean(fileUrlOrCategory && maybeFilename)
      : Boolean(fileUrlOrCategory);

    if (!hasTarget) {
      setState({ url: null, contentType: null, isLoading: false, error: null });
      return undefined;
    }

    let cancelled = false;
    let objectUrl = null;

    setState({ url: null, contentType: null, isLoading: true, error: null });

    fetchPrivateFileBlob(fileUrlOrCategory, maybeFilename)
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
  }, [fileUrlOrCategory, maybeFilename]);

  return state;
}
