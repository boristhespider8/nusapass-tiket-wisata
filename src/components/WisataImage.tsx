"use client";

import { useState } from "react";
import { Mountain } from "lucide-react";

interface WisataImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function WisataImage({ src, alt, className = "" }: WisataImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0F4C45] via-[#17695E] to-[#D96B27] text-white/90 ${className}`}
      >
        <Mountain className="h-10 w-10 mb-2 opacity-80" />
        <span className="text-xs font-medium px-4 text-center line-clamp-1 opacity-90">
          {alt}
        </span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
