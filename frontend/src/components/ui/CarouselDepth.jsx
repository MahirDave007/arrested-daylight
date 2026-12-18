import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Compute shortest circular signed offset between slide `index` and `activeIndex`
 * so left and right depth stacks stay balanced regardless of item count.
 */
function getSignedOffset(index, activeIndex, total) {
  let diff = index - activeIndex;
  if (total >= 3) {
    const half = Math.floor(total / 2);
    if (diff > half) diff -= total;
    if (diff < -half) diff += total;
  }
  return diff;
}

/**
 * 3D Perspective Depth Carousel ("Carousel Depth")
 * Centers the active card at full scale while fanning adjacent items in depth.
 */
const CarouselDepth = ({
  items = [],
  renderCard,
  activeIndex: controlledIndex,
  onChangeIndex,
  onCenterClick,
  heightClass = 'h-[470px] sm:h-[520px]',
  cardWidthClass = 'w-[86%] sm:w-[540px] lg:w-[640px]',
  dark = false,
  showThumbnails = false,
  getThumbnail,
  getTitle,
  testIdPrefix = 'carousel-depth',
}) => {
  const [internalIndex, setInternalIndex] = useState(0);
  const activeIndex = controlledIndex !== undefined ? controlledIndex : internalIndex;
  const total = items.length;
  const touchStartX = useRef(null);

  const setIndex = useCallback(
    (next) => {
      if (total === 0) return;
      const wrapped = ((next % total) + total) % total;
      if (onChangeIndex) onChangeIndex(wrapped);
      if (controlledIndex === undefined) setInternalIndex(wrapped);
    },
    [total, onChangeIndex, controlledIndex]
  );

  useEffect(() => {
    if (total > 0 && activeIndex >= total) {
      setIndex(0);
    }
  }, [total, activeIndex, setIndex]);

  const prev = useCallback(() => setIndex(activeIndex - 1), [activeIndex, setIndex]);
  const next = useCallback(() => setIndex(activeIndex + 1), [activeIndex, setIndex]);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      next();
    }
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX;
    if (typeof endX === 'number') {
      const delta = endX - touchStartX.current;
      if (delta > 45) prev();
      else if (delta < -45) next();
    }
    touchStartX.current = null;
  };

  if (total === 0) return null;

  return (
    <div
      className="w-full select-none outline-none"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      data-testid={testIdPrefix}
    >
      {/* 3D Perspective Stage */}
      <div
        className={`relative w-full overflow-hidden flex items-center justify-center ${heightClass}`}
        style={{ perspective: '1400px' }}
      >
        {items.map((item, idx) => {
          const offset = getSignedOffset(idx, activeIndex, total);
          const abs = Math.abs(offset);
          if (abs > 2) return null;

          const isActive = offset === 0;
          const translateX = offset * 52;
          const translateZ = -abs * 150;
          const scale = isActive ? 1 : abs === 1 ? 0.84 : 0.68;
          const rotateY = offset === 0 ? 0 : offset > 0 ? -12 - (abs - 1) * 6 : 12 + (abs - 1) * 6;
          const opacity = isActive ? 1 : abs === 1 ? 0.82 : 0.42;
          const zIndex = 30 - abs * 10;

          return (
            <div
              key={item.id ?? idx}
              onClick={() => {
                if (isActive) {
                  if (onCenterClick) onCenterClick(item, idx);
                } else {
                  setIndex(idx);
                }
              }}
              style={{
                zIndex,
                opacity,
                transform: `translate3d(${translateX}%, 0, ${translateZ}px) scale(${scale}) rotateY(${rotateY}deg)`,
                transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease',
                transformStyle: 'preserve-3d',
              }}
              className={`absolute ${cardWidthClass} cursor-pointer ${
                isActive ? '' : 'brightness-90 hover:brightness-95'
              }`}
              data-testid={`${testIdPrefix}-slide-${idx}`}
            >
              {renderCard(item, { isActive, index: idx, offset })}
            </div>
          );
        })}

        {/* Left / Right Controls */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous slide"
              data-testid={`${testIdPrefix}-prev`}
              className={`absolute left-2 sm:left-4 z-40 w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center shadow-lg transition-all border ${
                dark
                  ? 'bg-slate-900/90 text-white border-slate-700 hover:bg-red-600 hover:border-red-600'
                  : 'bg-white/95 text-slate-800 border-slate-200 hover:bg-red-600 hover:text-white hover:border-red-600'
              }`}
            >
              <ChevronLeft size={24} />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next slide"
              data-testid={`${testIdPrefix}-next`}
              className={`absolute right-2 sm:right-4 z-40 w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center shadow-lg transition-all border ${
                dark
                  ? 'bg-slate-900/90 text-white border-slate-700 hover:bg-red-600 hover:border-red-600'
                  : 'bg-white/95 text-slate-800 border-slate-200 hover:bg-red-600 hover:text-white hover:border-red-600'
              }`}
            >
              <ChevronRight size={24} />
            </button>
          </>
        )}
      </div>

      {/* Counter & Dots / Thumbnails */}
      {total > 1 && (
        <div className="mt-5 flex flex-col items-center gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-red-50 text-red-600 border border-red-200">
              {activeIndex + 1} / {total}
            </span>
            {total <= 12 && (
              <div className="flex items-center gap-2">
                {items.map((item, idx) => (
                  <button
                    key={item.id ?? idx}
                    type="button"
                    onClick={() => setIndex(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={`h-2.5 rounded-full transition-all ${
                      idx === activeIndex
                        ? 'w-8 bg-red-600'
                        : 'w-2.5 bg-slate-300 hover:bg-red-400'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {showThumbnails && getThumbnail && (
            <div className="w-full max-w-5xl overflow-x-auto pb-2 px-2">
              <div className="flex items-center justify-start sm:justify-center gap-2.5 min-w-max mx-auto">
                {items.map((item, idx) => {
                  const active = idx === activeIndex;
                  const title = getTitle ? getTitle(item) : `Item ${idx + 1}`;
                  return (
                    <button
                      key={item.id ?? idx}
                      type="button"
                      onClick={() => setIndex(idx)}
                      title={title}
                      className={`relative flex-shrink-0 w-16 h-12 rounded-md overflow-hidden border-2 transition-all ${
                        active
                          ? 'border-red-600 scale-105 shadow-md ring-2 ring-red-200'
                          : 'border-transparent opacity-60 hover:opacity-100 hover:border-slate-300'
                      }`}
                    >
                      <img
                        src={getThumbnail(item)}
                        alt={title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CarouselDepth;
