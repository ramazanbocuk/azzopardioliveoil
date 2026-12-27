import { Link } from "@/components/ui/Link";
import { getI18n } from "@/i18n/server";
import { Suspense, ViewTransition, type ReactNode } from "react";
import { CookieNotice } from "@/components/account/PrivacyViews";
import { ApolloWrapper } from "@/lib/apollo";
import { getAnnouncement, getShippingCountries } from "@/server/storefrontData";
import { SmoothScroll } from "@/motion/SmoothScroll";
import { ToneShift } from "@/motion/ToneShift";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { AssistantWidget } from "@/components/assistant/AssistantWidget";
import { customerAssistantState } from "@/server/ai/assistant";
import { getPrisma } from "@/server/db";
import { connection } from "next/server";
import { LANGUAGES } from "@/i18n/config";
import { MESSAGES } from "@/i18n/messages";
import { LanguagePrompt, type LanguageOffers } from "./LocaleSelector";

/** Each language's own invitation to read the shop in it. Two short lines per language; the rest of a dictionary stays on the server. */
const OFFERS: LanguageOffers = Object.fromEntries(LANGUAGES.map((language) => [language, { question: MESSAGES[language].selector.shopIn, accept: MESSAGES[language].selector.viewIn }]));
import { MainRegion } from "./MainRegion";
import "lenis/dist/lenis.css";

/** Shown on a staging copy only, so nobody mistakes it for the shop. */
async function StagingNotice() {
  if (process.env.APP_ENV !== "staging") return null;
  const { m } = await getI18n();
  return (
    <p role="note" className="text-small bg-gold-300 px-5 py-2 text-center font-medium text-ink">
      {m.common.stagingNotice}
    </p>
  );
}

/** The line set under Website content in the admin panel. It sits above the footer so it never covers the header or a hero. */
async function Announcement() {
  const [announcement, { m }] = await Promise.all([getAnnouncement(), getI18n()]);
  if (!announcement) return null;
  return (
    <aside data-ground="olive" aria-label={m.common.announcement} className="bg-olive-900 px-5 py-3 text-center text-ivory">
      <p className="text-small">
        {announcement.link ? (
          <Link href={announcement.link} className="underline underline-offset-4">
            {announcement.text}
          </Link>
        ) : (
          announcement.text
        )}
      </p>
    </aside>
  );
}

/** The chat button, shown only while the assistant can really answer: connected, switched on and within its budget. */
async function Assistant() {
  // Asked on every request: the budget can run out, or the owner can switch it off, at any moment.
  await connection();
  // The chat is an extra. If its state cannot be read, the shop goes on without it.
  const available = await customerAssistantState(getPrisma()).then((state) => state.available, (error: unknown) => (console.error("[assistant] state could not be read", error), false));
  return available ? <AssistantWidget /> : null;
}

/** Everything that surrounds a storefront page. The admin panel has its own shell. */
export async function StoreChrome({ children }: { children: ReactNode }) {
  const [{ m }, countries] = await Promise.all([getI18n(), getShippingCountries()]);
  const codes = countries.map((country) => country.code);
  return (
    <ApolloWrapper>
      <a href="#main" className="text-label fixed left-4 top-4 z-[60] -translate-y-24 bg-olive-900 px-5 py-3 text-ivory transition-transform focus:translate-y-0">
        {m.common.skip}
      </a>
      <Header countries={codes} />
      <LanguagePrompt offers={OFFERS} />
      {/* The address is only known per request, so anything that reads it sits behind Suspense; the fallback is the same region without the English-only marker. */}
      <Suspense
        fallback={
          <main id="main" className="flex-1">
            <ViewTransition>{children}</ViewTransition>
          </main>
        }
      >
        <MainRegion>
          <ViewTransition>{children}</ViewTransition>
        </MainRegion>
      </Suspense>
      <Suspense>
        <StagingNotice />
        <Announcement />
      </Suspense>
      <Footer />
      <Suspense>
        <Assistant />
      </Suspense>
      <CookieNotice />
      <Suspense>
        <SmoothScroll />
        <ToneShift />
      </Suspense>
    </ApolloWrapper>
  );
}
