import { useEffect, useRef, type MouseEvent, type RefObject } from 'react';
import styles from './BloomToTop.module.css';

const showAfter = 360;
const petalAngles = [0, 60, 120, 180, 240, 300];

export function BloomToTop({
  focusTarget,
}: {
  focusTarget: RefObject<HTMLElement | null>;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const returning = useRef(false);
  const moveFocus = useRef(false);

  useEffect(() => {
    const control = button.current;
    if (!control) return;

    let frame = 0;
    let idle = 0;

    function update() {
      frame = 0;
      if (!control) return;

      const scroller = document.scrollingElement ?? document.documentElement;
      const scrollTop = Math.max(0, scroller.scrollTop);
      const scrollRange = scroller.scrollHeight - scroller.clientHeight;
      const progress =
        scrollRange > 0 ? Math.min(1, scrollTop / scrollRange) : 0;
      control.style.setProperty('--scroll-progress', progress.toFixed(5));

      if (returning.current && scrollTop <= 1) {
        returning.current = false;
        window.clearTimeout(idle);
        if (moveFocus.current && document.activeElement === control) {
          focusTarget.current?.focus({ preventScroll: true });
        }
        moveFocus.current = false;
      }

      control.toggleAttribute(
        'data-visible',
        scrollRange > showAfter &&
          (scrollTop >= showAfter || returning.current),
      );
    }

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(update);
    }

    function onScroll() {
      if (returning.current) {
        window.clearTimeout(idle);
        idle = window.setTimeout(() => {
          returning.current = false;
          moveFocus.current = false;
          schedule();
        }, 240);
      }
      schedule();
    }

    const resize =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(schedule)
        : undefined;
    resize?.observe(document.body);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    update();

    return () => {
      resize?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('pageshow', schedule);
      window.cancelAnimationFrame(frame);
      window.clearTimeout(idle);
    };
  }, [focusTarget]);

  function returnToTop(event: MouseEvent<HTMLButtonElement>) {
    returning.current = true;
    moveFocus.current = event.detail === 0;
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'instant' : 'smooth' });
  }

  return (
    <button
      type="button"
      className={styles.button}
      ref={button}
      aria-label="Вернуться к началу страницы"
      onClick={returnToTop}
    >
      <svg
        className={styles.icon}
        viewBox="0 0 80 80"
        aria-hidden="true"
        focusable="false"
      >
        <circle className={styles.track} cx="40" cy="40" r="36" />
        <circle
          className={styles.progress}
          cx="40"
          cy="40"
          r="36"
          pathLength="1"
          transform="rotate(-90 40 40)"
        />
        <g className={styles.plant}>
          <g className={styles.stem}>
            <path className={styles.stalk} d="M40 64c-2-9 2-17 0-30" />
            <path
              className={styles.leaf}
              d="M39.8 61.2c-7.9.4-12.7-3-13.8-8.9 7.1.3 12.3 3.7 13.8 8.9Z"
            />
            <path
              className={styles.leaf}
              d="M40.4 61c1.6-6.8 6.8-8.9 14-8.7-1.8 6.5-7 9.1-14 8.7Z"
            />
          </g>
          <g className={styles.blossom}>
            {petalAngles.map((angle) => (
              <g key={angle} transform={`rotate(${angle} 40 34)`}>
                <path
                  className={styles.petal}
                  d="M40 36c-4.9-2.7-10.2-8.3-9.4-14.9.5-4.1 3.8-7 7-5.8 2.4-3.4 7.5-2.8 9.9.5 4.7 6.6-1.1 16.9-7.5 20.2Z"
                />
              </g>
            ))}
            <circle className={styles.center} cx="40" cy="34" r="7.5" />
            <path
              className={styles.arrow}
              d="M40 37.5v-7m-2.7 2.7 2.7-2.7 2.7 2.7"
            />
          </g>
        </g>
      </svg>
    </button>
  );
}
