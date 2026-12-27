/** Dart, the paper-airplane coach. An original mark for this app. */
export function Mascot({ size = 36, mood = "calm" }: { size?: number; mood?: "calm" | "cheer" }) {
  return (
    <svg className="mascot" width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Dart the coach">
      <path d="M4 30 L60 6 L40 58 L30 36 Z" fill="var(--dart)" />
      <path d="M30 36 L60 6 L22 33 Z" fill="var(--dart-wing)" />
      <path d="M30 36 L33 48 L40 58 Z" fill="var(--dart-tail)" />
      <circle cx="41" cy="24" r="3" fill="#fff" />
      <circle cx="41.6" cy="24.4" r="1.5" fill="#14152b" />
      {mood === "cheer" ? (
        <path d="M44 31 q3 3 6 0" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M44 31 h5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
}
