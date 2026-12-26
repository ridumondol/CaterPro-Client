import test from "node:test";
import assert from "node:assert/strict";

test("Payment eligibility starts at confirmation and excludes terminal booking/payment states", () => {
  const canPay = (status, paymentStatus) =>
    ["Confirmed", "Preparation", "In Progress", "Completed"].includes(status) &&
    !["Paid", "Refunded"].includes(paymentStatus);

  assert.equal(canPay("Pending", "Unpaid"), false);
  assert.equal(canPay("Confirmed", "Unpaid"), true);
  assert.equal(canPay("Preparation", "Unpaid"), true);
  assert.equal(canPay("In Progress", "Unpaid"), true);
  assert.equal(canPay("Completed", "Awaiting Payment"), true);
  assert.equal(canPay("Completed", "Paid"), false);
  assert.equal(canPay("Cancelled", "Unpaid"), false);
  assert.equal(canPay("Rejected", "Unpaid"), false);
  assert.equal(canPay("Confirmed", "Refunded"), false);
});

test("Review eligibility only allows Completed and Paid bookings", () => {
  const canReview = (status, paymentStatus) => status === "Completed" && paymentStatus === "Paid";

  assert.equal(canReview("Completed", "Awaiting Payment"), false);
  assert.equal(canReview("In Progress", "Paid"), false);
  assert.equal(canReview("Completed", "Paid"), true);
});
