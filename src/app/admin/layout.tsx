import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { PasswordField } from "@/components/admin/PasswordField";
import { SignInError } from "@/components/admin/SignInError";
import { ResetLinkFields, SignedOut } from "@/components/admin/SignedOut";
import { Field, Submit } from "@/components/admin/ui";
import { Emblem, Logo } from "@/components/brand/Logo";
import { switzer, zodiak } from "@/lib/fonts";
import { adminCtx } from "@/server/adminSession";
import { mustEnrol } from "@/server/auth";
import { pendingTotp } from "@/server/twoFactor";
import "../globals.css";
import { beginTwoFactor, chooseNewPassword, confirmTwoFactor, forgotPassword, signIn, signOut } from "./actions";
import { TotpQrCode } from "@/components/admin/TotpQrCode";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s — Azzopardi Admin" },
  robots: { index: false, follow: false },
};

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/inventory", label: "Inventory" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/fulfilment", label: "Shipping & fulfilment" },
  { href: "/admin/backorders", label: "Backorders" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/discounts", label: "Discounts & coupons" },
  { href: "/admin/marketing", label: "Marketing" },
  { href: "/admin/wholesale", label: "Wholesale / B2B" },
  { href: "/admin/returns", label: "Returns & refunds" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/reports", label: "Analytics & reports" },
  { href: "/admin/accounting", label: "Accounting & VAT" },
  { href: "/admin/suppliers", label: "Suppliers" },
  { href: "/admin/producers", label: "Producers" },
  { href: "/admin/regions", label: "Countries & regions" },
  { href: "/admin/varieties", label: "Olive varieties" },
  { href: "/admin/lots", label: "Harvest batches" },
  { href: "/admin/lab", label: "Laboratory results" },
  { href: "/admin/traceability", label: "Food traceability" },
  { href: "/admin/content", label: "Website content" },
  { href: "/admin/translations", label: "Translations" },
  { href: "/admin/staff-assistant", label: "Staff assistant" },
  { href: "/admin/assistant", label: "Customer assistant" },
  { href: "/admin/knowledge", label: "Knowledge base" },
  { href: "/admin/support", label: "Support requests" },
  { href: "/admin/notifications", label: "Notifications" },
  { href: "/admin/staff", label: "Staff & permissions" },
  { href: "/admin/security", label: "Security" },
  { href: "/admin/integrations", label: "Integrations" },
  { href: "/admin/system", label: "System status" },
  { href: "/admin/markets", label: "Markets & currencies" },
  { href: "/admin/settings", label: "System settings" },
];

const linkClass = "underline underline-offset-4";

function SignedOutFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid min-h-svh place-items-center bg-[#f3f1ea] px-5 py-10 font-sans text-ink">
      <div className="w-full max-w-sm border border-ink/10 bg-white p-8">
        <Logo className="h-24" />
        <h1 className="mt-6 font-serif text-[1.75rem]">{title}</h1>
        <SignInError />
        {children}
      </div>
    </div>
  );
}

function SignIn() {
  return (
    <SignedOutFrame title="Staff sign-in">
      <form action={signIn}>
        <div className="mt-6 space-y-4">
          <Field label="Email address" name="email" type="email" required autoComplete="username" />
          <PasswordField label="Password" name="password" required autoComplete="current-password" />
          <Field label="Authenticator code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} hint="Needed once you have set up two-factor sign-in. On your first sign-in, leave it empty: you will set it up next." />
        </div>
        <Submit className="mt-6 w-full">Sign in</Submit>
      </form>
      <p className="mt-4">
        <Link href="/admin?forgot=1" className={linkClass}>
          Forgot my password
        </Link>
      </p>
      <p className="text-small mt-4 text-stone-700">Sign-in attempts are limited and recorded.</p>
      <p className="text-small mt-6 text-stone-700">
        <Link href="/" className={linkClass}>
          Back to the shop
        </Link>
      </p>
    </SignedOutFrame>
  );
}

function ForgotPassword() {
  return (
    <SignedOutFrame title="Forgot my password">
      <p className="mt-4">Enter the email address of your staff account. We send it a link to choose a new password. The link works once, for 30 minutes.</p>
      <form action={forgotPassword}>
        <div className="mt-6">
          <Field label="Email address" name="email" type="email" required autoComplete="username" />
        </div>
        <Submit className="mt-6 w-full">Send me the link</Submit>
      </form>
      <p className="text-small mt-4 text-stone-700">Your authenticator code is not changed by this. If you have lost your phone as well, ask an administrator to reset it under Security.</p>
      <p className="text-small mt-6 text-stone-700">
        <Link href="/admin" className={linkClass}>
          Back to sign-in
        </Link>
      </p>
    </SignedOutFrame>
  );
}

function ChooseNewPassword() {
  return (
    <SignedOutFrame title="Choose a new password">
      <form action={chooseNewPassword}>
        <ResetLinkFields />
        <div className="mt-6 space-y-4">
          <PasswordField label="New password" name="password" required minLength={12} maxLength={128} autoComplete="new-password" />
          <PasswordField label="Repeat new password" name="repeat" required minLength={12} maxLength={128} autoComplete="new-password" />
        </div>
        <p className="text-small mt-3 text-stone-700">At least 12 characters. Every device signed in to this account is signed out.</p>
        <Submit className="mt-6 w-full">Change password</Submit>
      </form>
      <p className="text-small mt-6 text-stone-700">
        <Link href="/admin" className={linkClass}>
          Back to sign-in
        </Link>
      </p>
    </SignedOutFrame>
  );
}

