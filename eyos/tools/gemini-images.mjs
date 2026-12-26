#!/usr/bin/env node
/**
 * Makes EYOS images with Google Gemini, using the bottle pictures as reference.
 *
 *   node tools/gemini-images.mjs list                 what can be made
 *   node tools/gemini-images.mjs note vanilla basil   ingredients on a transparent background
 *   node tools/gemini-images.mjs bottle rouge-spice   a studio shot of the same bottle
 *   node tools/gemini-images.mjs note --missing       every ingredient the site has no picture for
 *   add --dry to print the prompt and cost without calling Gemini
 *   node tools/gemini-images.mjs use note vanilla     put a result you like on the site
 *
 * Needs GEMINI_API_KEY in the environment. The Gemini image API is paid: check current prices before a big run.
 * Results wait in gemini-out/ so you can look at them first.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, 'gemini-out'), IMG = join(ROOT, 'public/img');
const MODEL = 'gemini-nano-banana-3', URL = 'https://generativelanguage.googleapis.com/v1beta/interactions', PRICE = 0.05;

const NOTES = {
  basil: 'a fresh sprig of green basil', plum: 'one ripe black plum with a second plum cut in half', cedarwood: 'two rough pieces of cedar wood with visible grain and bark', figleaf: 'one fresh green fig leaf',
  greenpepper: 'a small cluster of green peppercorns on the stem', oud: 'a few dark resinous oud (agarwood) chips', patchouli: 'a sprig of patchouli leaves', sandalwood: 'three short sandalwood sticks and shavings',
  tonka: 'four wrinkled black tonka beans', vanilla: 'three dark vanilla pods crossing each other', vetiver: 'a small bundle of dry vetiver roots', musk: 'one open white cotton boll',
  oakmoss: 'a tuft of pale oakmoss lichen', sage: 'a few fresh sage leaves', bergamot: 'one bergamot fruit and a cut half', pinkpepper: 'a small loose pile of pink peppercorns',
};
const BOTTLES = {
  'ocean-musk': 'blue glass, black cap, gold collar', 'amber-oud': 'amber glass, black cap, gold collar', 'velvet-noir': 'smoky black glass, black cap, gold collar', 'cedar-vert': 'emerald green glass, black cap, gold collar', 'rouge-spice': 'rounded deep red glass, engraved black cap, gold collar',
};
const REAL = 'Real product photograph, 85mm lens, soft daylight from the left, natural texture, true colours. Not a 3D render, not an illustration.';
const prompt = {
  note: (n) => `${NOTES[n]}, photographed as a single object seen slightly from above. ${REAL} Isolated on a fully transparent background, no shadow, no surface, no text, whole object inside the frame.`,
  bottle: (s) => `The exact EYOS perfume bottle from the reference photos (${BOTTLES[s]}), standing upright, seen straight from the front, whole bottle in frame. Keep the shape, cap, glass colour, liquid and the EYOS lettering exactly as in the references. ${REAL} Isolated on a fully transparent background, no hand, no props, no shadow, no extra text.`,
};
const refs = (s) => ['front', 'angle', 'side'].map((v) => join(IMG, 'view', `${s}-${v}.webp`)).filter(existsSync);

async function make(kind, name) {
  const input = [{ type: 'text', text: prompt[kind](name) }];
  if (kind === 'bottle') for (const f of refs(name)) input.push({ type: 'image', mime_type: 'image/webp', data: readFileSync(f).toString('base64') });
  const res = await fetch(URL, {
    method: 'POST', signal: AbortSignal.timeout(180_000),
    headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'Content-Type': 'application/json', 'Api-Revision': '2026-05-20' },
    body: JSON.stringify({ model: MODEL, input, response_format: { type: 'image', background: 'transparent', mime_type: 'image/png', aspect_ratio: kind === 'note' ? '1:1' : '3:4', image_size: '2K' } }),
  });
  if (!res.ok) throw new Error(`Gemini answered ${res.status}: ${(await res.text()).slice(0, 400)}`);
  const data = (await res.json()).steps?.filter((s) => s.type === 'model_output').flatMap((s) => s.content ?? []).find((c) => c.type === 'image')?.data;
  if (!data) throw new Error('Gemini sent no image back (it may have declined the prompt).');
  mkdirSync(OUT, { recursive: true }); const f = join(OUT, `${kind}-${name}.png`); writeFileSync(f, Buffer.from(data, 'base64')); return f;
}

const args = process.argv.slice(2), dry = args.includes('--dry'), missing = args.includes('--missing'), [cmd, ...rest] = args.filter((a) => !a.startsWith('--'));
const known = { note: NOTES, bottle: BOTTLES };
const fail = (m) => { console.error(m); process.exit(1); };

if (cmd === 'use') {
  const [kind, name] = rest; if (!known[kind]?.[name]) fail('Say what to use, for example: use note vanilla');
  const src = join(OUT, `${kind}-${name}.png`), dst = join(IMG, kind, `${name}.webp`); if (!existsSync(src)) fail(`${src} does not exist yet.`);
  try { execFileSync('cwebp', ['-quiet', '-q', '86', '-alpha_q', '95', '-resize', '0', kind === 'note' ? '420' : '1000', src, '-o', dst]); } catch { fail('cwebp is needed: brew install webp'); }
  console.log(`Saved ${dst}`);
  console.log(kind === 'note' ? `Now add the note name to NOTE_IMG in src/app/data/perfumes.ts, pointing at '${name}'.` : `Now, in src/app/data/perfumes.ts, set this perfume's art to { ratio: width / height }. Without "neck" the site shows this single picture; with it, the separate cap and glass layers.`);
} else if (known[cmd]) {
  const names = missing && cmd === 'note' ? Object.keys(NOTES).filter((n) => !existsSync(join(IMG, 'note', `${n}.webp`))) : rest;
  const bad = names.filter((n) => !known[cmd][n]); if (!names.length || bad.length) fail(`${bad.length ? `Unknown: ${bad.join(', ')}. ` : ''}Choose from: ${Object.keys(known[cmd]).join(', ')}`);
  console.log(`${names.length} image(s), roughly $${(names.length * PRICE).toFixed(2)} at the last price seen.`);
  if (dry) { for (const n of names) console.log(`\n[${n}]${cmd === 'bottle' ? ` with ${refs(n).length} reference photo(s)` : ''}\n${prompt[cmd](n)}`); process.exit(0); }
  if (!process.env.GEMINI_API_KEY) fail('GEMINI_API_KEY is not set. Create a key at https://aistudio.google.com/apikey, then: export GEMINI_API_KEY=...');
  for (const n of names) { try { console.log('Made', await make(cmd, n)); } catch (e) { fail(`${n}: ${e.message}`); } }
} else {
  console.log(`note:   ${Object.keys(NOTES).join(', ')}\nbottle: ${Object.keys(BOTTLES).join(', ')}\n\nAdd --dry to see the prompt first.`);
}
