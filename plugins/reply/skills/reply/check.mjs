#!/usr/bin/env node
// Checks a drafted post or reply against your writing habits. Deterministic: no AI, no network, no cost.
// checks.js holds the sentence checks; your habits are counted from your own posts in samples.md.
//
// usage:
//   node check.mjs draft.json            # post mode: {"input", "linkedin", "x_lines", "linkedin_subjects", "x_subjects"}
//   node check.mjs draft.json --reply    # reply mode: {"input", "reply", "reply_subjects"}
//   node check.mjs --profile             # print the habits counted from samples.md (used when setting up your voice)
//   add --md to also write draft.md next to the JSON (uses "title" and "original" from the JSON)
//   add --voice <folder> if your VOICE.md and samples.md are not in ~/.claude/voice
//
// "input" is your text in English (a faithful English version when you wrote or spoke another language).
// The script tidies what can be fixed without changing meaning (sentence starts, name capitals, X line layout),
// checks the rest, writes the tidied text back into the same JSON file as final_*, and prints what still fails.
// Exit code 0 = everything passes, 1 = something fails, 2 = bad input.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
await import(path.join(here, 'checks.js'));
const C = globalThis.LPKChecks;

const argv = process.argv.slice(2);
const vi = argv.indexOf('--voice');
const voiceDir = vi >= 0 && argv[vi + 1] ? path.resolve(argv[vi + 1].replace(/^~(?=\/|$)/, os.homedir())) : path.join(os.homedir(), '.claude', 'voice');
const samplesFile = path.join(voiceDir, 'samples.md');
const readSamples = () => fs.existsSync(samplesFile) ? fs.readFileSync(samplesFile, 'utf8').replace(/<!--[\s\S]*?-->/g, '').trim() : '';

if (argv.includes('--profile')) {
  const v = C.voiceProfile(readSamples());
  if (!v.posts) { console.error('no posts found in ' + samplesFile + ' (separate posts with a line of three dashes)'); process.exit(2); }
  console.log(JSON.stringify({ samples: samplesFile, ...v, chips: C.voiceChips(v) }, null, 2));
  process.exit(0);
}

const file = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--voice');
const replyMode = argv.includes('--reply');
if (!file) { console.error('usage: node check.mjs draft.json [--reply] [--md] [--voice <folder>]'); process.exit(2); }
let j;
try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.error('cannot read JSON: ' + e.message); process.exit(2); }
const input = String(j.input || '').trim();
if (!input) { console.error('"input" is empty'); process.exit(2); }