/** The only screen a signed-in member of staff sees until their second factor is confirmed. */
function SetUpTwoFactor({ name, pending }: { name: string; pending: { secret: string; uri: string } | null }) {
  return (
    <div className="grid min-h-svh place-items-center bg-[#f3f1ea] px-5 py-10 font-sans text-ink">
      <div className="w-full max-w-lg border border-ink/10 bg-white p-8">
        <Logo className="h-24" />
        <h1 className="mt-6 font-serif text-[1.75rem]">Set up two-factor sign-in</h1>
        <p className="mt-4">
          {name}, every staff account needs a second step at sign-in: a 6-digit code from an authenticator app on your phone (Google Authenticator, Microsoft Authenticator, 1Password, Authy). The admin panel opens once it is set up.
        </p>
        <Suspense>
          <SignInError />
        </Suspense>
        {pending ? (
          <div className="mt-6 space-y-5">
            <ol className="list-decimal space-y-2 pl-5">
              <li>
                Open your authenticator app (Google Authenticator, Microsoft Authenticator, 1Password, Authy), choose to add an account, and scan this code:
                <div className="mt-3">
                  <TotpQrCode uri={pending.uri} />
                </div>
                <details className="text-small mt-3">
                  <summary className="cursor-pointer underline decoration-ink/30 underline-offset-4">Cannot scan? Enter a setup key instead</summary>
                  <p className="mt-2">Choose to enter a setup key, type: time-based, and type:</p>
                  <code className="mt-2 block w-fit select-all break-all border border-ink/20 bg-stone-300/30 px-3 py-2 font-mono text-[0.9375rem] tracking-wider">{pending.secret.match(/.{1,4}/g)?.join(" ")}</code>
                </details>
              </li>
              <li>Enter the 6-digit code the app now shows.</li>
            </ol>
            <form action={confirmTwoFactor} className="flex flex-wrap items-end gap-4">
              <Field label="Code from the app" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required className="w-48" />
              <Submit>Finish</Submit>
            </form>
          </div>
        ) : (
          <form action={beginTwoFactor} className="mt-6">
            <Submit>Start</Submit>
          </form>
        )}
        <p className="text-small mt-6 text-stone-700">If you lose your phone, an administrator can reset this for you under Security.</p>
        <form action={signOut} className="mt-4">
          <button type="submit" className="text-small underline underline-offset-4">
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}

/**
 * What a visitor SEES: the sign-in or two-factor screen instead of the panel.
 * It does not stop the page below from running: Next.js renders a page in
 * parallel with its layout and sends its data in the same response. So every
 * page checks `mustEnrol` itself, and every service checks the role again
 * (tests/unit/adminPages.test.ts fails if a page leaves that out).
 */
async function Gate({ children }: { children: ReactNode }) {
  const ctx = await adminCtx();
  if (!ctx.admin) return <SignedOut signIn={<SignIn />} forgot={<ForgotPassword />} reset={<ChooseNewPassword />} />;
  // No part of the panel is shown to a member of staff who has no second factor yet. The services refuse them too.
  if (mustEnrol(ctx.admin)) return <SetUpTwoFactor name={ctx.admin.name} pending={await pendingTotp(ctx)} />;

  return (
    <div className="min-h-svh bg-[#f3f1ea] font-sans text-ink lg:grid lg:grid-cols-[15rem_1fr]">
      {process.env.APP_ENV === "staging" && <p className="bg-gold-300 px-5 py-2 text-center text-[0.8125rem] font-medium text-ink print:hidden lg:col-span-2">Staging: a test copy of the shop. Payments use test money and email goes only to the addresses on the allow-list.</p>}
      <aside className="bg-olive-950 text-ivory print:hidden lg:sticky lg:top-0 lg:h-svh lg:overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-5">
          <Link href="/admin" className="inline-flex items-center gap-2.5 font-serif text-[1.125rem] uppercase tracking-[0.2em]">
            <Emblem tone="gold" className="h-8" />
            Azzopardi
          </Link>
          <span className="text-[0.625rem] uppercase tracking-[0.2em] text-gold-300">Admin</span>
        </div>
        <nav aria-label="Admin" className="px-2 pb-4">
          <ul className="flex gap-1 overflow-x-auto lg:block lg:space-y-0.5">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="block whitespace-nowrap px-3 py-2.5 text-[0.9375rem] text-ivory/85 transition-colors hover:bg-ivory/10 hover:text-ivory">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t border-ivory/15 px-5 py-4 text-[0.8125rem]">
          <p>{ctx.admin.name}</p>
          <p className="text-ivory/60">{ctx.admin.role.toLowerCase()}</p>
          <form action={signOut} className="mt-3">
            <button type="submit" className="underline underline-offset-4 hover:text-gold-300">
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Root layout of the admin panel. The storefront has its own, under a locale; the two share nothing but the stylesheet. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${zodiak.variable} ${switzer.variable} antialiased`}>
      {/* Browser extensions add their own classes to <body> before the page starts. That is not a fault of the page, so the difference is not reported; only this element's own attributes are exempt, not its contents. */}
      <body className="flex min-h-svh flex-col" suppressHydrationWarning>
        <Suspense fallback={<div className="min-h-svh bg-[#f3f1ea]" />}>
          <Gate>{children}</Gate>
        </Suspense>
      </body>
    </html>
  );
}
