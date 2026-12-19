import test from "node:test";
import assert from "node:assert/strict";

test("Payment eligibility only allows Completed bookings that are not Paid", () => {
  const canPay = (status, paymentStatus) => status === "Completed" && paymentStatus !== "Paid";

  assert.equal(canPay("Pending", "Unpaid"), false);
  assert.equal(canPay("Confirmed", "Unpaid"), false);
  assert.equal(canPay("Preparation", "Unpaid"), false);
  assert.equal(canPay("In Progress", "Unpaid"), false);
  assert.equal(canPay("Completed", "Awaiting Payment"), true);
  assert.equal(canPay("Completed", "Paid"), false);
});

test("Review eligibility only allows Completed and Paid bookings", () => {
  const canReview = (status, paymentStatus) => status === "Completed" && paymentStatus === "Paid";

  assert.equal(canReview("Completed", "Awaiting Payment"), false);
  assert.equal(canReview("In Progress", "Paid"), false);
  assert.equal(canReview("Completed", "Paid"), true);
});
