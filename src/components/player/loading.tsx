import { PlayerNav } from "./nav";
import Loading from "@/app/loading";

export function PlayerLoading({ page }: { page: "play" | "profile" | "leaderboard" }) {
  return (
    <main className="player" aria-busy="true">
      <PlayerNav current={page} />
      <Loading />
      <div className="player-panel">
        <h1>{{ play: "Play", profile: "Profile", leaderboard: "Leaderboard" }[page]}</h1>
        <div className="player-placeholder" aria-hidden="true" />
      </div>
    </main>
  );
}
