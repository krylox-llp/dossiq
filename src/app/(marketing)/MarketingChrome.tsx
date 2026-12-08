import Link from "next/link";
import { BrandMark } from "@/app/BrandMark";
import { DASHBOARD_PATH, LOGIN_PATH } from "@/app/routes";

/** Header, footer and shared styles for the public marketing pages. */

export const CONTACT_EMAIL = "hello@krylox.ai";
export const SECTION = "mx-auto max-w-6xl px-6";
export const EYEBROW = "text-sm font-semibold uppercase tracking-[0.12em] text-brand-text";

export const NAV = [
  { href: "/#assistant", label: "AI Assistant" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#authorities", label: "Authorities" },
  { href: "/security", label: "Security" },
  { href: "/#faq", label: "FAQ" },
] as const;

export function MarketingHeader({ signedIn }: { signedIn: boolean }) {
  const cta = signedIn ? { href: DASHBOARD_PATH, label: "Open dashboard" } : { href: "/#request-access", label: "Request access" };
  const user = signedIn;
  return (
        <header className="sticky top-0 z-40 border-b border-hairline bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75">
          <div className={`${SECTION} flex h-16 items-center gap-10`}>
            <Link href="/" aria-label="Dossiq home" className="rounded-sm">
              <BrandMark />
            </Link>
            <nav aria-label="Main" className="hidden md:block">
              <ul className="flex gap-7 text-[0.9375rem] text-muted">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="rounded-sm hover:text-ink">
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="ml-auto flex items-center gap-2 sm:gap-4">
              {!user && (
                <Link href={LOGIN_PATH} className="rounded-md px-2 py-2 text-[0.9375rem] font-medium text-brand-text hover:underline">
                  Sign in
                </Link>
              )}
              <a href={cta.href} className="inline-flex h-10 items-center rounded-md bg-brand px-4 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-brand-hover">
                {cta.label}
              </a>
            </div>
          </div>
        </header>
  );
}

export function MarketingFooter() {
  return (
        <footer className="border-t border-hairline bg-canvas">
          <div className={`${SECTION} grid gap-10 py-14 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]`}>
            <div>
              <BrandMark />
              <p className="mt-4 max-w-xs text-[0.9375rem] leading-relaxed text-muted">CTD dossier preparation for pharmaceutical manufacturers and regulatory teams.</p>
              <address className="mt-6 text-sm not-italic leading-relaxed text-muted">
                <span className="font-semibold text-ink">Krylox LLP</span>
                <br />
                No. 104, Developed Plots, Origin Building
                <br />
                2nd Floor, North Wing, Industrial Estate
                <br />
                Perungudi, Chennai, Tamil Nadu 600096, India
                <br />
                <a href={`mailto:${CONTACT_EMAIL}`} className="mt-2 inline-block font-medium text-brand-text hover:underline">
                  {CONTACT_EMAIL}
                </a>
              </address>
            </div>
            <nav aria-labelledby="footer-product">
              <h2 id="footer-product" className="text-sm font-semibold text-ink">
                Product
              </h2>
              <ul className="mt-4 space-y-3 text-[0.9375rem] text-muted">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="hover:text-ink">
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-labelledby="footer-start">
              <h2 id="footer-start" className="text-sm font-semibold text-ink">
                Get started
              </h2>
              <ul className="mt-4 space-y-3 text-[0.9375rem] text-muted">
                <li>
                  <Link href={LOGIN_PATH} className="hover:text-ink">
                    Sign in
                  </Link>
                </li>
                <li>
                  <a href="#request-access" className="hover:text-ink">
                    Request access
                  </a>
                </li>
                <li>
                  <a href={`mailto:${CONTACT_EMAIL}?subject=Dossiq`} className="hover:text-ink">
                    Talk to us
                  </a>
                </li>
              </ul>
            </nav>
          </div>
          <div className="border-t border-hairline">
            <p className={`${SECTION} py-6 text-sm text-muted`}>© {new Date().getFullYear()} Krylox LLP. Dossiq is a product of Krylox LLP. All rights reserved.</p>
          </div>
        </footer>
  );
}
