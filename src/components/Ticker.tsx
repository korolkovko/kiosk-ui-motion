import { useRef, useEffect } from 'react';
import gsap from 'gsap';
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

    const tween = gsap.to(track, {
      xPercent: -50,
      duration: 20,
      ease: 'none',
      repeat: -1,
    });

    return () => { tween.kill(); };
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
