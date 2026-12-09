/**
 * Logo concepts. `variant` picks one; the chosen one becomes the default.
 * All use currentColor-free fixed colours so they read on light and dark backgrounds.
 */
export type LogoVariant = 'speech' | 'notes' | 'letter' | 'shapes' | 'orbit';

export const LOGO_VARIANTS: { id: LogoVariant; name: string; idea: string }[] = [
  { id: 'speech', name: 'Talking bubble', idea: 'A speech bubble that branches into smaller ideas' },
  { id: 'notes', name: 'Bubble with notes', idea: 'A bubble holding lines of text, linked to a smaller one: "information rich"' },
  { id: 'letter', name: 'Letter b', idea: 'A lowercase b drawn as a node and a line, simple and bold' },
  { id: 'shapes', name: 'Shape trio', idea: 'A circle, hexagon and diamond joined up, like your bubble shapes' },
  { id: 'orbit', name: 'Orbit', idea: 'A central bubble with a smaller idea circling it' },
];

export default function Logo({ size = 24, variant = 'speech' }: { size?: number; variant?: LogoVariant }) {
  const id = `lg-${variant}`;
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} role="img" aria-label="Bubblemap logo">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b82f6" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      {variant === 'speech' && (
        <>
          <path d="M8 18a12 11 0 1 1 6.5 9.8L8 31l2.2-6.6A11 11 0 0 1 8 18Z" fill={`url(#${id})`} />
          <path d="M31.5 24.5 36 31" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M33 13.5h5" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="39" cy="35" r="5" fill="#14b8a6" />
          <circle cx="41.5" cy="13.5" r="3.5" fill="#f59e0b" />
          <circle cx="15" cy="18" r="1.9" fill="#fff" />
          <circle cx="20" cy="18" r="1.9" fill="#fff" />
          <circle cx="25" cy="18" r="1.9" fill="#fff" />
        </>
      )}
      {variant === 'notes' && (
        <>
          <path d="M29 28 37 36" stroke="#94a3b8" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="4" y="6" width="30" height="26" rx="9" fill={`url(#${id})`} />
          <path d="M11 14h16M11 19h16M11 24h10" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity=".95" />
          <circle cx="39" cy="38" r="6" fill="#14b8a6" />
        </>
      )}
      {variant === 'letter' && (
        <>
          <path d="M15 9v24" stroke="#94a3b8" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="15" cy="8" r="5" fill="#14b8a6" />
          <circle cx="27" cy="31" r="12" fill={`url(#${id})`} />
          <circle cx="27" cy="31" r="4.5" fill="#fff" />
        </>
      )}
      {variant === 'shapes' && (
        <>
          <path d="M14 15 33 13M14 15 24 34M33 13 24 34" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="13" cy="15" r="8.5" fill={`url(#${id})`} />
          <polygon points="28,6 38,6 43,13 38,20 28,20 23,13" fill="#14b8a6" />
          <polygon points="24,25 32,34 24,43 16,34" fill="#f59e0b" />
        </>
      )}
      {variant === 'orbit' && (
        <>
          <ellipse cx="24" cy="24" rx="20" ry="11" fill="none" stroke="#94a3b8" strokeWidth="2" transform="rotate(-28 24 24)" opacity=".8" />
          <circle cx="24" cy="24" r="11" fill={`url(#${id})`} />
          <circle cx="40.5" cy="14" r="4.8" fill="#14b8a6" />
          <circle cx="8" cy="34.5" r="3" fill="#f59e0b" />
        </>
      )}
    </svg>
  );
}
