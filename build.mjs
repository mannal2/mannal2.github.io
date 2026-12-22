// Static site build: partials, build-time syntax highlighting, light JS minify, size budget.
// No dependencies. Usage: node build.mjs
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  rmSync,
  readdirSync,
  statSync,
  copyFileSync,
} from "node:fs";
import { join, dirname, relative, extname } from "node:path";
import { gzipSync } from "node:zlib";

// ---- Site settings: edit these -------------------------------------------
const SITE = {
  name: "이정우",
  role: "소프트웨어 엔지니어",
  github: "https://github.com/mannal2",
  email: "mannal1201@gmail.com",
  year: "2026",
};
const MOTION_BUDGET = 3072; // bytes, gzip

const SRC = "src";
const OUT = "dist";

// ---- Partials ---------------------------------------------------------------
const esc = (s) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const head = ({ title, description = "" }) => `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#ffffff">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="/assets/css/site.css">
<script>document.documentElement.classList.add('js')</script>
<script type="module" src="/assets/js/motion.js"></script>
</head>
<body>
<div class="fade-top" aria-hidden="true"></div>`;

const ICONS = {
  home: '<path d="M4 10.5 12 4l8 6.5V20h-5v-5.5H9V20H4z"/>',
  projects:
    '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  writing: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  github: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
};

const dockItem = (id, label, href, active, external) =>
  `<a class="dock-item" href="${href}" aria-label="${label}"${active === id ? ' aria-current="page"' : ""}${external ? ' target="_blank" rel="noopener"' : ""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[id]}</svg><span class="dock-tip" aria-hidden="true">${label}</span></a>`;

const end = ({ active = "home" }) => `<footer class="page page-footer">
<p>© ${SITE.year} ${esc(SITE.name)}</p>
</footer>
<nav class="dock" aria-label="주요 메뉴">
${dockItem("home", "홈", "/", active)}
${dockItem("projects", "프로젝트", "/#projects", active)}
${/* 글 섹션을 열면 주석 해제: dockItem("writing", "글", "/#writing", active) */ ""}
<span class="dock-sep" aria-hidden="true"></span>
${dockItem("github", "GitHub", SITE.github, active, true)}
${dockItem("mail", "메일", "mailto:" + SITE.email, active).replace("<a ", `<a data-copy="${esc(SITE.email)}" `)}
</nav>
</body>
</html>`;

const PARTIALS = { head, end };

function applyPartials(html) {
  return html.replace(
    /<!--\s*@(\w+)((?:\s+[\w-]+="[^"]*")*)\s*-->/g,
    (m, name, attrs) => {
      const fn = PARTIALS[name];
      if (!fn) throw new Error(`Unknown partial: @${name}`);
      const props = {};
      for (const [, k, v] of attrs.matchAll(/([\w-]+)="([^"]*)"/g))
        props[k] = v;
      return fn(props);
    },
  );
}

const applySite = (html) =>
  html.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in SITE ? esc(SITE[k]) : m));

// ---- Build-time syntax highlighting -----------------------------------------
const KEYWORDS = new Set(
  (
    "abstract as async await break case catch class const continue default do else enum export extends " +
    "false final finally for from function if implements import in instanceof interface let new null private protected public " +
    "return static super switch synchronized this throw throws true try typeof var void while yield"
  ).split(" "),
);
const PY_KEYWORDS = new Set(
  (
    "False None True and as assert async await break class continue def del elif else except finally for from global if " +
    "import in is lambda nonlocal not or pass raise return try while with yield"
  ).split(" "),
);
const BUILTIN_TYPES = new Set(
  "string number boolean int long double float char byte short any unknown never".split(
    " ",
  ),
);
const TOKEN =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(@[A-Za-z_]\w*)|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)/g;
const PY_TOKEN = new RegExp(TOKEN.source.replace("\\/\\/[^\\n]*", "#[^\\n]*"), "g");

