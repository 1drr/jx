/**
 * Barrel for typed DB repositories. Feature code imports from
 * `@/lib/db/repos` (or the specific module) — never writes raw SQL in UI
 * or route code.
 */
export * as catalogRepo from "./catalog";
export * as searchRepo from "./search";
export * as cartRepo from "./cart";
export * as ordersRepo from "./orders";
export * as inventoryRepo from "./inventory";
export * as customersRepo from "./customers";
export * as adminRepo from "./admin";
