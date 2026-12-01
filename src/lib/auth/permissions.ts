/**
 * Central permission model for the admin area. `can()` is the SINGLE
 * authority — enforced in the (panel) layout, every server action and every
 * route handler. The UI never grants access; it only reflects decisions
 * made here.
 */
export type AdminRole = "owner" | "manager" | "staff";

export const PERMISSIONS = [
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
  "settings:read",
  "settings:manage",
  "content:read",
  "content:manage",
  "staff:read",
  "staff:manage",
  "audit:read",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/**
 * owner   — everything (including settings, staff, audit log)
 * manager — products, orders, customers, coupons (+stock) and content
 *           (homepage builder, pages, navigation); NO staff/settings
 * staff   — orders and stock view/update only
 */
export const ROLE_PERMISSIONS: Record<AdminRole, readonly Permission[] | "*"> = {
  owner: "*",
  manager: [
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
  staff: ["orders:read", "orders:manage", "stock:read", "stock:manage"],
};

export interface AdminPrincipal {
  role: AdminRole;
}

/** The single authorization decision point. */
export function can(
  user: AdminPrincipal | null | undefined,
  permission: Permission,
): boolean {
  if (!user) return false;
  const granted = ROLE_PERMISSIONS[user.role];
  if (granted === "*") return true;
  return granted.includes(permission);
}

/** Throwing variant for server actions and route handlers. */
export class PermissionDeniedError extends Error {
  readonly permission: Permission;
  constructor(permission: Permission) {
    super(`Permission denied: ${permission}`);
    this.name = "PermissionDeniedError";
    this.permission = permission;
  }
}

export function requirePermission(
  user: AdminPrincipal | null | undefined,
  permission: Permission,
): void {
  if (!can(user, permission)) throw new PermissionDeniedError(permission);
}

/** Every permission a role holds (for dashboards/tests). */
export function permissionsFor(role: AdminRole): readonly Permission[] {
  const granted = ROLE_PERMISSIONS[role];
  return granted === "*" ? PERMISSIONS : granted;
}
