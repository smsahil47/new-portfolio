// Project content. Every statement here was checked against the project's repository, its docs,
// or the résumé. Screens are real captures of each application; where demo data was used it is labelled.

export type Device = "browser" | "phone" | "tablet";

export interface Shot {
  src: string;
  alt: string;
  w: number;
  h: number;
  device: Device;
  /** Text shown in the browser frame's address bar. */
  url?: string;
  caption?: string;
}

export interface Theme {
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  line: string;
  /** Whether the theme is light (affects frame chrome and cursor colour). */
  light?: boolean;
}

export interface Fact {
  value: string;
  label: string;
}

export interface Feature {
  title: string;
  body: string;
}

/** A narrated walkthrough video of the product. */
export interface Film {
  src: string;
  poster: string;
  /** A short silent loop shown where the film is advertised. */
  preview: string;
  previewPoster: string;
  w: number;
  h: number;
  /** Running time as shown to visitors, e.g. "1:07". */
  duration: string;
  title: string;
  caption: string;
  note: string;
}

export interface Variant {
  name: string;
  client: string;
  status: string;
  summary: string;
  points: Feature[];
}

export type DiagramKind = "karvex" | "game-terminal" | "evince" | "econo";

export interface Project {
  slug: string;
  index: string;
  name: string;
  kicker: string;
  year: string;
  status: string;
  role: string;
  summary: string;
  lede: string;
  theme: Theme;
  stack: string[];
  facts: Fact[];
  problem: string;
  approach: string[];
  built: Feature[];
  notes: string[];
  shots: Shot[];
  diagram: DiagramKind;
  diagramTitle: string;
  diagramCaption: string;
  dataNote?: string;
  film?: Film;
  links?: { label: string; href: string }[];
  /** A customised build of the product for another client. */
  variant?: Variant;
}

