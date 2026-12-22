import type { Promotion } from './model';

export function promotionStatus(promotion: Promotion, now: number) {
  if (!promotion.isPublished) return 'hidden';
  if (promotion.endsAt && now >= Date.parse(promotion.endsAt)) return 'ended';
  if (promotion.startsAt && now < Date.parse(promotion.startsAt))
    return 'scheduled';
  return 'active';
}
