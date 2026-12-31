import { useState, useEffect } from 'react';
import { BookOpen } from 'lucide-react';
import { COVER_PALETTES } from '../../lib/constants';

export interface OtakuCoverProps {
  title: string;
  type: string;
  coverUrl: string;
  paletteIdx: number;
  className?: string;
}

export function OtakuCover({ title, type, coverUrl, paletteIdx, className = '' }: OtakuCoverProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [coverUrl]);

  const palette = COVER_PALETTES[paletteIdx % COVER_PALETTES.length];
  const hasImage = Boolean(coverUrl) && !imgError;

  if (hasImage) {
    return (
      <div className={`relative aspect-[3/4] w-full overflow-hidden bg-surface-muted ${className}`}>
        <img
          src={coverUrl}
          alt={title}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={`aspect-[3/4] w-full flex flex-col justify-between p-4 ${palette.bg} ${palette.text} ${className}`}
    >
      <div className="flex items-center justify-between">
        <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded ${palette.accent} text-white`}>
          {type}
        </span>
        <BookOpen className="w-4 h-4 opacity-70" />
      </div>
      <div>
        <p className="font-bold text-sm leading-snug line-clamp-3">{title}</p>
        <p className="text-[11px] opacity-70 mt-1">Cover placeholder</p>
      </div>
    </div>
  );
}
