import { OrderDocument } from "@/components/admin/OrderDocument";
import { documentSettings, getOrder } from "@/server/admin";
import { mustEnrol } from "@/server/auth";
import { adminCtx } from "@/server/adminSession";

export const metadata = { title: "Invoice" };

export default async function InvoicePage({ params }: PageProps<"/admin/orders/[id]/invoice">) {
  const ctx = await adminCtx();
  if (!ctx.admin || mustEnrol(ctx.admin)) return null;
  const [order, settings] = await Promise.all([getOrder(ctx, (await params).id), documentSettings(ctx)]);
  return <OrderDocument kind="invoice" order={order} store={settings.store} />;
}
