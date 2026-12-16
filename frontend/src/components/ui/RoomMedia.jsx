import { useEffect, useState } from 'react';
import { resolvePublicFileUrl } from '@/services/fileService';
import { RoomIllustration } from '@/components/ui/RoomIllustration';

const MIN_REAL_PHOTO_PX = 64;

const FALLBACK_PHOTOS = [
  '/images/rooms/room-1.jpg',
  '/images/rooms/room-2.jpg',
  '/images/rooms/room-3.jpg',
  '/images/rooms/room-4.jpg',
  '/images/rooms/room-5.jpg',
];

function hashSeed(value) {
  const str = String(value || '');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function resolveIndex(variant, seed, label) {
  const count = FALLBACK_PHOTOS.length;
  if (typeof variant === 'number' && Number.isFinite(variant)) {
    return ((Math.trunc(variant) % count) + count) % count;
  }
  return hashSeed(seed || label || 'ekos') % count;
}

export function RoomMedia({ photoUrl, alt, label, seed, variant, style }) {
  const resolvedUrl = photoUrl ? resolvePublicFileUrl(photoUrl) : null;
  const [verifiedUrl, setVerifiedUrl] = useState(null);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setVerifiedUrl(null);
    setFallbackFailed(false);

    if (!resolvedUrl) return undefined;

    const probe = new window.Image();
    probe.onload = () => {
      if (
        !cancelled &&
        probe.naturalWidth >= MIN_REAL_PHOTO_PX &&
        probe.naturalHeight >= MIN_REAL_PHOTO_PX
      ) {
        setVerifiedUrl(resolvedUrl);
      }
    };
    probe.src = resolvedUrl;

    return () => {
      cancelled = true;
    };
  }, [resolvedUrl]);

  const idx = resolveIndex(variant, seed, label);

  if (verifiedUrl) {
    return (
      <img
        src={verifiedUrl}
        alt={alt || label || 'Foto kamar'}
        style={{ width: '100%', height: '100%', objectFit: 'cover', ...style }}
      />
    );
  }

  if (!fallbackFailed) {
    return (
      <img
        src={FALLBACK_PHOTOS[idx]}
        alt={alt || label || 'Foto kamar'}
        style={{ width: '100%', height: '100%', objectFit: 'cover', ...style }}
        onError={() => setFallbackFailed(true)}
      />
    );
  }

  return <RoomIllustration variant={idx} seed={seed} label={label} />;
}
