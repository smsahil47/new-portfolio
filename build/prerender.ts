// Build step: writes a static HTML entry for every case-study route.
//
// The site renders on the client (the hero is WebGL and the page is animation-led), so there is no
// server rendering. What a crawler or a link-preview bot needs, though, is the right <title>,
// description, canonical URL and readable text in the HTML itself, since most preview bots do not
// run JavaScript. Each route gets a copy of index.html with its own head and a text summary in
// <noscript>, and Vercel serves those files directly (cleanUrls); the app then boots as usual.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { Plugin, ResolvedConfig } from "vite";
import { projects } from "../src/data/projects";

const SITE = "https://smsahil.site";
const NAME = "Shaikh Mohammed Sahil";

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

interface Page {
  path: string;
  title: string;
  description: string;
  body: string;
  noindex?: boolean;
}

function render(template: string, page: Page) {
  const url = `${SITE}${page.path}`;
  const title = escape(page.title);
  const description = escape(page.description);
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${description}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta property="og:type" content=")[^"]*(")/, `$1article$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${title}$2`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/, `$1${description}$2`)
    .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${title}$2`)
    .replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*(")/, `$1${description}$2`)
    .replace(/<noscript>[\s\S]*?<\/noscript>/, `<noscript>${page.body}</noscript>`);
  if (page.noindex) html = html.replace("</title>", `</title>\n    <meta name="robots" content="noindex" />`);
  return html;
}

const box = (inner: string) =>
  `<article style="font-family: system-ui, sans-serif; padding: 2rem; max-width: 44rem; line-height: 1.6">${inner}<p><a href="/" style="color: inherit">${NAME}, full-stack developer</a></p></article>`;

function projectPage(p: (typeof projects)[number]): Page {
  const items = p.built.map((f) => `<li><strong>${escape(f.title)}</strong>: ${escape(f.body)}</li>`).join("");
  return {
    path: `/work/${p.slug}`,
    title: `${p.name} — Case study · ${NAME}`,
    description: `${p.name}: ${p.summary}`,
    body: box(
      `<h1>${escape(p.name)}</h1><p>${escape(p.kicker)} · ${escape(p.year)} · ${escape(p.role)}</p>` +
        `<p>${escape(p.lede)}</p><h2>The problem</h2><p>${escape(p.problem)}</p>` +
        `<h2>What I built</h2><ul>${items}</ul><p>Stack: ${escape(p.stack.join(", "))}</p>`,
    ),
  };
}

export function prerender(): Plugin {
  let config: ResolvedConfig;
  return {
    name: "portfolio:prerender",
    apply: "build",
    configResolved(resolved) {
      config = resolved;
    },
    async closeBundle() {
      const outDir = config.build.outDir;
      const template = await readFile(join(outDir, "index.html"), "utf8");
      const pages: Page[] = projects.map(projectPage);
      // work/<slug>.html: served at /work/<slug> by Vercel's cleanUrls and by `vite preview`.
      for (const page of pages) {
        const file = join(outDir, `${page.path}.html`);
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, render(template, page));
      }
      const notFound: Page = {
        path: "/404",
        title: `Not found · ${NAME}`,
        description: "This page isn't part of the site.",
        body: box(`<h1>Not found</h1><p>This page isn't part of the site.</p>`),
        noindex: true,
      };
      await writeFile(join(outDir, "404.html"), render(template, notFound));
      config.logger.info(`prerendered ${pages.length} case-study routes and 404.html`);
    },
  };
}
