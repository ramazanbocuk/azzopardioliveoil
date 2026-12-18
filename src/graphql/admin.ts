import SchemaBuilder from "@pothos/core";
import type { AdminUser, Product, Variant } from "@/generated/prisma/client";
import { adjustStock } from "@/server/admin";
import { adminLogin, adminLogout, requireAdmin } from "@/server/auth";
import type { Ctx } from "@/server/context";
import { AppError } from "@/server/errors";

/**
 * Admin API — a separate schema on a separate endpoint, so administrative
 * types never appear in the public schema. Every field calls requireAdmin
 * with the minimum role it needs; there is no field that trusts the client.
 *
 * Phase 4 ships the foundation (sign-in, roles, audit, inventory). The full
 * management surface is added in Phase 6.
 */

// Fields are non-null unless marked `nullable: true`, so generated client types are precise.
const builder = new SchemaBuilder<{ Context: Ctx; DefaultFieldNullability: false }>({ defaultFieldNullability: false });

const AdminUserType = builder.objectRef<AdminUser>("AdminUser").implement({
  fields: (t) => ({
    id: t.exposeID("id"),
    email: t.exposeString("email"),
    name: t.exposeString("name"),
    role: t.exposeString("role"),
  }),
});

const AdminVariantType = builder.objectRef<Variant>("AdminVariant").implement({
  fields: (t) => ({
    id: t.exposeID("id"),
    sku: t.exposeString("sku"),
    label: t.exposeString("label"),
    priceCents: t.exposeInt("priceCents"),
    stock: t.exposeInt("stock"),
    reserved: t.exposeInt("reserved"),
    available: t.int({ resolve: (v) => v.stock - v.reserved }),
    lowStockThreshold: t.exposeInt("lowStockThreshold"),
    isActive: t.exposeBoolean("isActive"),
  }),
});

const AdminProductType = builder.objectRef<Product & { variants: Variant[] }>("AdminProduct").implement({
  fields: (t) => ({
    id: t.exposeID("id"),
    slug: t.exposeString("slug"),
    name: t.exposeString("name"),
    isVisible: t.exposeBoolean("isVisible"),
    variants: t.field({ type: [AdminVariantType], resolve: (p) => p.variants }),
  }),
});

const InventoryReasonEnum = builder.enumType("InventoryReason", { values: ["RECEIVED", "ADJUSTMENT", "RETURN", "DAMAGED"] as const });

builder.queryType({
  fields: (t) => ({
    me: t.field({ type: AdminUserType, nullable: true, resolve: (_root, _args, ctx) => ctx.admin }),
    products: t.field({
      type: [AdminProductType],
      description: "All products, including hidden ones, with stock levels. Staff and above.",
      resolve: (_root, _args, ctx) => {
        requireAdmin(ctx, "VIEW", "catalog");
        return ctx.db.product.findMany({ where: { deletedAt: null }, orderBy: { position: "asc" }, include: { variants: { orderBy: { position: "asc" } } } });
      },
    }),
  }),
});

builder.mutationType({
  fields: (t) => ({
    login: t.field({
      type: AdminUserType,
      args: { email: t.arg.string({ required: true }), password: t.arg.string({ required: true }) },
      resolve: (_root, args, ctx) => adminLogin(ctx, args),
    }),
    logout: t.boolean({
      resolve: async (_root, _args, ctx) => {
        await adminLogout(ctx);
        return true;
      },
    }),
    adjustInventory: t.field({
      type: AdminVariantType,
      description: "Adds or removes units on hand. Managers and above. Recorded in the movement ledger and the audit log.",
      args: {
        sku: t.arg.string({ required: true }),
        delta: t.arg.int({ required: true }),
        reason: t.arg({ type: InventoryReasonEnum, required: true }),
        note: t.arg.string(),
      },
      resolve: async (_root, args, ctx) => {
        // The same service as the panel's button: it also gives new units to customers waiting on a backorder (security assessment 2026-12, H-11).
        requireAdmin(ctx, "MANAGER", "inventory");
        const variant = await ctx.db.variant.findUnique({ where: { sku: args.sku }, select: { id: true } });
        if (!variant) throw new AppError("NOT_FOUND", "Unknown SKU.", "sku");
        await adjustStock(ctx, variant.id, args.delta, args.reason, args.note ?? undefined);
        return ctx.db.variant.findUniqueOrThrow({ where: { id: variant.id } });
      },
    }),
  }),
});

export const adminSchema = builder.toSchema();
