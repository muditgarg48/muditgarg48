// Draws the README's graphics from live data: `GITHUB_TOKEN=... node scripts/render.mjs <out dir>`
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const LOGIN = 'muditgarg48';
const SKILLS_URL = 'https://raw.githubusercontent.com/muditgarg48/portfolio_data/main/data/skills.json';

// Colours from the website (design.md §4 and SkillGraph.jsx)
const THEMES = {
  dark: {
    ink: '#f4f8fb', muted: '#8fa3b3', accent: '#00abf0', hello: '#ffc857', eye: '#0a1219',
    domains: { frontend: '#00abf0', backend: '#6d8bff', data: '#2dd4bf', 'ai-ml': '#a78bfa', mobile: '#f472b6', 'cloud-devops': '#7dd3fc', embedded: '#fb923c', automation: '#a3e635' },
  },
  light: {
    ink: '#13202a', muted: '#4a5a66', accent: '#0086c0', hello: '#d9730d', eye: '#ffffff',
    domains: { frontend: '#0086c0', backend: '#4560d8', data: '#0f8f80', 'ai-ml': '#7c55e0', mobile: '#cf3d86', 'cloud-devops': '#2b7fb0', embedded: '#c2570c', automation: '#558010' },
  },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const svg = (t, width, height, title, css, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t">
<title id="t">${esc(title)}</title>
<style>
text { font-family: Geist, system-ui, -apple-system, "Segoe UI", sans-serif; fill: ${t.muted}; }
.mono { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.ink { fill: ${t.ink}; }
.b { font-weight: 700; }
.draw { fill: none; stroke-linecap: round; stroke-dasharray: 1; animation: draw 1.8s ease-out both; }
@keyframes draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
${css}
@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
</style>
${body}
</svg>
`;

export function longestStreak(days) {
  let best = 0;
  let run = 0;
  for (const d of days) {
    run = d.contributionCount ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

// A.L.F.R.E.D., the website's pixel butler (faces left)
const alfred = (t) => `<g class="walk"><g transform="translate(0 308) scale(4)" shape-rendering="crispEdges"><g class="turn">
<path fill="${t.ink}" d="M3 0h6v2h-6zM3 2h1v1h-1zM8 2h1v1h-1zM1 3h10v1h-10z"/>
<path fill="#00abf0" d="M4 2h4v1h-4zM2 4h8v1h-8zM1 5h10v7h-10zM2 12h2v1h-2zM8 12h2v1h-2z"/>
<path fill="${t.eye}" d="M2 6h1v2h-1zM7 6h1v2h-1z"/>
<path fill="${t.ink}" d="M4 9h1v3h-1zM7 9h1v3h-1zM5 10h2v1h-2z"/>
</g></g></g>`;

// The last year on GitHub as a city: a tower per week, a lit window per day with a contribution
export function header(t, user) {
  const calendar = user.contributionsCollection.contributionCalendar;
  const weeks = calendar.weeks.map((w) => w.contributionDays);
  const totals = weeks.map((days) => days.reduce((n, d) => n + d.contributionCount, 0));
  const peak = Math.max(1, ...totals);
  const base = 360;
  const step = 840 / weeks.length;
  const w = step - 2;

  const towers = weeks.map((days, i) => {
    const h = totals[i] ? 48 + 112 * Math.sqrt(totals[i] / peak) : 10;
    const x = i * step + 1;
    const lit = days.filter((d) => d.contributionCount).length;
    const windows = totals[i] ? days.map((_, k) => {
      const wx = x + w / 2 + (k % 2 ? 1.2 : -4.7);
      const wy = base - h + 8 + Math.floor(k / 2) * 9.5;
      const on = k < lit;
      return `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="3.5" height="5.5" fill="${on ? t.hello : t.accent}"${on ? (i * 7 + k) % 11 ? '' : ` class="flicker" style="animation-delay:${(i * 3) % 13}s"` : ' opacity=".35"'}/>`;
    }).join('') : '';
    const mast = totals[i] === peak ? `<path d="M${(x + w / 2).toFixed(1)} ${(base - h).toFixed(1)}v-22" stroke="${t.accent}" stroke-width="2"/><circle class="flicker" cx="${(x + w / 2).toFixed(1)}" cy="${(base - h - 23).toFixed(1)}" r="2.5" fill="${t.hello}"/>` : '';
    return `<g class="rise" style="animation-delay:${(i * 0.02).toFixed(2)}s"><rect x="${x.toFixed(1)}" y="${(base - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${t.accent}" fill-opacity="${(0.18 + 0.4 * totals[i] / peak).toFixed(2)}"/>${windows}${mast}</g>`;
  }).join('\n');

  const stats = [
    [calendar.totalContributions.toLocaleString('en-US'), 'contributions in a year'],
    [longestStreak(weeks.flat()), 'days in a row, at best'],
    [user.repositories.totalCount, 'public repos'],
    [new Date().getUTCFullYear() - new Date(user.createdAt).getUTCFullYear(), 'years on GitHub'],
  ].map(([n, label], i) => `<text class="mono ink b" x="${i * 216}" y="404" font-size="30">${n}</text><text x="${i * 216}" y="426" font-size="16">${label}</text>`).join('');

  const hellos = ['Hello', 'Namaste', 'Dia duit', 'Hola']
    .map((h, i) => `<text class="mono hello${i ? '' : ' first'}" x="0" y="24" style="animation-delay:${i * 4}s">@${h}</text>`).join('');

  return svg(t, 840, 432, `Mudit Garg, software engineer. ${calendar.totalContributions} GitHub contributions in the last year, drawn as a city with one tower per week.`, `
.hello { fill: ${t.hello}; font-size: 24px; opacity: 0; animation: hello 16s infinite; }
.first { opacity: 1; }
.rise { transform-origin: 0 ${base}px; animation: rise .9s cubic-bezier(.22, 1, .36, 1) both; }
.flicker { animation: flicker 13s steps(1) infinite; }
.walk { animation: walk 40s linear infinite; }
.turn { animation: turn 40s steps(1) infinite; }
@keyframes hello { 0%, 24% { opacity: 1; } 25%, 100% { opacity: 0; } }
@keyframes rise { from { transform: scaleY(0); } }
@keyframes flicker { 60% { opacity: .2; } 85% { opacity: 1; } }
@keyframes walk { 0%, 4% { transform: translateX(10px); } 46%, 54% { transform: translateX(780px); } 96%, 100% { transform: translateX(10px); } }
@keyframes turn { 0%, 100% { transform: translateX(12px) scaleX(-1); } 50% { transform: none; } 98% { transform: translateX(12px) scaleX(-1); } }`,
  `${hellos}
<text class="mono" x="0" y="108" font-size="84" textLength="660" lengthAdjust="spacingAndGlyphs">&lt;<tspan class="ink" font-weight="800">MUDIT GARG</tspan>/&gt;</text>
<text class="mono" x="0" y="148" font-size="23">// software engineer, full-stack and AI</text>
${towers}
<path d="M0 ${base + 0.5}H840" stroke="${t.muted}" stroke-opacity=".5"/>
${alfred(t)}
${stats}`);
}

// Where each domain sits: centre and ring radius. Languages, used by every domain, sit in the middle.
const PLACES = {
  frontend: [134, 150, 92], 'ai-ml': [420, 134, 108], backend: [706, 150, 88],
  data: [130, 440, 90], 'cloud-devops': [712, 440, 88],
  mobile: [200, 672, 0], automation: [420, 690, 0], embedded: [640, 672, 0],
};
const CORE = [420, 430];
const REPO_LANGUAGES = { HTML: 'html5', CSS: 'css3', 'C++': 'cpp', 'Jupyter Notebook': 'python' };
const BLACK_ICONS = ['nextjs', 'express', 'flask', 'ollama', 'github-pages', 'aws', 'prisma'];

export function skillGraph(t, { _meta, skills }, icons, repos) {
  const all = Object.values(skills).flat();
  const languages = all.filter((s) => !s.domain);
  const repoCount = {};
  for (const { primaryLanguage: l } of repos) {
    if (l) {
      const id = REPO_LANGUAGES[l.name] ?? l.name.toLowerCase();
      repoCount[id] = (repoCount[id] ?? 0) + 1;
    }
  }
  const most = Math.max(1, ...languages.map((l) => repoCount[l.id] ?? 0));

  const at = {};
  languages.forEach((s, i) => {
    const a = -Math.PI / 2 + (i / languages.length) * 2 * Math.PI;
    at[s.id] = { x: CORE[0] + 142 * Math.cos(a), y: CORE[1] + 104 * Math.sin(a), size: 26 + 26 * Math.sqrt((repoCount[s.id] ?? 0) / most), colour: t.ink };
  });
  for (const [domain, [cx, cy, r]] of Object.entries(PLACES)) {
    const members = all.filter((s) => s.domain === domain);
    members.forEach((s, i) => {
      const a = -Math.PI / 2 + (i / members.length) * 2 * Math.PI;
      // a domain with one skill hangs it above its name
      at[s.id] = { x: cx + r * Math.cos(a), y: r ? cy + r * Math.sin(a) : cy - 48, size: 30, colour: t.domains[domain], domain };
    });
  }

  const line = (a, b, colour, gapA, gapB) => {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d <= gapA + gapB) return '';
    const p = (from, to, gap) => `${(from.x + (to.x - from.x) * gap / d).toFixed(1)} ${(from.y + (to.y - from.y) * gap / d).toFixed(1)}`;
    return `<path class="draw" pathLength="1" d="M${p(a, b, gapA)}L${p(b, a, gapB)}" stroke="${colour}" stroke-width="1.5" stroke-opacity=".55"/>`;
  };

  let edges = '';
  let sparks = '';
  const sparked = new Set();
  for (const s of all) {
    const a = at[s.id];
    for (const id of s.leads_to ?? []) {
      const b = at[id];
      if (!a || !b) continue;
      const [hx, hy] = PLACES[a.domain] ?? CORE;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (a.domain === b.domain && Math.hypot(mid.x - hx, mid.y - hy) < 35) {
        // would run through the domain's name, so it goes round
        edges += `<path class="draw" pathLength="1" d="M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${(mid.x + (b.y - a.y) * 0.75).toFixed(1)} ${(mid.y - (b.x - a.x) * 0.75).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}" stroke="${a.colour}" stroke-width="1.5" stroke-opacity=".4"/>`;
      } else if (a.domain === b.domain) {
        edges += line(a, b, a.colour, 20, 20);
      } else {
        // links that leave their domain bend through the space around the languages
        const m = [(a.x + b.x) / 2 * 0.6 + CORE[0] * 0.4, (a.y + b.y) / 2 * 0.6 + CORE[1] * 0.4];
        const d = `M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${m[0].toFixed(1)} ${m[1].toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
        edges += `<path class="draw" pathLength="1" d="${d}" stroke="${a.colour}" stroke-width="1.5" stroke-opacity=".4"/>`;
        if (!sparked.has(a.domain)) {
          sparks += `<circle class="spark" r="3" fill="${a.colour}" style="offset-path:path('${d}');animation-delay:${sparked.size * 0.7}s"/>`;
          sparked.add(a.domain);
        }
      }
    }
  }

  let hubs = '';
  for (const [domain, [x, y, r]] of Object.entries(PLACES)) {
    const { name, leads_to: leads } = _meta.domains[domain];
    if (r) for (const id of leads) if (at[id]) edges += line({ x, y }, at[id], t.domains[domain], 30, 20);
    hubs += `<text class="b" x="${x}" y="${y + 6}" font-size="17" style="fill:${t.domains[domain]}">${esc(name)}</text>`;
  }

  const nodes = all.filter((s) => at[s.id]).map((s) => {
    const { x, y, size, colour } = at[s.id];
    const name = s.name.replace(/ \(.*\)/, '');
    const mark = icons[s.id]
      ? `<image href="${icons[s.id]}" x="${(x - size / 2).toFixed(1)}" y="${(y - size / 2).toFixed(1)}" width="${size.toFixed(1)}" height="${size.toFixed(1)}"${t === THEMES.dark && BLACK_ICONS.includes(s.id) ? ' style="filter:invert(1) hue-rotate(180deg)"' : ''}/>`
      : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="${colour}"/>`;
    return `${mark}<text class="ink" x="${x.toFixed(1)}" y="${(y + (icons[s.id] ? size / 2 : 7) + 14).toFixed(1)}" font-size="13">${esc(name)}</text>`;
  }).join('\n');

  return svg(t, 840, 706, `Skill graph: ${Object.values(_meta.domains).map((d) => d.name).join(', ')}, linked through ${languages.map((l) => l.name).join(', ')}.`, `
text { text-anchor: middle; }
.spark { animation: travel 6s ease-in-out infinite; }
@keyframes travel { 0% { offset-distance: 0%; opacity: 0; } 15%, 80% { opacity: 1; } 100% { offset-distance: 100%; opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .spark { display: none; } }`,
  `${edges}\n${sparks}\n${hubs}\n${nodes}`);
}

// Career as a git graph on a real time axis. A new job = one line, path or label here.
export function journey(t) {
  const X = (year) => +(14 + (year - 2019.6) * 105).toFixed(1);
  const study = t.domains['ai-ml'];
  const track = (d, colour) => `<path class="draw" pathLength="1" d="${d}" stroke="${colour}" stroke-width="5"/>`;
  const stop = (year, y, colour, name, sub, labelY, end) => {
    const x = end ? 840 : X(year) - 7;
    const anchor = end ? ' text-anchor="end"' : '';
    return `<circle cx="${X(year)}" cy="${y}" r="9" fill="${colour}"/><text class="ink b" x="${x}" y="${labelY}" font-size="18"${anchor}>${name}</text><text x="${x}" y="${labelY + 19}" font-size="15"${anchor}>${sub}</text>`;
  };
  const years = [2020, 2021, 2022, 2023, 2024, 2025, 2026]
    .map((y) => `<text class="mono" x="${X(y)}" y="278" font-size="14" text-anchor="middle">${y}</text><path d="M${X(y)} 254v7" stroke="${t.muted}"/>`).join('');

  return svg(t, 840, 284, 'Career as a git graph, 2019 to now', '', `
${track(`M${X(2019.6)} 195H${X(2023.7)}`, study)}
${track(`M${X(2021.4)} 195C${X(2021.6)} 195 ${X(2021.5)} 115 ${X(2021.7)} 115H${X(2023.35)}C${X(2023.6)} 115 ${X(2023.5)} 195 ${X(2023.7)} 195`, study)}
${track(`M${X(2022.75)} 115C${X(2022.95)} 115 ${X(2022.8)} 52 ${X(2023)} 52H${X(2023.4)}C${X(2023.65)} 52 ${X(2023.65)} 120 ${X(2023.7)} 195`, t.accent)}
${track(`M${X(2023.7)} 195H${X(2025)}`, study)}
${track(`M${X(2025)} 195H836`, t.accent)}
${track(`M${X(2025.7)} 195C${X(2025.95)} 195 ${X(2025.75)} 115 ${X(2026)} 115H836`, t.hello)}
${stop(2019.6, 195, study, 'Thapar, B.Tech', 'Patiala', 224)}
${stop(2021.7, 115, study, 'Trinity, B.A.I.', 'Dublin', 74)}
${stop(2023, 52, t.accent, 'General Motors', 'software intern', 16)}
${stop(2023.7, 195, study, 'Trinity, M.A.I.', 'Dublin', 224)}
${stop(2025, 195, t.accent, 'Gravitad', 'frontend and AI', 224)}
${stop(2026, 115, t.hello, 'Freelance', 'small businesses', 74)}
${stop(2026.6, 195, t.accent, 'AI/ML engineer', 'New Delhi, now', 224, true)}
${years}`);
}

async function getOk(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`${res.status} from ${url}`);
  return res;
}

export async function loadSkills() {
  const data = await (await getOk(SKILLS_URL)).json();
  // Images inside a README can't load other images, so the logos are embedded
  const icons = Object.fromEntries((await Promise.all(Object.values(data.skills).flat().filter((s) => s.icon).map(async (s) => {
    try {
      // jsDelivr refuses devicon files it hasn't cached (package over 50 MB), so go to the source;
      // v2.17.0 still has logos that were dropped later, like AWS
      const from = (version) => getOk(s.icon.replace('https://cdn.jsdelivr.net/gh/devicons/devicon@latest', `https://raw.githubusercontent.com/devicons/devicon/${version}`));
      const body = Buffer.from(await (await from('master').catch(() => from('v2.17.0'))).arrayBuffer());
      return [s.id, `data:image/svg+xml;base64,${body.toString('base64')}`];
    } catch (e) {
      console.warn(`${s.id}: drawn as a dot, ${e.message}`);
      return null;
    }
  }))).filter(Boolean));
  return { data, icons };
}

async function loadUser() {
  const query = `query($login: String!) { user(login: $login) {
    createdAt
    contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { contributionCount } } } }
    repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC) { totalCount nodes { primaryLanguage { name } } }
  } }`;
  const res = await getOk('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}` },
    body: JSON.stringify({ query, variables: { login: LOGIN } }),
  });
  const { data, errors } = await res.json();
  if (errors) throw new Error(JSON.stringify(errors));
  return data.user;
}

export const renderAll = (user, { data, icons }) => Object.entries(THEMES).flatMap(([name, t]) => [
  [`header-${name}.svg`, header(t, user)],
  [`skill-graph-${name}.svg`, skillGraph(t, data, icons, user.repositories.nodes)],
  [`journey-${name}.svg`, journey(t)],
]);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = process.argv[2];
  if (!out) throw new Error('usage: node scripts/render.mjs <out dir>');
  const files = renderAll(await loadUser(), await loadSkills());
  await mkdir(out, { recursive: true });
  for (const [file, content] of files) await writeFile(`${out}/${file}`, content);
}
