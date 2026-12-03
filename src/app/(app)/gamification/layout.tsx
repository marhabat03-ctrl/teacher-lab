import { GameMusic } from "@/components/gamification/game-music";

/**
 * Shared layout for the games section: the music player lives here, so it starts when the
 * student opens «Ойын тапсырмалары» and keeps playing while moving between the list and games.
 */
export default function GamificationLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <GameMusic />
    </>
  );
}
