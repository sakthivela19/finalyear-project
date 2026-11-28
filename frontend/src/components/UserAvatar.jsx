import React from 'react';

/**
 * Male Citizen Vector Avatar
 */
export const MaleAvatarSvg = ({ className = '', style = {} }) => (
  <svg
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ width: '100%', height: '100%', display: 'block', ...style }}
  >
    <defs>
      <linearGradient id="maleBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#3b82f6" />
        <stop offset="50%" stopColor="#1d4ed8" />
        <stop offset="100%" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id="maleSkin" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#fed7aa" />
        <stop offset="100%" stopColor="#fba369" />
      </linearGradient>
      <linearGradient id="maleHair" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#1e293b" />
        <stop offset="100%" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id="maleShirt" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0284c7" />
        <stop offset="100%" stopColor="#0369a1" />
      </linearGradient>
      <filter id="avatarShadow" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="0" dy="2" stdDeviation="2" floodOpacity="0.25" />
      </filter>
    </defs>

    {/* Background Circle */}
    <circle cx="50" cy="50" r="48" fill="url(#maleBg)" />

    {/* Subtle Inner Glow Ring */}
    <circle cx="50" cy="50" r="46.5" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />

    {/* Clothes / Shirt */}
    <path
      d="M18 92 C22 74 34 68 50 68 C66 68 78 74 82 92 Z"
      fill="url(#maleShirt)"
      filter="url(#avatarShadow)"
    />
    {/* Shirt Collar V-neck */}
    <path d="M42 68 L50 82 L58 68 Z" fill="#e2e8f0" />
    <path d="M50 74 L50 92" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" />

    {/* Neck */}
    <path d="M42 54 L42 70 C42 72 58 72 58 70 L58 54 Z" fill="#fba369" />

    {/* Ears */}
    <ellipse cx="29" cy="46" rx="4.5" ry="6" fill="#fba369" />
    <ellipse cx="71" cy="46" rx="4.5" ry="6" fill="#fba369" />

    {/* Head / Face */}
    <path
      d="M32 40 C32 26 68 26 68 40 C68 54 62 62 50 62 C38 62 32 54 32 40 Z"
      fill="url(#maleSkin)"
      filter="url(#avatarShadow)"
    />

    {/* Eyes */}
    <circle cx="43" cy="44" r="2.2" fill="#0f172a" />
    <circle cx="57" cy="44" r="2.2" fill="#0f172a" />
    <circle cx="43.8" cy="43.2" r="0.7" fill="#ffffff" />
    <circle cx="57.8" cy="43.2" r="0.7" fill="#ffffff" />

    {/* Eyebrows */}
    <path d="M39 39 Q43 37 47 39" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    <path d="M53 39 Q57 37 61 39" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" fill="none" />

    {/* Nose */}
    <path d="M50 44 L50 49 L52 49" stroke="#ea580c" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.6" />

    {/* Friendly Smile */}
    <path d="M45 54 Q50 58 55 54" stroke="#c2410c" strokeWidth="1.8" strokeLinecap="round" fill="none" />

    {/* Male Hair Style (Modern side part / short crop) */}
    <path
      d="M30 38 C28 28 36 18 50 18 C64 18 72 26 71 36 C68 34 60 30 50 30 C38 30 33 34 30 38 Z"
      fill="url(#maleHair)"
    />
    {/* Left Hair Sideburn */}
    <path d="M30 36 L32 44 L34 40 Z" fill="url(#maleHair)" />
    {/* Right Hair Sideburn */}
    <path d="M70 36 L68 44 L66 40 Z" fill="url(#maleHair)" />
  </svg>
);

/**
 * Female Citizen Vector Avatar
 */
