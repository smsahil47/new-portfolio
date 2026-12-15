import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { scrollToTarget } from "../lib/motion";

interface Props extends AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string; // section id, without '#'
  children: ReactNode;
  onNavigate?: () => void;
}

/** Links to a section on the home page: scrolls in place on "/", navigates there from other routes. */
export default function SectionLink({ to, children, onNavigate, onClick, ...rest }: Props) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate?.();
    if (pathname === "/") {
      scrollToTarget(`#${to}`);
      const target = document.getElementById(to);
      target?.focus({ preventScroll: true });
    } else {
      navigate(`/#${to}`);
    }
  };
  return (
    <a href={`/#${to}`} onClick={handle} {...rest}>
      {children}
    </a>
  );
}
