import React, {useState} from 'react';
import {Player, Team} from '../types/football';

interface TeamCrestProps {
  team?: Team;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-6 h-6 text-[9px]',
  sm: 'w-8 h-8 text-[10px]',
  md: 'w-11 h-11 text-xs',
  lg: 'w-14 h-14 text-sm',
  xl: 'w-18 h-18 text-base',
};

export const TeamCrest: React.FC<TeamCrestProps> = ({
  team,
  size = 'md',
  className = '',
}) => {
  const primary = team?.primaryColor ?? '#0E7A45';
  const secondary = team?.secondaryColor ?? '#FFFFFF';
  const shortName = team?.shortName ?? 'FC';
  const style = team?.crestStyle ?? 'shield';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${SIZE_MAP[size]} ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-xs">
        {style === 'circle' && (
          <>
            <circle cx="24" cy="24" r="21" fill={primary} stroke={secondary} strokeWidth="2.5" />
            <circle cx="24" cy="24" r="16" fill="none" stroke={secondary} strokeOpacity="0.35" strokeWidth="1.2" />
          </>
        )}
        {style === 'diamond' && (
          <>
            <polygon
              points="24,3 45,24 24,45 3,24"
              fill={primary}
              stroke={secondary}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </>
        )}
        {style === 'stripes' && (
          <>
            <defs>
              <clipPath id={`clip-${team?.id ?? 'def'}`}>
                <path d="M8 7 H40 V25 C40 35 24 44 24 44 C24 44 8 35 8 25 Z" />
              </clipPath>
            </defs>
            <path
              d="M8 7 H40 V25 C40 35 24 44 24 44 C24 44 8 35 8 25 Z"
              fill={primary}
            />
            <g clipPath={`url(#clip-${team?.id ?? 'def'})`}>
              <rect x="17" y="6" width="5" height="40" fill={secondary} fillOpacity="0.22" />
              <rect x="27" y="6" width="5" height="40" fill={secondary} fillOpacity="0.22" />
            </g>
            <path
              d="M8 7 H40 V25 C40 35 24 44 24 44 C24 44 8 35 8 25 Z"
              fill="none"
              stroke={secondary}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </>
        )}
        {style === 'star' && (
          <>
            <path
              d="M8 7 H40 V25 C40 35 24 44 24 44 C24 44 8 35 8 25 Z"
              fill={primary}
              stroke={secondary}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <polygon
              points="24,10 26.2,15 31.5,15.5 27.4,19 28.6,24 24,21.2 19.4,24 20.6,19 16.5,15.5 21.8,15"
              fill={secondary}
              fillOpacity="0.25"
            />
          </>
        )}
        {style === 'chevron' && (
          <>
            <path
              d="M8 7 H40 V25 C40 35 24 44 24 44 C24 44 8 35 8 25 Z"
              fill={primary}
              stroke={secondary}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M11 26 L24 35 L37 26"
              fill="none"
              stroke={secondary}
              strokeOpacity="0.35"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
        {style === 'shield' && (
          <>
            <path
              d="M8 7 H40 V25 C40 35 24 44 24 44 C24 44 8 35 8 25 Z"
              fill={primary}
              stroke={secondary}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M12 11 H36 V24 C36 31.5 24 39 24 39 C24 39 12 31.5 12 24 Z"
              fill="none"
              stroke={secondary}
              strokeOpacity="0.28"
              strokeWidth="1.2"
            />
          </>
        )}
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-display font-bold tracking-wider"
        style={{color: '#FFFFFF', textShadow: '0 1px 2px rgba(0,0,0,0.45)'}}
      >
        {shortName.slice(0, 3).toUpperCase()}
      </span>
    </div>
  );
};

interface PlayerAvatarProps {
  player: Player;
  team?: Team;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const AVATAR_SIZE = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-20 h-20 text-xl',
};

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  player,
  team,
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const bg = team?.primaryColor ?? '#0E7A45';

  if (player.avatarUrl && !imgError) {
    return (
      <div
        className={`relative rounded-full overflow-hidden shrink-0 border border-emerald-950/15 dark:border-emerald-400/20 bg-emerald-950 ${AVATAR_SIZE[size]} ${className}`}
      >
        <img
          src={player.avatarUrl}
          alt={player.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
        <span
          className="absolute bottom-0 right-0 px-1 py-px text-[9px] font-mono-tabular font-bold rounded-tl-md text-white leading-none"
          style={{backgroundColor: bg}}
        >
          {player.jerseyNumber}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative rounded-full shrink-0 flex items-center justify-center font-display font-bold text-white shadow-xs border border-white/25 ${AVATAR_SIZE[size]} ${className}`}
      style={{
        background: `linear-gradient(145deg, ${bg}, #062416)`,
      }}
      aria-label={`${player.name} #${player.jerseyNumber}`}
    >
      <span className="leading-none">#{player.jerseyNumber}</span>
    </div>
  );
};
