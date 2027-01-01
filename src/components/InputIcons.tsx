import { Gamepad2, Monitor, Smartphone } from 'lucide-react';
import type { InputSupport } from '../types/game';

interface InputIconProps {
  input: InputSupport;
  className?: string;
}

export function InputIcon({ input, className = 'h-3.5 w-3.5' }: InputIconProps) {
  if (input === 'Desktop') {
    return <Monitor className={className} aria-hidden="true" />;
  }
  if (input === 'Mobile Touch') {
    return <Smartphone className={className} aria-hidden="true" />;
  }
  return <Gamepad2 className={className} aria-hidden="true" />;
}

interface InputIconListProps {
  inputs: InputSupport[];
  showLabels?: boolean;
  className?: string;
}

export function InputIconList({
  inputs,
  showLabels = false,
  className = '',
}: InputIconListProps) {
  return (
    <div
      className={`flex flex-wrap items-center gap-2.5 text-zinc-400 ${className}`}
      aria-label={`Supported inputs: ${inputs.join(', ')}`}
    >
      {inputs.map((input) => (
        <span
          key={input}
          title={input}
          className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0"
        >
          <InputIcon input={input} className="h-3.5 w-3.5 text-zinc-400" />
          {showLabels && <span>{input}</span>}
        </span>
      ))}
    </div>
  );
}