function tokenize(code, lang) {
  const python = lang === "python";
  const keywords = python ? PY_KEYWORDS : KEYWORDS;
  const out = [];
  let last = 0;
  for (const m of code.matchAll(python ? PY_TOKEN : TOKEN)) {
    if (m.index > last) out.push(["", code.slice(last, m.index)]);
    const [text, comment, str, attr, num, ident] = m;
    let cls = "";
    if (comment) cls = "c";
    else if (str) cls = "s";
    else if (attr) cls = "a";
    else if (num) cls = "n";
    else if (ident) {
      const rest = code.slice(m.index + text.length);
      if (lang === "firestore")
        cls = /^\s*:/.test(rest) ? "k" : rest[0] === "/" ? "t" : "";
      else if (keywords.has(ident)) cls = "k";
      else if (BUILTIN_TYPES.has(ident) || /^[A-Z]/.test(ident)) cls = "t";
      else if (/^\s*\(/.test(rest)) cls = "f";
    }
    out.push([cls, text]);
    last = m.index + text.length;
  }
  if (last < code.length) out.push(["", code.slice(last)]);
  return out;
}

function highlight(code, lang) {
  const lines = [""];
  for (const [cls, text] of tokenize(code, lang)) {
    text.split("\n").forEach((part, i) => {
      if (i) lines.push("");
      if (part)
        lines[lines.length - 1] += cls
          ? `<span class="t-${cls}">${esc(part)}</span>`
          : esc(part);
    });
  }
  return lines.map((l) => `<span class="line">${l}</span>`).join("\n");
}

const unescape = (s) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

function dedent(s) {
  const lines = s.replace(/\r\n/g, "\n")
    .replace(/^\s*\n/, "")
    .replace(/\s+$/, "")
    .split("\n");
  const indent = Math.min(
    ...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length),
  );
  return lines.map((l) => l.slice(indent)).join("\n");
}

// data-lang: framed block with a copy button. data-hl: colors only, for .scan-code.
const applyCode = (html) =>
  html
    .replace(
      /<pre data-hl="(\w+)">([\s\S]*?)<\/pre>/g,
      (m, lang, raw) =>
        `<pre><code>${highlight(dedent(unescape(raw)), lang)}</code></pre>`,
    )
    .replace(
    /<pre data-lang="(\w+)">([\s\S]*?)<\/pre>/g,
    (m, lang, raw) =>
      `<figure class="code"><div class="code-bar"><span class="code-lang">${lang}</span><button class="code-copy" type="button">복사</button></div><pre><code>${highlight(dedent(unescape(raw)), lang)}</code></pre></figure>`,
  );

// ---- Light JS minify (comment lines, indentation, blank lines) --------------
const minifyJs = (js) =>
  js
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("//"))
    .join("\n");

// ---- Walk & emit -------------------------------------------------------------
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

rmSync(OUT, { recursive: true, force: true });
for (const file of walk(SRC)) {
  const rel = relative(SRC, file);
  const dest = join(OUT, rel);
  mkdirSync(dirname(dest), { recursive: true });
  const ext = extname(file);
  if (ext === ".html")
    writeFileSync(
      dest,
      applyCode(applySite(applyPartials(readFileSync(file, "utf8")))),
    );
  else if (ext === ".js")
    writeFileSync(dest, minifyJs(readFileSync(file, "utf8")));
  else copyFileSync(file, dest);
}

// ---- Size budget ---------------------------------------------------------------
const motion = readFileSync(join(OUT, "assets/js/motion.js"));
const gz = gzipSync(motion, { level: 9 }).length;
console.log(
  `motion.js  ${motion.length} B raw, ${gz} B gzip (budget ${MOTION_BUDGET} B)`,
);
if (gz > MOTION_BUDGET) {
  console.error("motion.js exceeds the gzip budget.");
  process.exit(1);
}
console.log(`Built ${OUT}/`);
