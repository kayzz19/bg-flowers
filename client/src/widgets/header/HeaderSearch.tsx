import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import closeIcon from '../../assets/figma/close.svg';
import searchIcon from '../../assets/figma/search.svg';
import { SearchBox } from '../../features/search/SearchBox';
import styles from './Header.module.css';

export function HeaderSearch({ onOpen }: { onOpen: () => void }) {
  const panelId = useId();
  const titleId = useId();
  const control = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<'closed' | 'opening' | 'ready'>('closed');
  const open = phase !== 'closed';
  const opening = phase === 'opening';

  useLayoutEffect(() => {
    if (!opening || !panel.current || !trigger.current) return;

    const buttonBounds = trigger.current.getBoundingClientRect();
    const panelBounds = panel.current.getBoundingClientRect();
    const dropX = buttonBounds.left + buttonBounds.width / 2 - panelBounds.left;
    const dropY = buttonBounds.bottom - panelBounds.top;
    panel.current.style.setProperty('--drop-x', `${dropX}px`);
    panel.current.style.setProperty('--drop-release', `${dropY}px`);
  }, [opening]);

  useEffect(() => {
    if (!open) return;

    function dismissOutside(event: Event) {
      if (
        event.target instanceof Node &&
        !control.current?.contains(event.target)
      ) {
        setPhase('closed');
      }
    }

    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('focusin', dismissOutside);
    };
  }, [open]);

  function close() {
    trigger.current?.focus({ preventScroll: true });
    setPhase('closed');
  }

  return (
    <div
      className={styles.searchControl}
      ref={control}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
    >
      <button
        type="button"
        ref={trigger}
        className={`${styles.actionLink} ${styles.searchTrigger}`}
        aria-label="Поиск"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => {
          if (open) {
            close();
          } else {
            onOpen();
            trigger.current?.focus({ preventScroll: true });
            setPhase(
              window.matchMedia('(prefers-reduced-motion: reduce)').matches
                ? 'ready'
                : 'opening',
            );
          }
        }}
      >
        <img src={searchIcon} alt="" />
      </button>
      {open && (
        <div
          id={panelId}
          ref={panel}
          data-opening={opening || undefined}
          inert={opening}
          className={styles.searchPanel}
          role="dialog"
          aria-labelledby={titleId}
        >
          <div className={styles.searchWater} aria-hidden="true" />
          {opening && (
            <>
              <div className={styles.searchDrop} aria-hidden="true" />
              <div className={styles.searchRipple} aria-hidden="true" />
            </>
          )}
          <div
            className={styles.searchPanelBody}
            onAnimationEnd={(event) => {
              if (opening && event.target === event.currentTarget)
                setPhase('ready');
            }}
          >
            <div className={styles.searchPanelHeading}>
              <h2 id={titleId}>Поиск по ассортименту</h2>
              <button
                type="button"
                className={styles.closeSearch}
                aria-label="Закрыть поиск"
                onClick={close}
              >
                <img src={closeIcon} alt="" />
              </button>
            </div>
            <SearchBox compact focusOnOpen={!opening} onAction={close} />
          </div>
        </div>
      )}
    </div>
  );
}
