import { Suspense, useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { useCursorEffects } from "../../hooks/useCursorEffects";
import { useSeo } from "../../hooks/useSeo";
import { newsletterHandlerFromEnv } from "../../lib/subscribe";
import Footer, { type FooterLinkComponent } from "../Footer";
import Navbar from "./Navbar";
import PageLoader from "./PageLoader";

// Footer links go through the router for internal paths, so navigating from the footer never reloads the page.
const RouterFooterLink: FooterLinkComponent = ({ href, ...rest }) =>
  href.startsWith("/") ? <Link to={href} {...rest} /> : <a href={href} {...rest} />;

// After every route change: scroll to the top (or to the #anchor), move focus to <main> so keyboard and screen-reader users
// start at the new page, and announce the new title. The first render is skipped because the browser already did all of that.
function useRouteChange(): string {
  const { pathname, hash } = useLocation();
  const [announcement, setAnnouncement] = useState("");
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.getElementById("main")?.focus({ preventScroll: true });
    // Wait one frame so useSeo has written the new <title>.
    const frame = requestAnimationFrame(() => setAnnouncement(document.title));
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);

  return announcement;
}

// Shell shared by every page: skip link, header, <main> with the page, footer and a polite live region for route changes.
export default function Layout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useSeo(pathname);
  useCursorEffects();
  const announcement = useRouteChange();

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <main id="main" tabIndex={-1} className="outline-none">
        <div key={pathname} className="page-enter">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </div>
      </main>
      <Footer
        LinkComponent={RouterFooterLink}
        onSubscribe={newsletterHandlerFromEnv}
        onStartProject={(email) => navigate("/contact", { state: { email } })}
      />
      <div aria-live="polite" role="status" className="sr-only">
        {announcement}
      </div>
    </>
  );
}
