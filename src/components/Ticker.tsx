import { useRef, useEffect } from 'react';
import { animate } from 'motion';
import './Ticker.css';

const messages = [
  '◕ СЕССИЯ ЗАКОНЧИТСЯ ЧЕРЕЗ 2 МИНУТЫ',
  '◕ 会将在 2 分钟后结束',
  '◕ THE SESSION WILL END IN 2 MINUTES',
];

export default function Ticker() {
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const halfWidth = track.scrollWidth / 2;

    const anim = animate(
      track,
      { x: [0, -halfWidth] },
      { duration: 20, ease: 'linear', repeat: Infinity },
    );

    return () => { anim.stop(); };
  }, []);

  const repeatedMessages = [...messages, ...messages, ...messages, ...messages];

  return (
    <div className="ticker">
      <div className="ticker-track" ref={trackRef}>
        {repeatedMessages.map((msg, i) => (
          <span className="ticker-item" key={i}>{msg}</span>
        ))}
      </div>
    </div>
  );
}
