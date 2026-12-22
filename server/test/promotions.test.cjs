const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  promotionStatus,
} = require("../dist/client/src/entities/catalog/promotionStatus.js");

test("promotion activity includes the start and excludes the end", () => {
  const startsAt = "2026-12-21T09:00:00.000Z";
  const endsAt = "2026-12-21T10:00:00.000Z";
  const now = Date.parse(startsAt);
  const timed = { isPublished: true, startsAt, endsAt };

  assert.equal(promotionStatus(timed, now - 1), "scheduled");
  assert.equal(promotionStatus(timed, now), "active");
  assert.equal(promotionStatus(timed, Date.parse(endsAt) - 1), "active");
  assert.equal(promotionStatus(timed, Date.parse(endsAt)), "ended");
  assert.equal(promotionStatus({ isPublished: true }, now), "active");
  assert.equal(
    promotionStatus({ ...timed, isPublished: false }, now),
    "hidden",
  );
});
