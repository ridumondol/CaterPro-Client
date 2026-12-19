import test from "node:test";
import assert from "node:assert/strict";

const getDashboardPath = (role) => {
  if (role === "admin") return "/dashboard/admin";
  if (role === "manager") return "/dashboard/manager";
  return "/dashboard/customer";
};

const isRoleAllowed = (userRole, allowedRoles) => {
  if (!userRole) return false;
  return allowedRoles.includes(userRole);
};

test("getDashboardPath maps each role to its dedicated dashboard", () => {
  assert.equal(getDashboardPath("admin"), "/dashboard/admin");
  assert.equal(getDashboardPath("manager"), "/dashboard/manager");
  assert.equal(getDashboardPath("customer"), "/dashboard/customer");
  assert.equal(getDashboardPath(undefined), "/dashboard/customer");
});

test("isRoleAllowed enforces role-based access control", () => {
  assert.equal(isRoleAllowed("customer", ["customer"]), true);
  assert.equal(isRoleAllowed("customer", ["manager", "admin"]), false);
  assert.equal(isRoleAllowed("admin", ["admin"]), true);
  assert.equal(isRoleAllowed(undefined, ["customer"]), false);
});
