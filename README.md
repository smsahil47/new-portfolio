<p align="center">
  <a href="https://smsahil.site">
    <img src="docs/readme/banner.svg" alt="Shaikh Mohammed Sahil — Full-stack developer. I build the whole picture." width="100%">
  </a>
</p>

<p align="center">
  <a href="https://smsahil.site"><b>smsahil.site</b></a>
  &nbsp;·&nbsp;
  <a href="https://smsahil.site/Shaikh_Mohammed_Sahil_Resume.pdf">Résumé</a>
  &nbsp;·&nbsp;
  <a href="https://www.linkedin.com/in/smsahil47/">LinkedIn</a>
  &nbsp;·&nbsp;
  <a href="https://smsahil.site/#contact">Get in touch</a>
</p>

<p align="center">
  <img alt="React 18" src="https://img.shields.io/badge/React-18-0a0e1a?style=flat-square&logo=react&logoColor=8db3ff&labelColor=0a0e1a&color=1a2340">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-0a0e1a?style=flat-square&logo=typescript&logoColor=8db3ff&labelColor=0a0e1a&color=1a2340">
  <img alt="Vite 6" src="https://img.shields.io/badge/Vite-6-0a0e1a?style=flat-square&logo=vite&logoColor=8db3ff&labelColor=0a0e1a&color=1a2340">
  <img alt="three.js" src="https://img.shields.io/badge/three.js-WebGL2-0a0e1a?style=flat-square&logo=threedotjs&logoColor=8db3ff&labelColor=0a0e1a&color=1a2340">
  <img alt="GSAP" src="https://img.shields.io/badge/GSAP-ScrollTrigger-0a0e1a?style=flat-square&logo=greensock&logoColor=8db3ff&labelColor=0a0e1a&color=1a2340">
  <img alt="Vercel" src="https://img.shields.io/badge/deployed_on-Vercel-0a0e1a?style=flat-square&logo=vercel&logoColor=8db3ff&labelColor=0a0e1a&color=1a2340">
</p>

<br>

```
$ whoami
  shaikh mohammed sahil — full-stack developer, udupi, india
  currently: full stack developer @ one directory

$ cat philosophy.txt
  good software is built on good decisions.
```

This is the source of my portfolio. It's a hand-built React + TypeScript site with no UI kit and no template. The 3D hero, the logo intro, the circuit-board backdrop and the case studies were all written for this site. The work it shows is real: real client projects, real screens, and a plain note on what isn't finished.

<p align="center">
  <img src="docs/readme/intro.gif" alt="The intro: particles assemble into the SM monogram, a boot log runs, then the logo flies into the navigation and the 3D hero is revealed" width="100%">
</p>

<p align="center"><sub>↑ the intro, captured from the live build: particles assemble the SM monogram, a boot log checks fonts and the 3D scene, then the logo flies into the nav.</sub></p>

---

## ◆ A tour

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/hero.webp" alt="Hero section: 'I build the whole picture.' over a 3D field of columns">
      <p><b>01 · Hero.</b> A WebGL2 field of 4,096 instanced columns in two draw calls. It reacts to the cursor and flattens into a blueprint as you scroll.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/work.webp" alt="KARVEX chapter in the Work section with layered dashboard, sales and phone screens">
      <p><b>02 · Work.</b> Four client case studies, each themed in its product's own colours, with real screens layered as a composition.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/video.webp" alt="Game Terminal chapter with a looping video preview of the app">
      <p><b>03 · Walkthrough.</b> Game Terminal includes a narrated 1:07 walkthrough. A silent preview loops in place, and the full film opens in a player with sound.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/case.webp" alt="KARVEX case study page header">
      <p><b>04 · Case studies.</b> Problem, approach, an architecture diagram, what was built, and an honest-notes section on limits and unfinished parts.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/philosophy.webp" alt="Engineering philosophy section">
      <p><b>05 · Philosophy.</b> Five engineering principles, each tied to the codebase it came from, with a pointer to the code.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/contact.webp" alt="Contact section with circuit-board background and enquiry form">
      <p><b>06 · Contact.</b> A routed PCB backdrop. Typing sends a pulse down a trace; sending lights up the whole board.</p>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/readme/mobile.webp" alt="The hero on a phone" width="260">
  <br><sub>Designed for phones from the start, not squeezed down to fit.</sub>
</p>

---

