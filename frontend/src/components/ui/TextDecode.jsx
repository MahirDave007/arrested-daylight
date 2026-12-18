import React, { useEffect, useRef, useState } from 'react';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+';

/**
 * TextDecode reveals text with a progressive character-decode effect
 * when scrolled into view.
 */
const TextDecode = ({
  text,
  as: Component = 'span',
  className = '',
  duration = 720,
  delay = 0,
  immediate = false,
}) => {
  const ref = useRef(null);
  const [triggered, setTriggered] = useState(immediate);
  const [displayText, setDisplayText] = useState(() => {
    if (immediate) return text;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return text;
    }
    return text.replace(/[^\s.,:;!?•\-–—()'/&]/g, '·');
  });

  useEffect(() => {
    if (immediate) {
      setTriggered(true);
      return undefined;
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setDisplayText(text);
      setTriggered(true);
      return undefined;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setTriggered(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setTriggered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -30px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [immediate, text]);

  useEffect(() => {
    if (!triggered) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setDisplayText(text);
      return undefined;
    }

    let frameId = null;
    let timeoutId = null;
    const chars = text.split('');
    const total = chars.length;

    const startDecode = () => {
      const start = performance.now();
      const step = (now) => {
        const elapsed = now - start;
        const progress = Math.min(elapsed / duration, 1);
        const lockedCount = Math.floor(progress * total);

        const next = chars
          .map((ch, idx) => {
            if (idx < lockedCount || /[\s.,:;!?•\-–—()'/&]/.test(ch)) {
              return ch;
            }
            if (idx < lockedCount + 6) {
              return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
            }
            return '·';
          })
          .join('');

        setDisplayText(next);
        if (progress < 1) {
          frameId = requestAnimationFrame(step);
        } else {
          setDisplayText(text);
        }
      };
      frameId = requestAnimationFrame(step);
    };

    if (delay > 0) {
      timeoutId = setTimeout(startDecode, delay);
    } else {
      startDecode();
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [triggered, text, duration, delay]);

  return (
    <Component ref={ref} aria-label={text} className={className}>
      {displayText}
    </Component>
  );
};

export default TextDecode;
