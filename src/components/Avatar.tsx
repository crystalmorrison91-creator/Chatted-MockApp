import React, { useState, useEffect } from 'react';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  isOnline?: boolean;
  className?: string;
  border?: boolean;
  storyBorder?: boolean;
}

const sizeClasses = {
  xs: 'w-4 h-4 text-[9px]',
  sm: 'w-7 h-7 text-xs',
  md: 'w-9 h-9 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl font-bold',
  '2xl': 'w-28 h-28 text-3xl font-extrabold'
};

const getInitials = (name: string) => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

// Generates stable pleasant background gradient based on name hash
const getGradient = (name: string) => {
  const gradients = [
    'from-blue-500 to-indigo-600',
    'from-emerald-400 to-teal-600',
    'from-violet-500 to-purple-600',
    'from-rose-400 to-pink-600',
    'from-amber-400 to-orange-500',
    'from-cyan-400 to-blue-600'
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return gradients[Math.abs(hash) % gradients.length];
};

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 'md',
  isOnline,
  className = '',
  border = false,
  storyBorder = false
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const hasCustomSize = /\bw-|\bh-/.test(className);
  const sizeClass = hasCustomSize ? 'w-full h-full text-sm' : sizeClasses[size];

  return (
    <div className={`relative shrink-0 select-none aspect-square rounded-full ${className}`}>
      <div
        className={`relative rounded-full overflow-hidden aspect-square flex items-center justify-center font-medium ${sizeClass} ${
          storyBorder
            ? 'p-[1.5px] border-[1.5px] border-[#0084fe]/80'
            : border
              ? 'border border-white/90 dark:border-neutral-800'
              : ''
        }`}
      >
        {!hasError && src ? (
          <img
            src={src}
            alt={name}
            onError={() => setHasError(true)}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover rounded-full block"
          />
        ) : (
          <div
            className={`w-full h-full rounded-full bg-gradient-to-tr ${getGradient(
              name
            )} text-white flex items-center justify-center font-semibold`}
          >
            {getInitials(name)}
          </div>
        )}
      </div>

      {/* Online presence dot */}
      {isOnline && (
        <span
          className={`absolute bottom-0 right-0 rounded-full bg-[#31a24c] border-2 border-white dark:border-neutral-900 pointer-events-none ${
            size === 'xs' || size === 'sm' ? 'w-2 h-2' : size === 'md' ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'
          }`}
          title="Active now"
        />
      )}
    </div>
  );
};