export const projects: Project[] = [
  {
    slug: "karvex",
    index: "01",
    name: "KARVEX",
    kicker: "GST billing & accounting SaaS",
    year: "2026",
    status: "Pre-launch hardening",
    role: "Freelance, for a client: database design, security, frontend",
    summary: "GST billing for small Indian businesses, with the accounting rules enforced inside Postgres.",
    lede:
      "Sales invoices, purchase bills, credit notes, payments, expenses, inventory, party ledgers, profit & loss and GST summaries, sold as a 72-hour trial and multi-year Pro plans. The browser is treated as untrusted: every write goes through a database function that checks the caller's role, recomputes GST and totals, and moves stock in the same transaction.",
    theme: {
      // KARVEX's own brand blue, deepened; the accent is the profit green from its charts.
      bg: "#12284a",
      surface: "#183461",
      ink: "#eef3f9",
      muted: "#a3b4cc",
      accent: "#5fd39a",
      line: "rgba(238,243,249,.14)",
    },
    stack: ["React", "TypeScript", "Vite", "TanStack Query", "Zod", "Supabase", "PostgreSQL", "pgTAP", "Playwright", "Cloudflare Workers"],
    facts: [
      { value: "282", label: "pgTAP assertions on access control, licensing and arithmetic" },
      { value: "3", label: "business roles: owner, staff, accountant" },
      { value: "0", label: "third-party scripts, fonts or images, enforced by CSP and an e2e test" },
    ],
    problem:
      "Small businesses need GST-correct invoices, stock that never goes negative, and books that one business can never see from another. A billing app that trusts the browser to send totals gets all three wrong eventually.",
    approach: [
      "Row-Level Security on every table: a user only sees businesses they are a member of, scoped by role.",
      "Writes go through SECURITY DEFINER functions (save_voucher, save_payment, …) that ignore browser-sent amounts and compute GST, totals and stock themselves.",
      "Request keys make every save safe to retry, so a lost reply or a double click never creates a duplicate bill.",
      "Licensing is a BEFORE trigger on every financial table: with no active trial or plan, writes are refused with KX402, whatever the client.",
    ],
    built: [
      { title: "Business-scoped data isolation", body: "Membership-based RLS across businesses and roles, verified by pgTAP tests that try to cross the boundary." },
      { title: "GST billing", body: "Sales and purchase vouchers with CGST/SGST/IGST split by place of supply, invoice numbers unique per financial year and never reused." },
      { title: "Inventory & ledgers", body: "Append-only stock movements, reorder levels, party statements, payments in and out, and bills that cannot be overpaid." },
      { title: "Reports & exports", body: "Profit & loss, GST summaries and dashboards, with dependency-free Excel (.xlsx) export and print-to-PDF." },
      { title: "Subscriptions & trials", body: "A 72-hour trial granted once per normalised email, Pro plans activated by an MFA-verified platform admin, every admin action logged." },
      { title: "Account security", body: "Optional TOTP MFA that RLS respects (aal2), Turnstile CAPTCHA on auth, strict CSP and scrubbed error reports." },
    ],
    notes: [
      "Not launched yet. The security document lists its residual risks openly: MFA is optional for customers, plan payments are recorded by hand, and no independent penetration test has been done.",
      "Debit notes, purchase returns, invitations and online plan payments are on the roadmap, not built.",
    ],
    shots: [
      { src: "/work/karvex/dashboard.webp", alt: "KARVEX dashboard showing receivables, payables, monthly profit chart and GST summary", w: 1600, h: 1000, device: "browser", url: "karvex · dashboard" },
      { src: "/work/karvex/sales.webp", alt: "KARVEX sales invoices list with paid, partial and unpaid statuses", w: 1600, h: 1000, device: "browser", url: "karvex · sales" },
      { src: "/work/karvex/mobile-dashboard.webp", alt: "KARVEX dashboard on a phone", w: 640, h: 1386, device: "phone" },
      { src: "/work/karvex/new-sale.webp", alt: "KARVEX new sale form with customer and line items", w: 1600, h: 1000, device: "browser", url: "karvex · new sale" },
      { src: "/work/karvex/profit-loss.webp", alt: "KARVEX profit and loss report", w: 1600, h: 1000, device: "browser", url: "karvex · profit & loss" },
      { src: "/work/karvex/inventory.webp", alt: "KARVEX inventory with stock levels and reorder warnings", w: 1600, h: 1000, device: "browser", url: "karvex · inventory" },
    ],
    diagram: "karvex",
    diagramTitle: "Where the rules live",
    diagramCaption: "Every request runs as the signed-in user. Nothing below the browser trusts what the browser sends.",
    dataNote: "Screens captured from the production build running against the project's own mocked API. Business names and figures are demo data.",
    variant: {
      name: "KARVEX Billing Solutions",
      client: "An Ayurveda shop",
      status: "Delivered, in use",
      summary:
        "A second, simpler app customised for an Ayurveda shop's counter. It runs on the same Supabase backend, sign-in and Row-Level Security as KARVEX, with its own shop functions in Postgres, and is shaped around how the shop actually bills: quick entry at the counter, customers who pay later, and the shop's logo on every bill.",
      points: [
        { title: "Owner and counter logins", body: "Two sign-in tabs. Counter staff only see Billing and Expenses; the owner sees every bill and who made it." },
        { title: "Counter billing", body: "Items typed straight into the bill with a search dropdown, one discount at the end in % or ₹, and Cash, UPI or bank transfer. Bills run INV-1, INV-2, …" },
        { title: "Pay-later balances", body: "A bill can leave a balance against the customer's name and phone, and a Balance page records what they pay later, in parts." },
        { title: "Stock", body: "One inventory page: items with date received, quantity and unit, stock in and out, and the same product at several prices as separate rows." },
        { title: "Bills & reports", body: "Printed bills with the shop's logo, showing Paid and Balance when money is still due; daily and monthly reports, profit & loss and expenses." },
      ],
    },
  },
  {
    slug: "game-terminal",
    index: "02",
    name: "Game Terminal",
    kicker: "Gaming café operations, web + mobile",
    year: "2026",
    status: "Built for a working café · Flutter client in progress",
    role: "Freelance, for a café: schema, RLS, realtime, interface",
    summary: "Live operations for a PS5 café: sessions, bookings, billing and receipts, synced across every device.",
    lede:
      "Three consoles, a shared pool of six controllers, walk-ins and advance bookings. A receptionist runs the floor on a tablet; the owner watches the same live floor from a phone, read-only, with business analytics. The read-only part is enforced by Postgres, not by hiding buttons.",
    theme: {
      bg: "#060912",
      surface: "#0c1222",
      ink: "#e7ebf5",
      muted: "#8891ab",
      accent: "#4573ff",
      line: "rgba(140,160,220,.16)",
    },
    stack: ["Next.js 16", "React 19", "TypeScript", "Tailwind CSS v4", "Supabase", "Realtime", "Recharts", "Three.js", "Flutter"],
    facts: [
      { value: "3 × 6", label: "consoles and shared controllers, oversubscription checked on the server" },
      { value: "2", label: "roles in one codebase: receptionist and read-only owner" },
      { value: "10", label: "tables, each behind role-scoped Row-Level Security" },
    ],
    problem:
      "A café that bills by the minute can't afford drift: two receptionists starting sessions at once can oversubscribe the controllers, a double-clicked checkout can charge twice, and an owner who checks in from home needs the truth without the ability to change it.",
    approach: [
      "Billing is always derived from elapsed time with a pure function, never from a stored duration that can drift.",
      "The controller pool is checked twice: in the UI for instant feedback, and again against live rows right before the insert.",
      "Checkout claims the session conditionally, so a second click returns the existing receipt instead of creating a new charge.",
      "Supabase Realtime patches single rows in a reducer, so a session started on the tablet appears on the owner's phone without a refresh.",
    ],
    built: [
      { title: "Live station cards", body: "Elapsed time and running totals per console, across Gaming, PS VR, Racing and Racing + VR modes." },
      { title: "Bookings", body: "Conflict detection across all stations, advance payments with auto-calculated balance, and booking → session in one step." },
      { title: "Billing & receipts", body: "Per-minute billing, discounts, Cash/UPI with change, printable and downloadable receipts. Transactions are append-only." },
      { title: "Owner analytics", body: "Revenue by category, expense breakdown and date-ranged reports, each running its own bounded query." },
      { title: "Two roles, one component", body: "The owner's Shop Operations reuses the receptionist's station cards inside a read-only provider." },
      { title: "Flutter mobile client", body: "Android/iOS app on the same Supabase schema and RLS: sign-in, role routing, the live station overview and shop operations ported from the web app." },
    ],
    notes: [
      "Scoped deliberately to one shop. Supporting many would mean a shop_id on every table and RLS keyed by shop membership.",
      "The Flutter app is still being brought to parity with the website.",
    ],
    shots: [
      { src: "/work/game-terminal/dashboard.webp", alt: "Game Terminal receptionist dashboard with three PS5 station cards, live sessions and today's revenue", w: 1400, h: 840, device: "browser", url: "gameterminal / dashboard" },
      { src: "/work/game-terminal/tablet-dashboard.webp", alt: "Game Terminal dashboard on a tablet", w: 834, h: 1194, device: "tablet" },
      { src: "/work/game-terminal/phone-owner.webp", alt: "Owner business overview on a phone: total sales, net revenue and expenses", w: 390, h: 844, device: "phone" },
      { src: "/work/game-terminal/start-session.webp", alt: "Start session modal with reminder length, controllers available and rate", w: 1600, h: 900, device: "browser", url: "gameterminal / start session" },
      { src: "/work/game-terminal/reports.webp", alt: "Owner reports with revenue trend and expenses by category", w: 1600, h: 900, device: "browser", url: "gameterminal / owner / reports" },
      { src: "/work/game-terminal/bookings.webp", alt: "Bookings screen", w: 1600, h: 900, device: "browser", url: "gameterminal / bookings" },
      { src: "/work/game-terminal/phone-ops.webp", alt: "Owner's read-only shop operations on a phone", w: 390, h: 844, device: "phone" },
    ],
    film: {
      src: "/work/game-terminal/walkthrough.mp4",
      poster: "/work/game-terminal/walkthrough-poster.webp",
      preview: "/work/game-terminal/walkthrough-preview.mp4",
      previewPoster: "/work/game-terminal/walkthrough-preview.webp",
      w: 720,
      h: 1280,
      duration: "1:07",
      title: "A minute on the café floor",
      caption:
        "A narrated tour of the app: one sign-in for both roles, live station cards, starting a session, time-up reminders, bookings, and the owner following the same floor from a phone.",
      note: "Real screens from the web app with sample data. Titles, device frames and motion were added in editing.",
    },
    diagram: "game-terminal",
    diagramTitle: "One floor, every screen",
    diagramCaption: "A write from the receptionist's tablet reaches the owner's phone as a single patched row. The owner's own writes are rejected by Postgres.",
    dataNote: "Captured from the running web app with sample data. Customer names and figures are not real.",
  },
  {
    slug: "evince",
    index: "03",
    name: "Evince",
    kicker: "Perfume e-commerce storefront",
    year: "2025",
    status: "Storefront built · payments in sandbox",
    role: "Freelance: storefront, API routes, data",
    summary: "A Next.js storefront for a perfume brand: catalogue, cart, accounts and orders over MongoDB Atlas.",
    lede:
      "A fragrance shop needs to sell mood before it sells millilitres. The storefront leads with cinematic product imagery and an essence finder, and underneath it runs a full commerce backend in Next.js route handlers: products with size-based pricing, reviews, search, OTP sign-in, orders and an admin view.",
    theme: {
      bg: "#0e0b08",
      surface: "#19140f",
      ink: "#efe5d3",
      muted: "#a2937c",
      accent: "#c9a35b",
      line: "rgba(201,163,91,.2)",
    },
    stack: ["Next.js 15", "React 19", "TypeScript", "Tailwind CSS", "MongoDB Atlas", "Mongoose", "NextAuth", "Resend"],
    facts: [
      { value: "30", label: "API route handlers: products, orders, auth, newsletter, payments" },
      { value: "2", label: "sizes per fragrance, each with its own price and image" },
      { value: "UAT", label: "PhonePe checkout wired against the sandbox, not live" },
    ],
    problem:
      "The brand needed a storefront that feels premium on a phone and an order pipeline they can run themselves, without a third-party store builder.",
    approach: [
      "Product data lives in MongoDB Atlas; the catalogue, product pages and search read it through typed route handlers.",
      "Email OTP and NextAuth for accounts; a cart context shared across pages and a mini-cart.",
      "An admin area for orders and newsletter campaigns, plus WhatsApp notifications for new orders.",
    ],
    built: [
      { title: "Storefront", body: "Video hero, signature collection, oud collection, essence finder and collection pages." },
      { title: "Product & catalogue", body: "Size variants with separate pricing and imagery, ratings, reviews and search." },
      { title: "Accounts & orders", body: "OTP email verification, profile, order history and an admin orders dashboard." },
      { title: "Payments (sandbox)", body: "PhonePe PG v2 standard checkout integrated and tested against the UAT sandbox. Not live." },
    ],
    notes: ["Payment is not live: the PhonePe integration has only been exercised against the sandbox environment."],
    shots: [
      { src: "/work/evince/hero.webp", alt: "Evince storefront hero with a blue perfume bottle in water", w: 1600, h: 922, device: "browser", url: "evince / home" },
      { src: "/work/evince/collection.webp", alt: "Evince signature collection with three fragrances", w: 1600, h: 922, device: "browser", url: "evince / collection" },
      { src: "/work/evince/mobile-home.webp", alt: "Evince storefront on a phone", w: 640, h: 1276, device: "phone" },
      { src: "/work/evince/oud.webp", alt: "Evince oud collection banner", w: 1600, h: 922, device: "browser", url: "evince / oud" },
      { src: "/work/evince/product.webp", alt: "Evince product page with size selection and add to cart", w: 1600, h: 922, device: "browser", url: "evince / product / cassette" },
      { src: "/work/evince/mobile-product.webp", alt: "Evince product page on a phone", w: 640, h: 1276, device: "phone" },
    ],
    diagram: "evince",
    diagramTitle: "Storefront to order",
    diagramCaption: "Route handlers sit between the storefront and Atlas. The payment step stops at the sandbox.",
    dataNote: "Captured from the project running locally against its catalogue.",
  },
  {
    slug: "econo-cooling",
    index: "04",
    name: "Econo Cooling",
    kicker: "HVAC company website",
    year: "2025",
    status: "Delivered to client",
    role: "Freelance: design & development",
    summary: "A responsive single-page site for an HVAC firm in Mangaluru and Bengaluru, built to turn visits into enquiries.",
    lede:
      "Econo Cooling HVAC needed a site that showed what they install, who they've installed it for, and how to reach them fast. I designed and built it as a React SPA with a services catalogue, a client and certification wall, brochure downloads, and two contact paths: an EmailJS form and a prefilled WhatsApp callback request.",
    theme: {
      bg: "#e5ecf3",
      surface: "#f3f6fa",
      ink: "#0e213f",
      muted: "#56657d",
      accent: "#1c58d0",
      line: "rgba(14,33,63,.14)",
      light: true,
    },
    stack: ["React", "Vite", "Tailwind CSS", "EmailJS", "Vercel"],
    facts: [
      { value: "SPA", label: "with sitemap, robots and per-page metadata for search" },
      { value: "2", label: "enquiry paths: email form and WhatsApp callback" },
      { value: "41", label: "commits from first build to handover" },
    ],
    problem: "An established installer with a strong client list had no web presence that matched it, and enquiries arrived by word of mouth.",
    approach: [
      "Lead with services and proof: certifications and major clients sit high on the page.",
      "Make contact instant on mobile: one-tap call, email form, and a WhatsApp message prefilled with the request.",
      "Ship as a fast static SPA on Vercel with a custom domain and SEO basics in place.",
    ],
    built: [
      { title: "Services catalogue", body: "Split systems, ducted, VRF and more, each with its own feature list." },
      { title: "Clients & certifications", body: "A draggable client-logo strip and a certification gallery." },
      { title: "Enquiries", body: "EmailJS contact form and a WhatsApp callback flow, with no paid messaging service." },
      { title: "Weather widget", body: "Local temperature from browser geolocation." },
    ],
    notes: ["The original custom domain is no longer resolving, so there is no live link here."],
    shots: [
      { src: "/work/econo/services.webp", alt: "Econo Cooling services page with split, ducted and VRF systems", w: 1600, h: 862, device: "browser", url: "econo cooling / services" },
      { src: "/work/econo/clients.webp", alt: "Econo Cooling certifications and major clients", w: 1600, h: 1000, device: "browser", url: "econo cooling / clients" },
      { src: "/work/econo/mobile.webp", alt: "Econo Cooling home page on a phone: Breathe easy, stay comfort", w: 640, h: 1386, device: "phone" },
      { src: "/work/econo/about.webp", alt: "Econo Cooling about page with mission and vision", w: 1600, h: 862, device: "browser", url: "econo cooling / about" },
    ],
    diagram: "econo",
    diagramTitle: "Visit to enquiry",
    diagramCaption: "A static SPA with two enquiry paths, neither of which needs a server of its own.",
  },
];

