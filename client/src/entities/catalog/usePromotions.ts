import { listLocalPromotionSchedule } from '../../data/localCatalog';
import { isLocalMode, isStaticDemo } from '../../shared/config/dataMode';
import { subscribeToLocalData } from '../../shared/local/changes';
import { useEffect, useState } from 'react';
import { catalogApi } from './api';
import type { Promotion } from './model';
import { promotionStatus } from './promotionStatus';

export function usePromotions(enabled = !isStaticDemo) {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let request: AbortController | undefined;
    let boundary: number | undefined;
    let scheduleEntries: Promotion[] = [];
    let serverClock = { time: Date.now(), measuredAt: performance.now() };

    function schedule() {
      window.clearTimeout(boundary);
      const now = isLocalMode
        ? Date.now()
        : serverClock.time + performance.now() - serverClock.measuredAt;
      setPromotions(
        scheduleEntries.filter(
          (item) => promotionStatus(item, now) === 'active',
        ),
      );
      const next = Math.min(
        ...scheduleEntries
          .flatMap(({ startsAt, endsAt }) => [startsAt, endsAt])
          .map((date) => (date ? Date.parse(date) : Infinity))
          .filter((time) => time > now),
      );
      if (Number.isFinite(next) && next - now < 2_147_483_647) {
        boundary = window.setTimeout(load, Math.max(next - now, 0));
      }
    }

    function load() {
      schedule();
      request?.abort();
      request = new AbortController();
      const { signal } = request;
      const query = isLocalMode
        ? listLocalPromotionSchedule(signal)
        : catalogApi.listPromotions(signal, (time) => {
            if (!signal.aborted)
              serverClock = { time, measuredAt: performance.now() };
          });
      void query
        .then((entries) => {
          if (signal.aborted) return;
          scheduleEntries = entries;
          schedule();
        })
        .catch(() => undefined);
    }

    load();
    const unsubscribe = isLocalMode ? subscribeToLocalData(load) : undefined;
    if (!isLocalMode) window.addEventListener('focus', load);
    function reloadVisible() {
      if (!document.hidden) load();
    }
    if (!isLocalMode)
      document.addEventListener('visibilitychange', reloadVisible);
    const interval = window.setInterval(() => {
      if (!document.hidden) load();
    }, 30_000);
    return () => {
      request?.abort();
      unsubscribe?.();
      window.clearTimeout(boundary);
      window.clearInterval(interval);
      window.removeEventListener('focus', load);
      document.removeEventListener('visibilitychange', reloadVisible);
    };
  }, [enabled]);
  return promotions;
}
