import React from 'react';

export type MintiMood = 'happy' | 'celebrate' | 'encourage' | 'focus';

interface MintiMascotProps {
  mood?: MintiMood;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const MintiMascot: React.FC<MintiMascotProps> = ({
  mood = 'happy',
  size = 'md',
  className = '',
}) => {
  const px = size === 'lg' ? 76 : size === 'sm' ? 44 : 58;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 100 100"
      aria-label="Linh vật nha khoa Minti"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id="mintiCrownGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#F0FDFA" />
          <stop offset="100%" stopColor="#CCFBF1" />
        </linearGradient>
      </defs>
      {/* Tooth crown silhouette */}
      <path
        d="M22 32 C22 14, 42 12, 50 20 C58 12, 78 14, 78 32 C78 52, 72 86, 62 86 C55 86, 54 68, 50 68 C46 68, 45 86, 38 86 C28 86, 22 52, 22 32 Z"
        fill="url(#mintiCrownGrad)"
        stroke="#0D9488"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Enamel specular highlight */}
      <path
        d="M31 24 C34 20, 39 20, 42 23"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.9"
      />
      {/* Cheeks */}
      <circle cx="31" cy="48" r="4.2" fill="#FDA4AF" opacity="0.65" />
      <circle cx="69" cy="48" r="4.2" fill="#FDA4AF" opacity="0.65" />

      {/* Eyes */}
      {mood === 'celebrate' ? (
        <>
          <path d="M33 41 Q38 34 43 41" fill="none" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M57 41 Q62 34 67 41" fill="none" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="38" cy="40" r="3.8" fill="#0F172A" />
          <circle cx="62" cy="40" r="3.8" fill="#0F172A" />
          <circle cx="39.3" cy="38.7" r="1.2" fill="#FFFFFF" />
          <circle cx="63.3" cy="38.7" r="1.2" fill="#FFFFFF" />
        </>
      )}

      {/* Mouth */}
      {mood === 'celebrate' ? (
        <path d="M39 50 Q50 63 61 50 Z" fill="#0F172A" />
      ) : mood === 'encourage' ? (
        <path d="M42 56 Q50 52 58 56" fill="none" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
      ) : mood === 'focus' ? (
        <line x1="43" y1="54" x2="57" y2="54" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
      ) : (
        <path d="M40 52 Q50 60 60 52" fill="none" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
      )}

      {/* Small clinical badge */}
      <rect x="57" y="61" width="17" height="12" rx="3" fill="#0F766E" />
      <text x="65.5" y="70" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#FFFFFF" fontFamily="monospace">
        Rx
      </text>
    </svg>
  );
};
