import assert from "node:assert/strict";
import test from "node:test";
import { findStep, processOpen, stepMatches, stepOpen } from "../src/data/flow.ts";
import { users } from "../src/data/users.ts";

const elena = users.find((user) => user.id === "u-elena");
const mars = users.find((user) => user.id === "u-mars");
const nina = users.find((user) => user.id === "u-nina");

test("claim and swap steps target the merged list", () => {
  const claim = findStep("claim", "claim-await");
  const swap = findStep("swap", "swap-review");
  assert.equal(claim?.step.href, "/tickets?type=claim&status=in_review");
  assert.equal(swap?.step.href, "/tickets?type=swap&status=submitted");
  assert.equal(stepMatches("/tickets?type=claim&status=in_review", "/tickets", "?type=claim&status=in_review"), true);
  assert.equal(stepMatches("/tickets?type=claim&status=in_review", "/tickets", "?type=claim"), false);
});

test("R2 can open claim review and cannot post or see parts", () => {
  assert.ok(elena);
  const review = findStep("claim", "claim-review");
  const post = findStep("claim", "claim-post");
  const parts = findStep("parts", "parts-list");
  assert.equal(stepOpen(review!.step, "R2", elena), true);
  assert.equal(stepOpen(post!.step, "R2", elena), false);
  assert.equal(processOpen(parts!.process, "R2", elena), false);
});

test("R7 can ship a swap and R4 can ask a claim for information", () => {
  assert.ok(mars);
  assert.ok(nina);
  const ship = findStep("swap", "swap-ship");
  const awaitClaim = findStep("claim", "claim-await");
  assert.equal(stepOpen(ship!.step, "R7", mars), true);
  assert.equal(stepOpen(awaitClaim!.step, "R4", nina), true);
  assert.equal(processOpen(findStep("swap", "swap-new")!.process, "R7", mars), true);
  assert.equal(processOpen(findStep("claim", "claim-new")!.process, "R7", mars), false);
});
