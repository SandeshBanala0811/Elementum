import type { CosmicOrigin } from '../data/types';

export function CosmicOriginIcon({
  origin,
  accentColor,
}: {
  origin: CosmicOrigin;
  accentColor: string;
}) {
  return (
    <svg
      viewBox="0 0 40 40"
      className="w-9 h-9 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="20"
        cy="20"
        r="18"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1"
      />
      {origin === 'big-bang' && (
        <g stroke={accentColor} strokeWidth="1.5" strokeLinecap="round">
          <circle cx="20" cy="20" r="3" fill={accentColor} />
          <line x1="20" y1="7" x2="20" y2="13" />
          <line x1="20" y1="27" x2="20" y2="33" />
          <line x1="7" y1="20" x2="13" y2="20" />
          <line x1="27" y1="20" x2="33" y2="20" />
          <line x1="11" y1="11" x2="15" y2="15" />
          <line x1="25" y1="25" x2="29" y2="29" />
          <line x1="29" y1="11" x2="25" y2="15" />
          <line x1="15" y1="25" x2="11" y2="29" />
        </g>
      )}
      {origin === 'cosmic-ray-fission' && (
        <g stroke={accentColor} strokeWidth="1.4" strokeLinecap="round">
          <path d="M9 11 L19 19" />
          <path d="M21 21 L31 12" />
          <path d="M21 21 L29 30" />
          <circle cx="20" cy="20" r="3" fill={accentColor} />
        </g>
      )}
      {origin === 'dying-low-mass-stars' && (
        <g stroke={accentColor} strokeWidth="1.3">
          <circle cx="20" cy="20" r="4.5" fill={accentColor} fillOpacity="0.85" />
          <circle cx="20" cy="20" r="9.5" strokeOpacity="0.65" strokeDasharray="3 2" />
          <circle cx="20" cy="20" r="14" strokeOpacity="0.35" />
        </g>
      )}
      {origin === 'exploding-massive-stars' && (
        <g stroke={accentColor} strokeWidth="1.4" strokeLinecap="round">
          <polygon
            points="20,7 23,16 32,14 25,21 31,29 21,25 14,32 16,22 8,19 16,15"
            fill={accentColor}
            fillOpacity="0.22"
          />
          <circle cx="20" cy="20" r="2.5" fill={accentColor} />
        </g>
      )}
      {origin === 'merging-neutron-stars' && (
        <g stroke={accentColor} strokeWidth="1.4">
          <path d="M12 20 A8 8 0 0 1 26 14" strokeLinecap="round" />
          <path d="M28 20 A8 8 0 0 1 14 26" strokeLinecap="round" />
          <circle cx="16.5" cy="18.5" r="2.6" fill={accentColor} />
          <circle cx="23.5" cy="21.5" r="2.6" fill="#F4F7FC" stroke="none" />
        </g>
      )}
      {origin === 'human-made' && (
        <g stroke={accentColor} strokeWidth="1.4">
          <ellipse cx="20" cy="20" rx="13" ry="6" transform="rotate(-25 20 20)" />
          <ellipse cx="20" cy="20" rx="13" ry="6" transform="rotate(25 20 20)" strokeOpacity="0.55" />
          <circle cx="20" cy="20" r="2.5" fill={accentColor} />
        </g>
      )}
    </svg>
  );
}
