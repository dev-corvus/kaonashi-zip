import React from 'react';

interface LogoPonteSaudeProps {
  className?: string;
  invertido?: boolean;
}

export const LogoPonteSaude: React.FC<LogoPonteSaudeProps> = ({
  className = 'h-8 w-16',
  invertido = false,
}) => {
  const corPrincipal = invertido ? '#ffffff' : '#1b494a';
  const corSecundaria = invertido ? 'rgba(255, 255, 255, 0.72)' : '#528a8c';

  return (
    <svg
      viewBox="0 0 180 86"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M21 31.5C64 13.5 116 13.5 159 31.5V39.5C116 21.5 64 21.5 21 39.5V31.5Z"
        fill={corSecundaria}
      />
      <path
        d="M21 37.5C64 19.5 116 19.5 159 37.5V42.5C116 24.5 64 24.5 21 42.5V37.5Z"
        fill={corPrincipal}
      />
      <path d="M61 28H70V52H61V28Z" fill={corPrincipal} />
      <path d="M110 28H119V52H110V28Z" fill={corPrincipal} />
      <path
        d="M18 55.5C64 36.5 116 36.5 162 55.5V67C116 48 64 48 18 67V55.5Z"
        fill={corPrincipal}
      />
      <path
        d="M11 33.5C11 30.8 14.5 28.5 18.5 28.5C21.2 28.5 23 30 23 32.5V66.5H11V33.5Z"
        fill={corPrincipal}
      />
      <rect x="8.5" y="63.5" width="16.5" height="5" rx="2.5" fill={corPrincipal} />
      <path
        d="M157 32.5C157 30 158.8 28.5 161.5 28.5C165.5 28.5 169 30.8 169 33.5V66.5H157V32.5Z"
        fill={corPrincipal}
      />
      <rect x="155" y="63.5" width="16.5" height="5" rx="2.5" fill={corPrincipal} />
      <path
        d="M34 75.5C50 61.5 72 58.5 94 66.5C115 74 132 75 148 68C134 79.5 114 82 91 74C70 66.5 51 67.5 34 75.5Z"
        fill={corSecundaria}
      />
    </svg>
  );
};
