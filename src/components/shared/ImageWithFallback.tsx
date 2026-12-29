import React, { useState } from 'react';
import { MapPin } from 'lucide-react';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel = 'BhuSetu Corridor Visual',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`bg-[#EFEFEA] dark:bg-[#182536] border border-[#0B1524]/8 dark:border-slate-200/9 flex flex-col items-center justify-center p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <MapPin className="w-5 h-5 text-[#0F6B5C] dark:text-[#4CC4AE]/70 mb-2" />
        <span className="text-[12.5px] font-medium text-[#3A4352] dark:text-[#B9C5D4]">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
