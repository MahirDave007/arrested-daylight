import React, { useEffect, useRef, useState } from 'react';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * NumberOdometer renders numbers with vertical rolling digit reels
 * triggered automatically when scrolled into the viewport.
 */
const NumberOdometer = ({ value, className = '', duration = 1200 }) => {
  const ref = useRef(null);
  const strValue = String(value ?? '');
  const [active, setActive] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    if (active) return undefined;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setActive(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setActive(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [active]);

  let digitCounter = 0;

  return (
    <span
      ref={ref}
      aria-label={strValue}
      className={`inline-flex items-baseline tabular-nums leading-none ${className}`}
    >
      {strValue.split('').map((char, idx) => {
        if (char >= '0' && char <= '9') {
          const targetDigit = Number(char);
          const delayMs = digitCounter * 90;
          digitCounter += 1;
          return (
            <span
              key={`${idx}-${char}`}
              aria-hidden="true"
              className="relative inline-block overflow-hidden align-baseline"
              style={{ height: '1em', lineHeight: '1em' }}
            >
              <span
                className="flex flex-col will-change-transform"
                style={{
                  transform: `translateY(-${active ? targetDigit * 10 : 0}%)`,
                  transition: `transform ${duration}ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms`,
                }}
              >
                {DIGITS.map((d) => (
                  <span
                    key={d}
                    className="block text-center"
                    style={{ height: '1em', lineHeight: '1em' }}
                  >
                    {d}
                  </span>
                ))}
              </span>
            </span>
          );
        }
        return (
          <span key={`${idx}-${char}`} aria-hidden="true" className="inline-block">
            {char}
          </span>
        );
      })}
    </span>
  );
};

export default NumberOdometer;
