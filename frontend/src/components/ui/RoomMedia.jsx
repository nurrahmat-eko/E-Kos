import { useEffect, useState } from 'react';
import { resolvePublicFileUrl } from '@/services/fileService';
import { RoomIllustration } from '@/components/ui/RoomIllustration';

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
  const [stage, setStage] = useState(photoUrl ? 0 : 1);

  useEffect(() => {
    setStage(photoUrl ? 0 : 1);
  }, [photoUrl]);

  const idx = resolveIndex(variant, seed, label);
  const resolvedUrl = photoUrl ? resolvePublicFileUrl(photoUrl) : null;

  if (resolvedUrl && stage === 0) {
    return (
      <img
        src={resolvedUrl}
        alt={alt || label || 'Foto kamar'}
        style={{ width: '100%', height: '100%', objectFit: 'cover', ...style }}
        onError={() => setStage(1)}
      />
    );
  }

  if (stage <= 1) {
    return (
      <img
        src={FALLBACK_PHOTOS[idx]}
        alt={alt || label || 'Foto kamar'}
        style={{ width: '100%', height: '100%', objectFit: 'cover', ...style }}
        onError={() => setStage(2)}
      />
    );
  }

  return <RoomIllustration variant={idx} seed={seed} label={label} />;
}
