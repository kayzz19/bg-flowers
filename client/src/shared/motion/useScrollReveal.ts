import { useEffect, type RefObject } from 'react';

const selector = '[data-reveal]';

export function useScrollReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const container = root.current;
    if (!container || !('IntersectionObserver' in window)) return;

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const observed = new Set<Element>();
    const revealed = new WeakSet<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          observed.delete(target);
          observer.unobserve(target);
          revealed.add(target);
          if (!preference.matches)
            target.setAttribute('data-motion-visible', '');
        }
      },
      { rootMargin: '0px 0px -24px 0px' },
    );

    function observe(element: Element) {
      if (!revealed.has(element) && !observed.has(element)) {
        observer.observe(element);
        observed.add(element);
      }
    }

    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.removedNodes) {
          if (!(node instanceof Element) || container?.contains(node)) continue;
          for (const target of observed) {
            if (node.contains(target)) {
              observer.unobserve(target);
              observed.delete(target);
            }
          }
        }
        if (preference.matches) continue;
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches(selector)) observe(node);
          node.querySelectorAll(selector).forEach(observe);
        }
      }
    });

    function syncPreference() {
      if (preference.matches) {
        observer.disconnect();
        observed.clear();
      } else {
        container?.querySelectorAll(selector).forEach(observe);
      }
    }

    syncPreference();
    preference.addEventListener('change', syncPreference);
    mutations.observe(container, { childList: true, subtree: true });

    return () => {
      preference.removeEventListener('change', syncPreference);
      mutations.disconnect();
      observer.disconnect();
    };
  }, [root]);
}
