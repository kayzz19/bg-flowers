import { useEffect, useState } from 'react';
import roses from '../../assets/store-gallery/roses.webp';
import tulips from '../../assets/store-gallery/tulips.webp';
import windowDisplay from '../../assets/store-gallery/window.webp';
import workbench from '../../assets/store-gallery/workbench.webp';
import styles from './StorePhotoCarousel.module.css';

const photos = [
  { src: roses, alt: 'Розовые розы на фоне зелёных полок' },
  { src: tulips, alt: 'Разноцветные тюльпаны у прилавка' },
  { src: workbench, alt: 'Ранункулюсы на рабочем столе флориста' },
  { src: windowDisplay, alt: 'Розовые и белые цветы у витрины' },
];

const slideOffsets = [-2, -1, 0, 1, 2];
const autoplayDelay = 5000;
const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

export function StorePhotoCarousel() {
  const [position, setPosition] = useState(0);
  const [autoplayOverride, setAutoplayOverride] = useState<boolean>();
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia(reducedMotionQuery).matches,
  );
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const autoplay = autoplayOverride ?? !reducedMotion;
  const rotating = autoplay && !hovered && !focused;

  useEffect(() => {
    const preference = window.matchMedia(reducedMotionQuery);
    const updatePreference = (event: MediaQueryListEvent) =>
      setReducedMotion(event.matches);

    preference.addEventListener('change', updatePreference);
    return () => preference.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    if (!rotating) return;

    const timer = window.setTimeout(
      () => setPosition(position + 1),
      autoplayDelay,
    );
    return () => window.clearTimeout(timer);
  }, [position, rotating]);

  return (
    <div
      className={styles.carousel}
      role="group"
      aria-label="Интерьеры цветочных магазинов"
      aria-roledescription="карусель"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={(event) => {
        if (event.target.matches(':focus-visible')) setFocused(true);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          setPosition(
            (current) => current + (event.key === 'ArrowLeft' ? -1 : 1),
          );
        }
      }}
    >
      <button
        type="button"
        className={`${styles.control} ${styles.autoplay}`}
        aria-label={
          autoplay ? 'Приостановить автолистание' : 'Включить автолистание'
        }
        onClick={() => {
          setAutoplayOverride(!autoplay);
          if (!autoplay) setFocused(false);
        }}
      >
        <span
          aria-hidden="true"
          className={autoplay ? styles.pause : styles.play}
        />
      </button>
      <button
        type="button"
        className={`${styles.control} ${styles.previous}`}
        aria-label="Предыдущая фотография"
        onClick={() => setPosition((current) => current - 1)}
      >
        <span aria-hidden="true" className={styles.chevron} />
      </button>
      <button
        type="button"
        className={`${styles.control} ${styles.next}`}
        aria-label="Следующая фотография"
        onClick={() => setPosition((current) => current + 1)}
      >
        <span aria-hidden="true" className={styles.chevron} />
      </button>
      <div aria-live={rotating ? 'off' : 'polite'} aria-atomic="true">
        {slideOffsets.map((offset) => {
          const slide = position + offset;
          const index =
            ((slide % photos.length) + photos.length) % photos.length;
          const photo = photos[index];
          if (!photo) return null;

          return (
            <img
              key={slide}
              className={styles.photo}
              data-active={offset === 0}
              style={{ transform: `translateX(${offset * 94 - 50}%)` }}
              src={photo.src}
              alt={photo.alt}
              aria-hidden={offset !== 0}
              fetchPriority={slide === 0 ? 'high' : undefined}
            />
          );
        })}
      </div>
    </div>
  );
}