const samples = readSamples();
if (!samples) console.error('note: no samples at ' + samplesFile + ', so the check uses plain defaults (sentence case). Set up your voice for a closer match.');
const voice = C.voiceProfile(samples);
// Names to keep: the ones the input itself writes with capitals, plus brand names with an inner capital from the
// samples (LinkedIn, ChatFrom) when the input mentions them. Plain capitalised words from the samples are not forced:
// in testing that turned a quoted "get early access" into "Get" and a lowercase product name into a capitalised one.
const low = input.toLowerCase();
const inSamples = C.extractNames(samples).filter(n => n.length >= 4 && /[a-z][A-Z]/.test(n) && new RegExp('(^|[^a-z0-9])' + n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)').test(low));
let names = [...new Set(C.extractNames(input).concat(inSamples))]
  // drop single letters (5M, 7.7K) and link codes with mixed case and digits (lnkd.in/gWqRnyV4)
  .filter(n => n.length >= 2 && !(/\d/.test(n) && /[a-z]/.test(n) && /[A-Z]/.test(n)))
  // A capitalised word that the input also writes in lowercase is part of a longer name, not a name of its own:
  // "Claude Code" must not turn "zero lines of code" into "zero lines of Code". Keep the whole phrase instead.
  .filter(n => /\s/.test(n) || !/^[A-Z][a-z]+$/.test(n) || !new RegExp('(^|[^A-Za-z0-9])' + n.toLowerCase() + '([^A-Za-z0-9]|$)').test(input));
// Multi-word names ("Claude Code", "Product Hunt"): runs of two or more neighbouring capitalised name words.
for (const m of input.matchAll(/[A-Z][A-Za-z0-9+#]*(?:\s+[A-Z][A-Za-z0-9+#]*)+/g)) {
  const ws = m[0].split(/\s+/), all = C.extractNames(input);
  const kept = ws.filter((w, i) => all.includes(w) || (i === 0 && m.index > 0));
  if (kept.length === ws.length) names.push(m[0]);
}
names.sort((a, b) => b.length - a.length);
const isNote = C.chars(input) < 160 && C.splitSentences(input).length <= 2;
const ctx = { voice, names, samples, draft: input, isNote, sentenceCase: !voice.lowercase };

// Extra habits of this writer that checks.js does not look at.
function extraChecks(text, label) {
  const out = [];
  // the em dash (—) is already caught by checks.js as stock AI phrasing
  if (/\s–\s/.test(text)) out.push(label + ': remove the dash (–). The writer never uses one; use a comma, "so" or a new sentence.');
  if (/→|->|=>/.test(text)) out.push(label + ': remove the arrow. Say it in words ("went from X to Y").');
  if (/\*\*|__/.test(text)) out.push(label + ': remove the ** or __ markup. LinkedIn and X show it as plain characters.');
  if (label === 'X' && /(^|\n\n)(to|into|and|but|so)\s[^\n]*/i.test(text) && /\bfrom\b/i.test(text)) {
    const bad = (text.match(/(?:^|\n\n)((?:to|into)\s[^\n]*)/i) || [])[1];
    if (bad) out.push('X: "' + bad + '" carries on the line before it. A change stays on one line; if "from … to …" is too long, keep only the new wording ("the headline became \"…\"").');
  }
  return out;
}

function tidy(kind, raw, subjects) {
  // layoutX splits an X line at every full stop, even one inside a quote ("stop checking 10 apps every morning."),
  // which broke a before/after line in two in testing. Protect stops right before a closing quote while laying out.
  const QSTOP = '\uE000';
  const protect = v => Array.isArray(v) ? v.map(protect) : String(v == null ? '' : v).replace(/([.?!])(["”'’])/g, (m, a, b) => QSTOP + ({ '.': 'd', '?': 'q', '!': 'e' })[a] + b);
  const restore = v => v.replace(new RegExp(QSTOP + '([dqe])', 'g'), (m, a) => ({ d: '.', q: '?', e: '!' })[a]);
  let t = C.dropAddedMetric(kind === 'x' ? restore(C.layoutX(protect(raw))) : String(raw || '').trim(), input);
  t = voice.lowercase ? C.tidyLowercase(t, names) : C.tidySentenceCase(t, names);
  let check = C.checkPost(t, kind === 'reply' ? 'x' : kind, ctx, subjects);
  if (check.failed.includes('names')) { t = C.fixNames(t, names); check = C.checkPost(t, kind === 'reply' ? 'x' : kind, ctx, subjects); }
  let items = check.items, fixes = check.fixes;
  if (kind === 'x' && check.failed.includes('length')) {
    // X counts every link as 23 characters, whatever its real length
    const w = C.chars(t.replace(/https?:\/\/\S+/g, 'x'.repeat(23)));
    if (w <= 280 && w >= 60) {
      items = items.map(i => i.id !== 'length' ? i : { ...i, ok: true, detail: w + ' / 280 characters as X counts them (a link counts as 23)' });
      fixes = fixes.filter(f => !/^X: the post is \d+ characters/.test(f));
    }
  }
  if (kind === 'linkedin' && check.failed.includes('paras')) {
    // A short "- " list is a common habit (22 of 36 posts in the author's own set). checks.js counts each item as a
    // sentence and calls the list a wall, which real posts failed in testing. A list is fine when every
    // line is short, with at most one lead-in line ("it breaks for small reasons:").
    const isListPara = p => {
      const ls = p.split('\n').map(l => l.trim()).filter(Boolean);
      const items = ls.filter(l => /^[-•]\s/.test(l));
      const lead = ls.length - items.length;
      return items.length >= 2 && lead <= 1 && (lead === 0 || !/^[-•]\s/.test(ls[0])) && ls.every(l => C.chars(l) <= 140);
    };
    const walls = C.splitParagraphs(t).filter(p => (C.chars(p) > 240 || C.splitSentences(p).length > 3) && !isListPara(p));
    items = items.map(i => i.id !== 'paras' ? i : { ...i, ok: !walls.length, detail: walls.length ? walls.length + ' paragraph(s) too long' : 'short paragraphs and short lists' });
    fixes = fixes.filter(f => !f.startsWith('LinkedIn: split this paragraph') || walls.some(p => f.includes(p.slice(0, 80))));
  }
  if (kind === 'reply') {
    // a reply is one short paragraph: the X post layout rules don't apply, only the sentence rules
    items = items.filter(i => !['layout', 'hook', 'length'].includes(i.id));
    fixes = fixes.filter(f => !/^X: (the first line|every line starts|the post has|the post is|".*" is \d+ characters on one line)/.test(f));
    const n = C.chars(t), s = C.splitSentences(t).length;
    const okLen = n <= 280 && s <= 3;
    items.push({ id: 'length', ok: okLen, label: 'Short reply', detail: n + ' characters, ' + s + ' sentence(s) (aim about 150, 1 to 3 sentences)' });
    if (!okLen) fixes.push('Reply: it is ' + n + ' characters and ' + s + ' sentences. Cut it to 1 to 3 sentences, about 150 characters.');
    fixes = fixes.map(f => f.replace(/^X:/, 'Reply:'));
  }
  const label = kind === 'x' ? 'X' : kind === 'reply' ? 'Reply' : 'LinkedIn';
  const extra = extraChecks(t, label);
  if (extra.length) items = items.concat([{ id: 'marks', ok: false, label: 'No dashes, arrows or markup', detail: extra.length + ' found' }]);
  fixes = fixes.concat(extra);
  const failed = items.filter(i => !i.ok).map(i => i.id);
  return { text: t, ok: failed.length === 0, failed, items, fixes };
}

// only the parts present are checked (you may ask for just X or just LinkedIn)
const xIn = Array.isArray(j.x_lines) && j.x_lines.length ? j.x_lines : j.x;
const parts = {};
if (replyMode) parts.reply = tidy('reply', j.reply, j.reply_subjects);
else {
  if (String(j.linkedin || '').trim()) parts.linkedin = tidy('linkedin', j.linkedin, j.linkedin_subjects);
  if (xIn && String(xIn).trim()) parts.x = tidy('x', xIn, j.x_subjects);
}
if (!Object.keys(parts).length) { console.error(replyMode ? '"reply" is empty' : 'nothing to check: give "linkedin" and/or "x_lines"'); process.exit(2); }

for (const [k, r] of Object.entries(parts)) { j['final_' + k] = r.text; }
j.checks = Object.fromEntries(Object.entries(parts).map(([k, r]) => [k, { ok: r.ok, failed: r.failed, items: r.items.map(i => ({ id: i.id, ok: i.ok, detail: i.detail })) }]));
j.input_kind = isNote ? 'note (build it out)' : 'draft (keep its points)';
fs.writeFileSync(file, JSON.stringify(j, null, 2));

// --md: write the .md next to the JSON (same name), so nobody has to assemble it by hand.
if (process.argv.includes('--md')) {
  const st = p => !p ? '' : p.ok ? 'pass' : 'fail (' + p.failed.join(', ') + ')';
  const status = Object.entries(parts).map(([k, r]) => (k === 'x' ? 'X ' : k === 'linkedin' ? 'LinkedIn ' : 'reply ') + st(r)).join(' / ');
  const now = new Date(), pad = n => String(n).padStart(2, '0');
  const stamp = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes());
  const original = String(j.original || j.input).trim();
  const translated = original !== String(j.input).trim();
  let md = '# ' + (j.title || 'Draft') + '\n\nMade ' + stamp + ' · voice: ' + path.join(voiceDir, 'VOICE.md') + ' · check: ' + status + '\n';
  if (parts.x) md += '\n## X\n\n' + parts.x.text + '\n';
  if (parts.linkedin) md += '\n## LinkedIn\n\n' + parts.linkedin.text + '\n';
  if (parts.reply) md += '\n## Reply\n\n' + parts.reply.text + '\n';
  md += '\n## ' + (parts.reply ? 'The post and your note' : 'Your note') + '\n\n' + original + '\n';
  if (translated) md += '\n## In English\n\n' + String(j.input).trim() + '\n';
  fs.writeFileSync(file.replace(/\.json$/i, '') + '.md', md);
}

const allOk = Object.values(parts).every(r => r.ok);
console.log('input: ' + j.input_kind + ' · voice: ' + (voice.lowercase ? 'lowercase' : 'sentence case') + ', about ' + voice.wordsPerSentence + ' words a sentence');
for (const [k, r] of Object.entries(parts)) {
  console.log('\n== ' + k + ': ' + (r.ok ? 'PASS' : 'FAIL (' + r.failed.join(', ') + ')') + ' ==');
  for (const i of r.items) console.log((i.ok ? '  ok   ' : '  FAIL ') + i.label + ': ' + i.detail);
  console.log('\n' + r.text);
}
const fixes = Object.values(parts).flatMap(r => r.fixes);
if (fixes.length) console.log('\n== fix only these, keep everything else ==\n- ' + fixes.join('\n- '));
process.exit(allOk ? 0 : 1);