## ◆ Under the hood

| | |
|---|---|
| **3D hero** | `three` with a custom shader on one `InstancedMesh`. Columns rise from a height field, windows flicker, and the scene flattens into a plan drawing on scroll. Rendering pauses when the hero is off screen, and a static drawing replaces it when WebGL isn't available, Save-Data is on, or the phone is too weak. |
| **Logo intro** | Canvas particles sample the SM monogram (a hand-built SVG path) and assemble into it. Then a stroke-draw, a name scramble and a boot log that waits for the real fonts and scene. A FLIP animation carries the logo into the nav. Any key or tap skips it, and reduced motion gets a short version. |
| **Circuit backdrop** | A small PCB router lays traces on a 26px grid with 45° turns and no crossings. It routes around the text so nothing runs under the copy. The static board and the moving pulses are drawn on separate canvases, and it only animates while on screen. |
| **Pre-rendered routes** | A Vite plugin (`build/prerender.ts`) writes real HTML for every case study and the 404 page, so each URL has its own title, description and content before any JS runs. |
| **Contact API** | `api/contact.ts` is a Vercel function. It validates the enquiry (with the same rules the browser uses), checks a honeypot field and a minimum fill time, rate-limits each client, and emails the message through Resend. Without a key, the form offers plain email instead. |
| **Motion** | GSAP + ScrollTrigger for reveals and parallax, Lenis for smooth scroll. Everything respects `prefers-reduced-motion`. |
| **Accessibility** | Real headings and landmarks, keyboard-reachable everything, focus returned after dialogs close, labelled media, and decorative layers hidden from screen readers. |
| **Type safety** | TypeScript `strict` with `noUncheckedIndexedAccess`. All content is typed data, so a missing field fails the build instead of breaking the page. |

## ◆ Structure

```
├─ api/
│  └─ contact.ts          Vercel function: validate → rate-limit → email via Resend
├─ build/
│  ├─ prerender.ts        writes static HTML for case studies + 404
│  └─ api-dev.ts          serves /api/* during `npm run dev`
├─ public/                images, video, résumé, favicon, sitemap
└─ src/
   ├─ data/               ← all content lives here (see below)
   ├─ sections/           Hero, Work, About, Expertise, Experience, Principles, Contact
   ├─ pages/              Home, CaseStudy, NotFound
   ├─ components/         Intro, CircuitBackdrop, FilmPlayer, Archive, Diagrams, …
   ├─ scene/              the three.js hero: Structure, shaders, SceneCanvas
   ├─ lib/                motion, hooks, intro signals, logo geometry, contact rules
   └─ styles/             plain CSS with design tokens. No CSS framework.
```

## ◆ Run it

```bash
npm install
npm run dev        # http://localhost:5173 (the contact API runs locally too)
npm run check      # typecheck + lint + production build
npm run preview    # serve the production build
```

The contact form needs a few environment variables (see [`.env.example`](.env.example)):

| Variable | Purpose |
|---|---|
| `RESEND_API_KEY` | Sends enquiries. Without it, the form falls back to opening an email. |
| `CONTACT_TO_EMAIL` | Where enquiries are delivered. |
| `CONTACT_FROM_EMAIL` | A sender on a domain verified in Resend. |
| `CONTACT_DRY_RUN` | Set to `1` to log enquiries to the terminal instead of sending them. |

## ◆ Editing content

There's no CMS: every word on the site comes from typed files in [`src/data/`](src/data).

| File | What it holds |
|---|---|
| `profile.ts` | name, role, location, links, availability |
| `projects.ts` | the four case studies, the "More websites" list, the walkthrough video |
| `experience.ts` | roles and dates |
| `expertise.ts` | skills and where each one was used |
| `certifications.ts` | certificates |
| `principles.ts` | the engineering philosophy |
| `archive.ts` | earlier projects |

Edit a file, then run `npm run check`. If the content type-checks, the site builds.

## ◆ Deploy

The site is built for Vercel: `npm run build` outputs `dist/`, and `api/` becomes serverless functions. `vercel.json` adds long-lived caching for hashed assets and security headers (`nosniff`, `DENY` framing, a strict referrer policy and a locked-down permissions policy).

---

<p align="center">
  <sub>Designed and built by <a href="https://smsahil.site">Shaikh Mohammed Sahil</a> · Udupi, India</sub>
</p>
