import { describe, expect, it } from "vitest";
import {
  can,
  permissionsFor,
  requirePermission,
  PERMISSIONS,
  type AdminRole,
} from "@/lib/auth/permissions";

const byRole = (role: AdminRole) => ({ role });

/** role → which resources/actions are expected allowed. */
const EXPECTED: Record<AdminRole, { allow: readonly string[]; deny: readonly string[] }> = {
  owner: {
    allow: PERMISSIONS,
    deny: [],
  },
  manager: {
    allow: [
      "products:read",
      "products:manage",
      "orders:read",
      "orders:manage",
      "customers:read",
      "customers:manage",
      "coupons:read",
      "coupons:manage",
      "stock:read",
      "stock:manage",
      "content:read",
      "content:manage",
    ],
    deny: ["settings:read", "settings:manage", "staff:read", "staff:manage", "audit:read"],
  },
  staff: {
    allow: ["orders:read", "orders:manage", "stock:read", "stock:manage"],
    deny: [
      "products:read",
      "products:manage",
      "customers:read",
      "customers:manage",
      "coupons:read",
      "coupons:manage",
      "settings:read",
      "settings:manage",
      "staff:read",
      "staff:manage",
      "audit:read",
    ],
  },
};

describe("can() permission matrix", () => {
  for (const role of ["owner", "manager", "staff"] as AdminRole[]) {
    it(`${role} allows exactly its permission set`, () => {
      const user = byRole(role);
      for (const p of EXPECTED[role].allow) {
        expect(can(user, p as never), `${role} should allow ${p}`).toBe(true);
      }
      for (const p of EXPECTED[role].deny) {
        expect(can(user, p as never), `${role} should deny ${p}`).toBe(false);
      }
    });

    it(`${role} permission list matches its allow set`, () => {
      expect([...permissionsFor(role)].sort()).toEqual([...EXPECTED[role].allow].sort());
    });
  }

  it("denies everything to missing/anonymous users", () => {
    for (const p of PERMISSIONS) {
      expect(can(null, p)).toBe(false);
      expect(can(undefined, p)).toBe(false);
    }
  });

  it("requirePermission throws for denials and passes for grants", () => {
    expect(() => requirePermission(byRole("staff"), "settings:manage")).toThrow();
    expect(() => requirePermission(byRole("staff"), "stock:manage")).not.toThrow();
    expect(() => requirePermission(byRole("owner"), "audit:read")).not.toThrow();
    expect(() => requirePermission(null, "orders:read")).toThrow();
  });
});
