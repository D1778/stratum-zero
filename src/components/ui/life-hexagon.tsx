export function LifeHexagon({ filled = true, size = 20 }: { filled?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 1.7 21 7v10l-9 5.3L3 17V7Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill={filled ? "currentColor" : "none"}
        fillOpacity=".18"
      />
      {filled && <path d="m12 6.5 4.8 2.8v5.4L12 17.5l-4.8-2.8V9.3Z" fill="currentColor" />}
    </svg>
  );
}
