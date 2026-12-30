// Draws the terminal shown in the README: edit SESSION or INFO, then run
//   node assets/terminal.mjs
// It writes terminal.svg and README.md, which shows it with the whole session as alternative text.
// Shapes and colours follow oh-my-posh's default theme, jandedobbeleer.
import { writeFileSync } from 'node:fs';

const USER = 'massimodipaolo';
const INFO = [
  ['Name', 'Massimo Di Paolo'],
  ['Role', 'Developer @ Websolute'],
  ['Location', 'Pesaro, Italy'],
  ['Languages', 'TypeScript, C#, Python'],
  ['Uptime', 'on GitHub since 2016'],
  ['Fuel', 'espresso'],
];
const SESSION = [
  { cmd: 'whoami', out: [USER] },
  { cmd: 'fastfetch', fetch: true },
  { cmd: 'ls ~/interests', dirs: ['ai-engineering/', 'inference/', 'devops/', 'devsecops/'] },
  {
    cmd: 'tail -n 4 ~/.bash_history',
    out: [
      'git commit -m "fix the fix"',
      'docker compose up -d',
      'ollama run mistral "is this AI or just a bunch of if statements?"',
      'git commit -m "fix the fix, final"',
    ],
  },
  { cmd: 'jobs', out: ['[1]-  Running                 ./websolute.sh &', '[2]+  Running                 ./side-projects.sh &'] },
  { cmd: 'exit', out: ['There are running jobs.'] },
];
const ALT = 'Terminal session. ' + SESSION.map((s) => `$ ${s.cmd}: ${s.fetch ? INFO.map((i) => i.join(' ')).join(', ') : (s.dirs ?? s.out).join(' ')}`).join('. ');

const CW = 8.4, LH = 21, COLS = 76, PAD = 20, BAR = 34;

const COLORS = { bg: '#0C0C0C', bar: '#1F1F1F', fg: '#CCCCCC', accent: '#C386F1', dir: '#61D6D6' };
const PROMPT = [[` ${USER} `, '#FFFFFF', '#C386F1'], [' ~ ', '#FFFFFF', '#FF479C'], [' main ≡ ', '#193549', '#FFFB38']];

/** The shell penguin, 120×120: the same drawing as the logo of coolify-tui, on yellow. */
const PENGUIN = `<rect width="120" height="120" rx="26" fill="#FFC83D"/>
<g transform="translate(60 60) scale(.8) translate(-60 -61)">
<path fill="#E8501A" d="M34 102h20v10H34zM66 102h20v10H66z"/>
<path fill="#17191C" d="M20 104V50a40 40 0 0 1 80 0v54z"/>
<path fill="#FFF" d="M32 95V52a15 15 0 0 1 28-7 15 15 0 0 1 28 7v43z"/>
<circle cx="46" cy="52" r="5" fill="#17191C"/><circle cx="74" cy="52" r="5" fill="#17191C"/>
<path fill="none" stroke="#E8501A" stroke-width="8" stroke-linecap="square" d="M50 65l11 9-11 9"/>
<path fill="#17191C" d="M66 80h14v7H66z"/>
</g>`;

const n = (v) => +v.toFixed(2);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

class Term {
  y = BAR + 12;
  body = '';
  raw(s) { this.body += s + '\n'; }
  /** Writes at a column and returns the next one. The width is fixed, whatever monospace font the reader has. */
  text(col, s, fill, bold = false) {
    // One element per chunk: SVG collapses repeated spaces.
    for (const { 0: t, index } of s.matchAll(/\S+(?: \S+)*/g)) this.raw(`<text x="${n(PAD + (col + index) * CW)}" y="${n(this.y + 15)}" fill="${fill}"${bold ? ' font-weight="700"' : ''} textLength="${n(t.length * CW)}" lengthAdjust="spacingAndGlyphs">${esc(t)}</text>`);
    return col + s.length;
  }
  powerline(col, segs) {
    const h = LH - 1, y = this.y;
    const left = PAD + (col + 1) * CW;
    this.raw(`<path fill="${segs[0][2]}" d="M${n(left + 0.5)} ${y}a${h / 2} ${h / 2} 0 0 0 0 ${h}z"/>`);
    col++;
    // Right to left, so that each arrow lies on top of the next block.
    const cols = segs.map(([s], i) => segs.slice(0, i).reduce((c, [p], j) => c + p.length + (j ? 1 : 0), col));
    for (let i = segs.length - 1; i >= 0; i--) {
      const [s, fg, bg] = segs[i], x = PAD + cols[i] * CW, end = x + (s.length + (i ? 1 : 0)) * CW;
      this.raw(`<path fill="${bg}" d="M${n(x)} ${y}H${n(end)}l${CW} ${h / 2}-${CW} ${h / 2}H${n(x)}z"/>`);
      this.text(cols[i] + (i ? 1 : 0), s, fg);
    }
    col = cols.at(-1) + segs.at(-1)[0].length + (segs.length > 1 ? 1 : 0);
    return col + 1;
  }
}

const t = new Term();
SESSION.forEach((step) => {
  t.text(t.powerline(0, PROMPT) + 1, step.cmd, COLORS.fg, true);
  t.y += LH + 2;
  if (step.fetch) {
    t.raw(`<g transform="translate(${PAD} ${t.y + 4}) scale(1.35)">${PENGUIN}</g>`);
    t.text(23, `${USER}@github`, COLORS.accent, true);
    t.y += LH;
    t.text(23, '-'.repeat(USER.length + 7), COLORS.fg);
    for (const [k, v] of INFO) {
      t.y += LH;
      t.text(23, k, COLORS.accent, true);
      t.text(34, v, COLORS.fg);
    }
    t.y += LH;
  } else if (step.dirs) {
    step.dirs.reduce((c, d) => t.text(c, d, COLORS.dir, true) + 2, 0);
    t.y += LH;
  } else {
    for (const line of step.out) { t.text(0, line, COLORS.fg); t.y += LH; }
  }
  t.y += 11;
});
const c = t.powerline(0, PROMPT) + 1;
t.raw(`<path class="cursor" fill="${COLORS.fg}" d="M${n(PAD + c * CW)} ${t.y + 2}h${CW}v${LH - 5}h-${CW}z"/>`);
const w = n(COLS * CW + 2 * PAD), h = t.y + LH + 16;
writeFileSync(
  new URL('terminal.svg', import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(ALT)}" font-family="ui-monospace,'Cascadia Mono',Menlo,Consolas,'DejaVu Sans Mono',monospace" font-size="14" shape-rendering="geometricPrecision">
<style>@keyframes b{50%{opacity:0}}.cursor{animation:b 1.1s steps(1) infinite}@media(prefers-reduced-motion:reduce){.cursor{animation:none}}</style>
<rect width="${w}" height="${h}" rx="10" fill="${COLORS.bg}"/>
<path fill="${COLORS.bar}" d="M0 ${BAR}V10a10 10 0 0 1 10-10H${w - 10}a10 10 0 0 1 10 10V${BAR}z"/>
<circle cx="20" cy="17" r="6" fill="#FF5F57"/><circle cx="40" cy="17" r="6" fill="#FEBC2E"/><circle cx="60" cy="17" r="6" fill="#28C840"/>
<text x="${w / 2}" y="22" text-anchor="middle" font-size="12.5" fill="${COLORS.fg}" opacity=".7">bash: ~</text>
${t.body}</svg>
`,
);
writeFileSync(new URL('../README.md', import.meta.url), `<img src="assets/terminal.svg" width="${w}" alt="${esc(ALT)}">\n`);
