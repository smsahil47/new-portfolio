import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import About from "../sections/About";
import Contact from "../sections/Contact";
import Experience from "../sections/Experience";
import Expertise from "../sections/Expertise";
import Hero from "../sections/Hero";
import Principles from "../sections/Principles";
import Work from "../sections/Work";
import { useDocumentMeta } from "../lib/hooks";
import { whenSet } from "../lib/intro";
import { scrollToTarget } from "../lib/motion";

export default function Home() {
  const { hash } = useLocation();
  useDocumentMeta(
    "Shaikh Mohammed Sahil — Full-Stack Developer",
    "Shaikh Mohammed Sahil is a full-stack developer in Udupi, India, building complete products: from architecture and backend systems to the final user experience.",
  );

  // Arriving at /#section from another page: scroll once the intro is out of the way.
  useEffect(() => {
    if (!hash) return;
    let cancelled = false;
    whenSet("introDone").then(() => {
      if (cancelled) return;
      requestAnimationFrame(() => {
        scrollToTarget(hash, false);
        // The visit has arrived: take the section out of the address bar so a refresh starts at the top.
        history.replaceState(history.state, "", window.location.pathname + window.location.search);
      });
    });
    return () => {
      cancelled = true;
    };
  }, [hash]);

  return (
    <>
      <Hero />
      <About />
      <Work />
      <Expertise />
      <Experience />
      <Principles />
      <Contact />
    </>
  );
}
