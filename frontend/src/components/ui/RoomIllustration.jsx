export function RoomIllustration({ accent = '#E9D9C8', label = 'Kamar Nyaman' }) {
  return (
    <svg
      viewBox="0 0 400 230"
      style={{ width: '100%', height: '100%', display: 'block', objectFit: 'cover' }}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={label}
    >
      <rect width="400" height="230" fill={accent} />
      <rect x="0" y="160" width="400" height="70" fill="#D5BC9F" />
      <polygon points="240,22 355,22 310,160 185,160" fill="#FFF9EE" opacity="0.45" />
      <rect x="245" y="26" width="106" height="88" rx="8" fill="#FFFDF8" stroke="#9B6E4C" strokeWidth="5" />
      <line x1="298" y1="26" x2="298" y2="114" stroke="#9B6E4C" strokeWidth="3" />
      <line x1="245" y1="70" x2="351" y2="70" stroke="#9B6E4C" strokeWidth="3" />
      <rect x="330" y="142" width="26" height="24" rx="6" fill="#B85D3B" />
      <ellipse cx="343" cy="130" rx="18" ry="14" fill="#4E6E58" />
      <ellipse cx="332" cy="136" rx="11" ry="9" fill="#63876E" />
      <rect x="34" y="110" width="16" height="70" rx="4" fill="#8C5B3C" />
      <rect x="50" y="132" width="196" height="42" rx="10" fill="#FFFDF9" stroke="#D9CCB9" strokeWidth="2" />
      <rect x="115" y="132" width="131" height="42" rx="10" fill="#C97957" />
      <rect x="58" y="118" width="46" height="17" rx="8" fill="#F2ECE3" />
      <rect x="44" y="168" width="208" height="13" rx="4" fill="#8C5B3C" />
      <rect x="262" y="140" width="46" height="40" rx="6" fill="#A57452" />
      <rect x="282" y="124" width="6" height="16" fill="#6E503B" />
      <path d="M270 126 L300 126 L294 109 L276 109 Z" fill="#F8E2B0" />
      <circle cx="285" cy="120" r="22" fill="#FDE6A8" opacity="0.28" />
      <rect x="92" y="40" width="54" height="40" rx="5" fill="#FFFDF8" stroke="#A57452" strokeWidth="3" />
      <circle cx="110" cy="55" r="5" fill="#C97957" opacity="0.8" />
      <path d="M98 74 L114 59 L126 69 L134 63 L142 74 Z" fill="#4E6E58" opacity="0.75" />
      <text x="20" y="212" fontSize="12" fill="#5D473A" fontFamily="Segoe UI, sans-serif" fontWeight="600">
        {label}
      </text>
    </svg>
  );
}