export const FemaleAvatarSvg = ({ className = '', style = {} }) => (
  <svg
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ width: '100%', height: '100%', display: 'block', ...style }}
  >
    <defs>
      <linearGradient id="femaleBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ec4899" />
        <stop offset="50%" stopColor="#8b5cf6" />
        <stop offset="100%" stopColor="#4c1d95" />
      </linearGradient>
      <linearGradient id="femaleSkin" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#ffedd5" />
        <stop offset="100%" stopColor="#fed7aa" />
      </linearGradient>
      <linearGradient id="femaleHair" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#1e1b4b" />
        <stop offset="100%" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id="femaleDress" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#059669" />
        <stop offset="100%" stopColor="#047857" />
      </linearGradient>
      <filter id="femaleShadow" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="0" dy="2" stdDeviation="2" floodOpacity="0.25" />
      </filter>
    </defs>

    {/* Background Circle */}
    <circle cx="50" cy="50" r="48" fill="url(#femaleBg)" />

    {/* Subtle Inner Glow Ring */}
    <circle cx="50" cy="50" r="46.5" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />

    {/* Long Flowing Hair Back Layer */}
    <path
      d="M24 45 C20 60 22 75 26 84 C30 84 34 70 34 60 C34 45 28 40 24 45 Z"
      fill="url(#femaleHair)"
    />
    <path
      d="M76 45 C80 60 78 75 74 84 C70 84 66 70 66 60 C66 45 72 40 76 45 Z"
      fill="url(#femaleHair)"
    />

    {/* Clothes / Traditional & Professional Kurti/Blouse */}
    <path
      d="M18 92 C22 74 34 68 50 68 C66 68 78 74 82 92 Z"
      fill="url(#femaleDress)"
      filter="url(#femaleShadow)"
    />
    {/* Gold Collar Trim Accent */}
    <path
      d="M38 68 Q50 78 62 68"
      stroke="#f59e0b"
      strokeWidth="2.5"
      strokeLinecap="round"
      fill="none"
    />
    <circle cx="50" cy="78" r="2" fill="#fbbf24" />

    {/* Neck */}
    <path d="M43 54 L43 70 C43 72 57 72 57 70 L57 54 Z" fill="#fed7aa" />

    {/* Ears */}
    <ellipse cx="30" cy="47" rx="4" ry="5.5" fill="#fed7aa" />
    <ellipse cx="70" cy="47" rx="4" ry="5.5" fill="#fed7aa" />

    {/* Gold Stud Earrings */}
    <circle cx="29" cy="50" r="2.2" fill="#fbbf24" stroke="#d97706" strokeWidth="0.5" />
    <circle cx="71" cy="50" r="2.2" fill="#fbbf24" stroke="#d97706" strokeWidth="0.5" />

    {/* Head / Face */}
    <path
      d="M33 41 C33 28 67 28 67 41 C67 54 61 62 50 62 C39 62 33 54 33 41 Z"
      fill="url(#femaleSkin)"
      filter="url(#femaleShadow)"
    />

    {/* Cheeks Blush */}
    <ellipse cx="38" cy="49" rx="3.5" ry="2" fill="#fb7185" opacity="0.35" />
    <ellipse cx="62" cy="49" rx="3.5" ry="2" fill="#fb7185" opacity="0.35" />

    {/* Eyes */}
    <ellipse cx="43" cy="44" rx="2.5" ry="2.2" fill="#0f172a" />
    <ellipse cx="57" cy="44" rx="2.5" ry="2.2" fill="#0f172a" />
    <circle cx="43.8" cy="43.2" r="0.8" fill="#ffffff" />
    <circle cx="57.8" cy="43.2" r="0.8" fill="#ffffff" />

    {/* Subtle Eyelashes */}
    <path d="M39 42 Q43 40 47 42" stroke="#0f172a" strokeWidth="1.4" strokeLinecap="round" fill="none" />
    <path d="M53 42 Q57 40 61 42" stroke="#0f172a" strokeWidth="1.4" strokeLinecap="round" fill="none" />

    {/* Eyebrows */}
    <path d="M39 38 Q43 35.5 47 38" stroke="#312e81" strokeWidth="1.4" strokeLinecap="round" fill="none" />
    <path d="M53 38 Q57 35.5 61 38" stroke="#312e81" strokeWidth="1.4" strokeLinecap="round" fill="none" />

    {/* Red Bindi / Pottu Accent */}
    <circle cx="50" cy="38" r="1.5" fill="#e11d48" />

    {/* Nose */}
    <path d="M50 44 L50 48 Q51.5 49 52 48" stroke="#ea580c" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.5" />

    {/* Gentle Rose Lips */}
    <path d="M45 54 Q50 58 55 54" stroke="#e11d48" strokeWidth="2.2" strokeLinecap="round" fill="none" />

    {/* Front Hair / Elegant Waves */}
    <path
      d="M28 40 C28 24 38 16 50 16 C62 16 72 24 72 40 C68 32 60 27 50 29 C40 27 32 32 28 40 Z"
      fill="url(#femaleHair)"
    />
    {/* Left Hair Sweeps */}
    <path d="M28 38 Q33 46 34 52" stroke="url(#femaleHair)" strokeWidth="4.5" strokeLinecap="round" fill="none" />
    {/* Right Hair Sweeps */}
    <path d="M72 38 Q67 46 66 52" stroke="url(#femaleHair)" strokeWidth="4.5" strokeLinecap="round" fill="none" />
  </svg>
);

