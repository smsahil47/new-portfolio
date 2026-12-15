import { lazy, Suspense, useEffect, useRef } from "react";
import { createBrowserRouter, Outlet, RouterProvider, useLocation } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import Cursor from "./components/Cursor";
import Footer from "./components/Footer";
import Intro from "./components/Intro";
import Nav from "./components/Nav";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import { ScrollTrigger, scrollToTarget, startSmoothScroll, stopSmoothScroll } from "./lib/motion";

// Vercel's insights script only exists on Vercel deployments.
const analyticsEnabled = import.meta.env.PROD && !/^(localhost|127\.|\[::1\])/.test(window.location.hostname);

const CaseStudy = lazy(() => import("./pages/CaseStudy"));

function Layout() {
  const { pathname, hash } = useLocation();
  const initialPath = useRef(pathname);

  useEffect(() => {
    startSmoothScroll();
    return () => stopSmoothScroll();
  }, []);

  // New route: start at the top (hash links on Home are handled by Home itself).
  useEffect(() => {
    if (!hash) scrollToTarget(0, true);
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [pathname, hash]);

  // Lazy images and fonts change layout after mount; keep scroll triggers accurate.
  useEffect(() => {
    let timer = 0;
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    };
    const onImage = (e: Event) => {
      if (e.target instanceof HTMLImageElement) schedule();
    };
    window.addEventListener("load", schedule);
    document.addEventListener("load", onImage, true);
    void document.fonts?.ready.then(schedule);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("load", schedule);
      document.removeEventListener("load", onImage, true);
    };
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Intro waitForScene={initialPath.current === "/"} />
      <Nav />
      <Cursor />
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<div className="route-fallback" aria-busy="true" />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      {analyticsEnabled && <Analytics />}
    </>
  );
}

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    errorElement: <NotFound />,
    children: [
      { index: true, element: <Home /> },
      { path: "work/:slug", element: <CaseStudy /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
