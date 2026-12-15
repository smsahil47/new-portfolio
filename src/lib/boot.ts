// Runs before anything else on the page, and in particular before the router reads the URL.

// The site manages scroll itself (smooth scrolling, intro, deep links), so the browser must not.
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

// A refresh always starts at the top. A "#section" left in the address bar from earlier navigation
// would otherwise throw the page down to that section as soon as it loads.
const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
if (navigation?.type === "reload" && window.location.hash) {
  history.replaceState(history.state, "", window.location.pathname + window.location.search);
}
window.scrollTo(0, 0);

export {};
