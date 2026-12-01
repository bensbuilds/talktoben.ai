/**
 * TalkToBen brand mark — lowercase b in a circular chat bubble (no tile).
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden
    >
      <circle cx="16.5" cy="14.2" r="12.2" fill="currentColor" />
      <path
        fill="currentColor"
        d="M9.2 22.8c-.2 1.9-1.5 4.4-3.6 6.2 2.4-.35 4.55-1.55 5.9-3.35.55-.7.95-1.45 1.15-2.2-.95.05-1.95-.15-3.45-.65z"
      />
      <text
        x="16.2"
        y="19.2"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
        fontSize="15"
        fontWeight="600"
        fill="#ffffff"
      >
        b
      </text>
    </svg>
  );
}
