import { useState, useEffect } from "react";
import { formatTime } from "../lib/format";

interface TimerProps {
  startTime: number;
}

export function Timer({ startTime }: TimerProps) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime]);

  return (
    <div className="flex items-center space-x-1">
      <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
      <span className="font-mono text-sm">
        {formatTime(elapsed)}
      </span>
    </div>
  );
}