/**
 * Universal/Default Citizen Vector Avatar
 */
export const DefaultAvatarSvg = ({ className = '', style = {} }) => (
  <svg
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ width: '100%', height: '100%', display: 'block', ...style }}
  >
    <defs>
      <linearGradient id="unisexBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#6366f1" />
        <stop offset="100%" stopColor="#06b6d4" />
      </linearGradient>
    </defs>
    <circle cx="50" cy="50" r="48" fill="url(#unisexBg)" />
    <circle cx="50" cy="50" r="46.5" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
    <path d="M22 88 C26 72 36 66 50 66 C64 66 74 72 78 88 Z" fill="#ffffff" opacity="0.9" />
    <circle cx="50" cy="42" r="16" fill="#ffffff" opacity="0.9" />
  </svg>
);

/**
 * Main UserAvatar Component
 * Selects avatar dynamically based on user's gender ('Male' or 'Female')
 */
const UserAvatar = ({
  user = null,
  gender = null,
  size = 'md',
  showBadge = false,
  className = '',
  style = {},
}) => {
  // Determine gender from explicit prop or user object
  const resolvedGender = (gender || user?.gender || '').trim().toLowerCase();
  const isFemale = resolvedGender === 'female';
  const isMale = resolvedGender === 'male';

  // Sizing definitions
  const sizeMap = {
    xs: { dim: '24px', radius: '6px', fontSize: '0.65rem' },
    sm: { dim: '32px', radius: '8px', fontSize: '0.75rem' },
    md: { dim: '44px', radius: '12px', fontSize: '0.9rem' },
    lg: { dim: '64px', radius: '16px', fontSize: '1.4rem' },
    xl: { dim: '88px', radius: '22px', fontSize: '1.9rem' },
    '2xl': { dim: '110px', radius: '28px', fontSize: '2.4rem' },
  };

  const currentSize = sizeMap[size] || sizeMap.md;

  return (
    <div
      className={`user-avatar-container ${className}`}
      style={{
        width: currentSize.dim,
        height: currentSize.dim,
        minWidth: currentSize.dim,
        minHeight: currentSize.dim,
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        userSelect: 'none',
        ...style,
      }}
      title={
        isFemale
          ? 'Female Citizen Profile / பெண் குடிமகன்'
          : isMale
          ? 'Male Citizen Profile / ஆண் குடிமகன்'
          : 'Citizen Profile / குடிமகன் சுயவிவரம்'
      }
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '50%',
          overflow: 'hidden',
          boxShadow: isFemale
            ? '0 4px 14px rgba(236, 72, 153, 0.35)'
            : isMale
            ? '0 4px 14px rgba(59, 130, 246, 0.35)'
            : '0 4px 14px rgba(99, 102, 241, 0.35)',
          border: isFemale
            ? '2px solid rgba(236, 72, 153, 0.6)'
            : isMale
            ? '2px solid rgba(59, 130, 246, 0.6)'
            : '2px solid rgba(99, 102, 241, 0.6)',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        {isFemale ? (
          <FemaleAvatarSvg />
        ) : isMale ? (
          <MaleAvatarSvg />
        ) : (
          <DefaultAvatarSvg />
        )}
      </div>

      {/* Optional Gender Indicator Badge (Mini dot on bottom corner) */}
      {showBadge && (
        <span
          style={{
            position: 'absolute',
            bottom: '-1px',
            right: '-1px',
            width: '11px',
            height: '11px',
            borderRadius: '50%',
            background: isFemale ? '#ec4899' : isMale ? '#3b82f6' : '#10b981',
            border: '2px solid #070d18',
            boxShadow: '0 0 6px currentColor',
          }}
        />
      )}
    </div>
  );
};

export default UserAvatar;
