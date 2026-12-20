import { Link } from 'react-router-dom';

interface BrandLogoProps {
  to?: string;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export function BrandLogo({ to = '/', size = 'md', showTagline = false }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group">
      <div
        className={`${iconSize} relative flex items-center justify-center rounded-xl bg-gradient-to-br from-[#FFCED8] to-[#FFE8C4] p-[1.5px] shadow-md shadow-[#D94B78]/15 transition-transform duration-300 group-hover:scale-105`}
      >
        <div className="flex h-full w-full items-center justify-center rounded-[10.5px] bg-[#1F1718]">
          <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none">
            <path
              d="M5 13.5L14 6l9 7.5V22a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 5 22v-8.5Z"
              stroke="#FFF4DE"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <circle cx="11.5" cy="15.5" r="2.2" fill="#FFCED8" />
            <circle cx="16.5" cy="15.5" r="2.2" fill="#FFE8C4" />
          </svg>
        </div>
      </div>
      <div className="flex flex-col">
        <span className={`${textSize} font-display font-extrabold tracking-tight text-[#1F1718]`}>
          ROOM<span className="text-[#B8325D]">MATE</span>
        </span>
        {showTagline && (
          <span className="text-[11px] text-[#6E5A5C] -mt-0.5">
            Find Your People. Share Your Space.
          </span>
        )}
      </div>
    </Link>
  );
}
