// Generates deterministic crisp SVG portrait avatars harmonizing with the warm pastel palette
const PALETTES = [
  ['#FFCED8', '#FFE8C4', '#B8325D'],
  ['#FFDDDD', '#FFF4DE', '#8F2D56'],
  ['#FFE8C4', '#FFCED8', '#9C4221'],
  ['#FFF4DE', '#FFCED8', '#6B2D48'],
  ['#FFCED8', '#FFDDDD', '#7C2D12'],
  ['#FFE8C4', '#FFF4DE', '#B8325D'],
];

export function generateAvatarDataUri(name: string, seedIndex = 0): string {
  const cleanName = (name || 'User').trim();
  const initials = cleanName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  let hash = seedIndex;
  for (let i = 0; i < cleanName.length; i++) {
    hash = (hash * 31 + cleanName.charCodeAt(i)) % 997;
  }
  const [bgA, bgB, ink] = PALETTES[hash % PALETTES.length];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgA}"/>
        <stop offset="100%" stop-color="${bgB}"/>
      </linearGradient>
    </defs>
    <rect width="240" height="240" fill="url(#g)"/>
    <circle cx="120" cy="96" r="42" fill="#FFFFFF" fill-opacity="0.55" stroke="${ink}" stroke-opacity="0.28" stroke-width="2"/>
    <path d="M50 216c9-38 35-58 70-58s61 20 70 58" fill="#FFFFFF" fill-opacity="0.5" stroke="${ink}" stroke-opacity="0.24" stroke-width="2"/>
    <text x="120" y="110" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, sans-serif" font-size="34" font-weight="800" fill="${ink}">${initials}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
