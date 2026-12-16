import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { getInitials } from '../../utils/formatters';

export const AvatarImage = ({
  src,
  name = 'Newton Academy',
  className = 'w-16 h-16 rounded-full',
  textClassName = 'text-lg',
}) => {
  const [failedSrc, setFailedSrc] = useState(null);

  if (!src || failedSrc === src) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-slate-800 to-slate-900 text-gold-light flex items-center justify-center font-serif font-semibold select-none border border-gold/30 shrink-0`}
        aria-label={name}
      >
        <span className={textClassName}>{getInitials(name)}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      onError={() => setFailedSrc(src)}
      className={`${className} object-cover object-top shrink-0`}
      loading="lazy"
    />
  );
};

export const SafeMediaImage = ({
  src,
  alt = 'Newton Academy media',
  className = 'w-full h-48 object-cover',
  placeholderLabel = 'Newton Academy',
  fallbackSrc = null,
}) => {
  const [failedUrls, setFailedUrls] = useState({});

  const activeSrc =
    src && !failedUrls[src]
      ? src
      : fallbackSrc && !failedUrls[fallbackSrc]
      ? fallbackSrc
      : null;

  if (!activeSrc) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-slate-100 via-slate-50 to-amber-50/60 border border-slate-200/80 flex flex-col items-center justify-center text-slate-400 p-4 text-center`}
      >
        <ImageIcon className="w-8 h-8 text-gold/70 mb-2" strokeWidth={1.5} />
        <span className="text-xs font-medium tracking-wide uppercase text-slate-500">
          {placeholderLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      onError={() => setFailedUrls((prev) => ({ ...prev, [activeSrc]: true }))}
      className={className}
      loading="lazy"
    />
  );
};

export const SchoolLogo = ({
  src = 'https://api.nextvalley.in/uploads/app_image/logo-8.png?v=1797159664',
  fallbackSrc = '/logo-small-15.png',
  alt = 'Newton Academy Logo',
  className = 'h-11 w-auto',
}) => {
  const [failedUrls, setFailedUrls] = useState({});

  const activeSrc =
    src && !failedUrls[src]
      ? src
      : fallbackSrc && !failedUrls[fallbackSrc]
      ? fallbackSrc
      : null;

  if (!activeSrc) {
    return (
      <div className="h-11 w-11 rounded-xl bg-slate-900 text-gold flex items-center justify-center font-serif font-bold text-lg border border-gold/40">
        NA
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      className={`${className} object-contain`}
      onError={() => setFailedUrls((prev) => ({ ...prev, [activeSrc]: true }))}
    />
  );
};
