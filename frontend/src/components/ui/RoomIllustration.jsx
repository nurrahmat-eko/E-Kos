function hashSeed(value) {
  const str = String(value || '');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function resolveVariant(variant, seed, label) {
  if (typeof variant === 'number' && Number.isFinite(variant)) {
    return ((Math.trunc(variant) % 5) + 5) % 5;
  }
  return hashSeed(seed || label || 'ekos') % 5;
}

function RoomLabel({ label, color = '#5D473A' }) {
  return (
    <text
      x="20"
      y="212"
      fontSize="12"
      fill={color}
      fontFamily="Segoe UI, sans-serif"
      fontWeight="600"
    >
      {label}
    </text>
  );
}

// Variant 0: Deluxe Kayu Hangat — jendela pagi di kanan, tempat tidur terracotta, lukisan & tanaman
function DeluxeWoodScene({ accent, label }) {
  return (
    <>
      <rect width="400" height="230" fill={accent || '#EFE2D3'} />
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
      <RoomLabel label={label} />
    </>
  );
}

// Variant 1: Studio Balkon Sage — pintu kaca balkon kiri dengan tirai sage, sprei sage, meja kerja & laptop kanan
function StudioSageScene({ accent, label }) {
  return (
    <>
      <rect width="400" height="230" fill={accent || '#E2EBE4'} />
      <rect x="0" y="162" width="400" height="68" fill="#CBB89D" />
      {/* Karpet bulat krem */}
      <ellipse cx="215" cy="192" rx="95" ry="18" fill="#F4EDE1" stroke="#DFD2BE" strokeWidth="2" />
      {/* Pintu kaca balkon kiri */}
      <rect x="24" y="20" width="84" height="142" rx="6" fill="#F7FBF8" stroke="#6E8274" strokeWidth="4" />
      <line x1="66" y1="20" x2="66" y2="162" stroke="#6E8274" strokeWidth="2.5" />
      <line x1="24" y1="108" x2="108" y2="108" stroke="#6E8274" strokeWidth="2" />
      {/* Tirai sage */}
      <path d="M18 18 L44 18 L36 164 L18 164 Z" fill="#5D7D67" opacity="0.9" />
      <path d="M92 18 L114 18 L114 164 L98 164 Z" fill="#5D7D67" opacity="0.9" />
      {/* Tempat tidur modern tengah */}
      <rect x="132" y="102" width="14" height="72" rx="4" fill="#7D5A44" />
      <rect x="146" y="128" width="136" height="40" rx="9" fill="#FFFDF9" stroke="#D2C8B8" strokeWidth="2" />
      <rect x="192" y="128" width="90" height="40" rx="9" fill="#5F8069" />
      <rect x="152" y="114" width="36" height="16" rx="7" fill="#EFE8DC" />
      <rect x="140" y="164" width="146" height="12" rx="4" fill="#7D5A44" />
      {/* Meja kerja & laptop di kanan */}
      <rect x="300" y="124" width="82" height="8" rx="3" fill="#8C6244" />
      <rect x="306" y="132" width="7" height="44" fill="#714D34" />
      <rect x="369" y="132" width="7" height="44" fill="#714D34" />
      <polygon points="322,124 352,124 358,100 328,100" fill="#4B5550" />
      <polygon points="326,121 350,121 355,103 331,103" fill="#DCE9E2" />
      <rect x="316" y="122" width="44" height="3" rx="1" fill="#3B423E" />
      {/* Poster dinding */}
      <rect x="176" y="38" width="64" height="44" rx="6" fill="#FFFDF8" stroke="#6E8274" strokeWidth="2.5" />
      <circle cx="208" cy="60" r="11" fill="#C97957" opacity="0.75" />
      <RoomLabel label={label} color="#3F5546" />
    </>
  );
}

// Variant 2: Minimalis Loft — jendela lengkung (arch) di tengah, rak buku gantung, lampu gantung & kursi sudut
function MinimalistLoftScene({ accent, label }) {
  return (
    <>
      <rect width="400" height="230" fill={accent || '#F1E8DA'} />
      <rect x="0" y="162" width="400" height="68" fill="#D4BE9E" />
      {/* Jendela lengkung di tengah */}
      <path d="M150 130 L150 64 A48 48 0 0 1 246 64 L246 130 Z" fill="#FFFDF7" stroke="#8C6447" strokeWidth="4" />
      <line x1="198" y1="16" x2="198" y2="130" stroke="#8C6447" strokeWidth="2.5" />
      <line x1="150" y1="84" x2="246" y2="84" stroke="#8C6447" strokeWidth="2.5" />
      {/* Lampu gantung hangat */}
      <line x1="312" y1="0" x2="312" y2="54" stroke="#5A4638" strokeWidth="2" />
      <path d="M294 70 L330 70 L321 52 L303 52 Z" fill="#D58936" />
      <circle cx="312" cy="84" r="24" fill="#FDE6A8" opacity="0.3" />
      {/* Rak gantung kayu & buku di kiri */}
      <rect x="34" y="64" width="84" height="7" rx="3" fill="#8C5B3C" />
      <rect x="42" y="42" width="12" height="22" rx="2" fill="#B85D3B" />
      <rect x="56" y="46" width="10" height="18" rx="2" fill="#4E6E58" />
      <rect x="68" y="40" width="12" height="24" rx="2" fill="#C99A5B" />
      <rect x="92" y="50" width="16" height="14" rx="3" fill="#6E503B" />
      {/* Kasur rendah gaya loft */}
      <rect x="32" y="136" width="212" height="36" rx="9" fill="#FFFDF9" stroke="#D9CCB9" strokeWidth="2" />
      <rect x="102" y="136" width="142" height="36" rx="9" fill="#C4874B" />
      <rect x="42" y="122" width="44" height="16" rx="8" fill="#EDE4D5" />
      <rect x="28" y="168" width="220" height="11" rx="4" fill="#7C5135" />
      {/* Kursi baca / armchair di kanan */}
      <rect x="292" y="132" width="66" height="34" rx="10" fill="#4E6E58" />
      <rect x="286" y="144" width="14" height="26" rx="5" fill="#3D5946" />
      <rect x="350" y="144" width="14" height="26" rx="5" fill="#3D5946" />
      <rect x="296" y="166" width="7" height="12" fill="#6E503B" />
      <rect x="347" y="166" width="7" height="12" fill="#6E503B" />
      <RoomLabel label={label} />
    </>
  );
}

// Variant 3: Cozy Terracotta — headboard panel kayu, cermin bundar & meja rias, tanaman tinggi
function CozyTerracottaScene({ accent, label }) {
  return (
    <>
      <rect width="400" height="230" fill={accent || '#F4E5DC'} />
      <rect x="0" y="162" width="400" height="68" fill="#D1B299" />
      {/* Panel kayu headboard penuh di kiri-tengah */}
      <rect x="74" y="58" width="174" height="92" rx="10" fill="#A5704F" />
      <line x1="118" y1="62" x2="118" y2="146" stroke="#8C5B3C" strokeWidth="2" />
      <line x1="162" y1="62" x2="162" y2="146" stroke="#8C5B3C" strokeWidth="2" />
      <line x1="206" y1="62" x2="206" y2="146" stroke="#8C5B3C" strokeWidth="2" />
      {/* Tempat tidur dengan sprei terracotta & bantal ganda */}
      <rect x="66" y="132" width="190" height="40" rx="10" fill="#FFFDF9" stroke="#DFCBBF" strokeWidth="2" />
      <rect x="110" y="132" width="146" height="40" rx="10" fill="#B85D3B" />
      <rect x="76" y="116" width="38" height="18" rx="8" fill="#F5ECE4" />
      <rect x="118" y="118" width="34" height="16" rx="7" fill="#E8D8CC" />
      <rect x="60" y="166" width="202" height="12" rx="4" fill="#7C4E34" />
      {/* Tanaman tinggi di sudut kiri */}
      <rect x="20" y="142" width="26" height="32" rx="6" fill="#C97957" />
      <ellipse cx="33" cy="112" rx="10" ry="26" fill="#4E6E58" />
      <ellipse cx="22" cy="122" rx="9" ry="18" fill="#63876E" />
      <ellipse cx="44" cy="122" rx="9" ry="18" fill="#63876E" />
      {/* Cermin bundar & meja rias di kanan */}
      <circle cx="326" cy="74" r="28" fill="#FFFDF9" stroke="#9B6E4C" strokeWidth="4" />
      <line x1="312" y1="62" x2="328" y2="78" stroke="#E8DED5" strokeWidth="3" />
      <rect x="284" y="124" width="84" height="12" rx="4" fill="#9B6E4C" />
      <rect x="292" y="136" width="7" height="40" fill="#7C553A" />
      <rect x="353" y="136" width="7" height="40" fill="#7C553A" />
      <rect x="308" y="108" width="16" height="16" rx="3" fill="#F8E2B0" />
      <RoomLabel label={label} />
    </>
  );
}

// Variant 4: Nordic Cream — jendela panorama lebar di atas daybed, meja belajar rapi di kanan
function NordicCreamScene({ accent, label }) {
  return (
    <>
      <rect width="400" height="230" fill={accent || '#EAE6DF'} />
      <rect x="0" y="162" width="400" height="68" fill="#D8C8B4" />
      {/* Jendela panorama horizontal */}
      <rect x="36" y="28" width="198" height="68" rx="8" fill="#F9FCFD" stroke="#857466" strokeWidth="4" />
      <line x1="102" y1="28" x2="102" y2="96" stroke="#857466" strokeWidth="2.5" />
      <line x1="168" y1="28" x2="168" y2="96" stroke="#857466" strokeWidth="2.5" />
      {/* Daybed dengan sprei slate-blue lembut */}
      <rect x="34" y="128" width="204" height="42" rx="9" fill="#FFFDF9" stroke="#D7CFC4" strokeWidth="2" />
      <rect x="88" y="128" width="150" height="42" rx="9" fill="#5D7B8C" />
      <rect x="42" y="114" width="42" height="16" rx="7" fill="#F3EFE8" />
      <rect x="28" y="166" width="216" height="12" rx="4" fill="#7D6B5D" />
      {/* Rak dinding kanan + jam dinding */}
      <circle cx="326" cy="48" r="18" fill="#FFFDF9" stroke="#7D6B5D" strokeWidth="3" />
      <line x1="326" y1="48" x2="326" y2="38" stroke="#2C221E" strokeWidth="2" />
      <line x1="326" y1="48" x2="334" y2="48" stroke="#B85D3B" strokeWidth="2" />
      {/* Meja belajar kanan + lampu meja + kursi */}
      <rect x="272" y="120" width="102" height="9" rx="3" fill="#9A7B63" />
      <rect x="280" y="129" width="7" height="48" fill="#7D624E" />
      <rect x="360" y="129" width="7" height="48" fill="#7D624E" />
      <rect x="336" y="98" width="18" height="22" rx="4" fill="#E6C27A" />
      <rect x="306" y="142" width="38" height="12" rx="5" fill="#4E6E58" />
      <rect x="321" y="154" width="8" height="22" fill="#5E524A" />
      <RoomLabel label={label} color="#4B443E" />
    </>
  );
}

const SCENES = [
  DeluxeWoodScene,
  StudioSageScene,
  MinimalistLoftScene,
  CozyTerracottaScene,
  NordicCreamScene,
];

export function RoomIllustration({ accent, label = 'Kamar Nyaman', variant, seed }) {
  const idx = resolveVariant(variant, seed, label);
  const Scene = SCENES[idx] || DeluxeWoodScene;

  return (
    <svg
      viewBox="0 0 400 230"
      style={{ width: '100%', height: '100%', display: 'block', objectFit: 'cover' }}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={label}
    >
      <Scene accent={accent} label={label} />
    </svg>
  );
}
