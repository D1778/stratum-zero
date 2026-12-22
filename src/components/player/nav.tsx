import Link from "next/link";
import { CircleUserRound, Trophy, Play, Orbit } from "lucide-react";
export function PlayerNav({ current }: { current: "profile" | "leaderboard" | "play" }) {
  const links = [
    ["play", "Play", Play],
    ["studio", "Studio", Orbit],
    ["profile", "Profile", CircleUserRound],
    ["leaderboard", "Leaderboard", Trophy],
  ] as const;
  return (
    <nav className="player-nav" aria-label="Player">
      {links
        .filter(([id]) => current !== "play" || id !== "play")
        .map(([id, title, Icon]) => (
          <Link
            key={id}
            href={"/" + id}
            prefetch={false}
            aria-current={current === id ? "page" : undefined}
          >
            <Icon size={16} aria-hidden />
            {title}
          </Link>
        ))}
    </nav>
  );
}