export interface IndexEntry {
  name: string;
  kind: string;
  year: string;
  stack: string;
  image?: { src: string; w: number; h: number; mobile?: string };
  href?: string;
  note: string;
  /** Where the work came from: built in the One Directory role, or a personal project. */
  origin: "One Directory" | "Personal";
}

// Other websites. The first three were built in the One Directory role (repos live in the
// one-directory GitHub org); the rest are personal projects. Only live links that were
// verified to resolve are included.
export const moreWork: IndexEntry[] = [
  {
    name: "Hotel Brindavan",
    kind: "Hotel · Udupi",
    year: "2026",
    stack: "Next.js · TypeScript · Tailwind 4",
    image: { src: "/work/brindavan/desktop.webp", w: 1600, h: 1000, mobile: "/work/brindavan/mobile.webp" },
    href: "https://brindavanudupi.com",
    note: "Server-rendered pages with per-page metadata, hotel JSON-LD, filterable gallery and WhatsApp enquiries.",
    origin: "One Directory",
  },
  {
    name: "Tropical Bay by Malpe",
    kind: "Riverside resort · Malpe",
    year: "2026",
    stack: "Next.js · TypeScript · CSS",
    image: { src: "/work/tropical-bay/desktop.webp", w: 1600, h: 922, mobile: "/work/tropical-bay/mobile.webp" },
    note: "Mobile-first resort site: rooms and suites, experiences, and booking-platform links.",
    origin: "One Directory",
  },
  {
    name: "Blue Horizon by Shore",
    kind: "Guesthouse · Malpe",
    year: "2026",
    stack: "Next.js 16 · Tailwind 4",
    image: { src: "/work/blue-horizon/desktop.webp", w: 1600, h: 922, mobile: "/work/blue-horizon/mobile.webp" },
    note: "Config-driven content: contact, map and schema.org data all update from one file.",
    origin: "One Directory",
  },
  {
    name: "Oota",
    kind: "Meal subscription · Udupi",
    year: "2026",
    stack: "React · Vite",
    image: { src: "/work/oota/desktop.webp", w: 1440, h: 1000, mobile: "/work/oota/mobile.webp" },
    note: "A React rebuild of a static tiffin-service site covering Udupi and Manipal.",
    origin: "Personal",
  },
  {
    name: "Chalo Chale",
    kind: "Travel platform",
    year: "2025",
    stack: "Next.js 16 · MongoDB · Express",
    image: { src: "/work/chalo-chale/desktop.webp", w: 1600, h: 860, mobile: "/work/chalo-chale/mobile.webp" },
    note: "Destination catalogue served from MongoDB, Google sign-in and email OTP with JWT sessions, and a protected profile with favourites.",
    origin: "Personal",
  },
];

export const getProject = (slug: string | undefined) => projects.find((p) => p.slug === slug);
