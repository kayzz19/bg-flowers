import { useLayoutEffect, useRef, type ReactNode } from 'react';
import type { Product } from '../../entities/catalog/model';

export function ProductGrid({
  products,
  className,
  children,
  variant,
}: {
  products: Product[];
  className?: string;
  children: ReactNode;
  variant?: string;
}) {
  const grid = useRef<HTMLDivElement>(null);
  const previous = useRef(new Map<string, { left: number; top: number }>());
  const previousWidth = useRef(0);
  const order = JSON.stringify(products.map(({ id }) => id));

  useLayoutEffect(() => {
    const element = grid.current;
    if (!element) return;

    const width = element.clientWidth;
    const next = new Map<string, { left: number; top: number }>();
    const moves: { card: HTMLElement; x: number; y: number }[] = [];
    const animate =
      typeof element.animate === 'function' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      Math.abs(previousWidth.current - width) < 1;

    for (const card of element.querySelectorAll<HTMLElement>(
      ':scope > [data-product-id]',
    )) {
      const id = card.dataset.productId;
      if (!id) continue;

      const { offsetLeft: left, offsetTop: top } = card;
      next.set(id, { left, top });
      const before = previous.current.get(id);
      if (animate && before) {
        const x = before.left - left;
        const y = before.top - top;
        if (Math.abs(x) > 2 || Math.abs(y) > 2) moves.push({ card, x, y });
      }
    }

    previous.current = next;
    previousWidth.current = width;
    if (!moves.length) return;

    const tokens = getComputedStyle(element);
    const durationToken = tokens.getPropertyValue('--motion-normal').trim();
    const duration = Number.parseFloat(durationToken) || 240;
    const easing = tokens.getPropertyValue('--motion-ease-out').trim();
    const animations = moves.map(({ card, x, y }) =>
      card.animate(
        [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }],
        {
          duration,
          easing: easing || 'ease-out',
        },
      ),
    );
    return () => animations.forEach((animation) => animation.cancel());
  }, [order]);

  return (
    <div
      ref={grid}
      className={className}
      data-variant={variant}
      data-motion-stagger
      data-product-grid
    >
      {children}
    </div>
  );
}
