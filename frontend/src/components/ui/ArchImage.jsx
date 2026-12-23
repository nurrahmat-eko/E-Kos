import { useEffect, useState } from 'react';

const VARIANT_CLASSES = {
  arch: '',
  hero: 'rk-arch--hero',
  thumb: 'rk-arch--thumb',
};

export function ArchImage({
  src,
  alt = '',
  fallbackLabel,
  variant = 'arch',
  height,
  className = '',
  style,
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const showImage = Boolean(src) && !failed;
  const classes = ['rk-arch', VARIANT_CLASSES[variant] || '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={classes}
      style={{ ...(height ? { height } : {}), ...style }}
      role={!showImage && (fallbackLabel || alt) ? 'img' : undefined}
      aria-label={!showImage ? fallbackLabel || alt : undefined}
    >
      {showImage ? (
        <img
          src={src}
          alt={alt}
          className="rk-arch-img"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="rk-arch-fallback">{fallbackLabel || alt}</span>
      )}
    </div>
  );
}
