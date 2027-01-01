import { useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import type { Game } from '../types/game';

interface GameCoverProps {
  game: Game;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
}

export function GameCover({
  game,
  className = '',
  imageClassName = '',
  priority = false,
}: GameCoverProps) {
  const [failed, setFailed] = useState(false);

  const showImage = !failed && Boolean(game.thumbnail);

  return (
    <div
      className={`relative overflow-hidden bg-zinc-900 ${className}`}
      style={{ background: game.fallbackGradient }}
    >
      {showImage ? (
        <img
          src={game.thumbnail}
          alt={`${game.title} cover art`}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${imageClassName}`}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-6 text-center">
          <Gamepad2 className="h-8 w-8 text-zinc-300/60" aria-hidden="true" />
          <span className="font-display text-lg font-semibold tracking-tight text-zinc-100/90">
            {game.title}
          </span>
        </div>
      )}
    </div>
  );
}
