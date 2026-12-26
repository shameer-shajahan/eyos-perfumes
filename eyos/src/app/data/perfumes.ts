/**
 * ALL product content lives here.
 *
 * Bottle and ingredient images come from the "product image" folder next to this project.
 * PLACEHOLDERS to replace with real data: names, taglines, stories, notes, sizes, prices.
 */
export interface Note { name: string; }

export interface Art {
  /** width / height of the image */
  ratio: number;
  /** width of the atomiser's foot as a share of the bottle width; left out when the image is one picture without layers */
  neck?: number;
  /** where the atomiser meets the glass, as a share of the image height */
  base?: number;
}

export interface Perfume {
  slug: string;
  no: string;
  first: string;
  last: string;
  family: string;
  tagline: string;
  intro: string;
  story: string;
  price: number;
  size: string;
  top: Note[];
  heart: Note[];
  base: Note[];
  /** Plain word for the kind of scent, used by the catalogue filter. */
  mood: string;
  /** public/img/bottle/<slug>.webp, plus -body and -cap layers of the same size so it can open. */
  art: Art;
  /** Describes the bottle image. */
  alt: string;
  /** Perfume liquid: the waves, fills and page change. */
  liquid: string;
  /** Dark tone for heavy type. */
  deep: string;
  /** Accent for italic words. */
  accent: string;
  /** Page background mood. */
  paper: string;
  paper2: string;
}

export const PERFUMES: Perfume[] = [
  {
    slug: 'ocean-musk', no: '01', first: 'Ocean', last: 'Musk', family: 'Fresh, aquatic',
    tagline: 'Salt air on clean skin.',
    intro: 'Cold bergamot and crushed mint, drying down to soft musk and cedar.',
    story: 'It opens like a window by the sea. Citrus first, then green leaves, then the warmth of skin after the water dries.',
    price: 129, size: '100 ml',
    top: [{ name: 'Bergamot' }, { name: 'Mint' }, { name: 'Pink pepper' }],
    heart: [{ name: 'Jasmine' }, { name: 'Cardamom' }, { name: 'Sage' }],
    base: [{ name: 'Cedarwood' }, { name: 'White musk' }, { name: 'Amber' }],
    mood: 'Fresh', art: { ratio: 0.5581, neck: 0.4248, base: 0.2758 },
    alt: 'Blue EYOS bottle with a black cap and gold collar', liquid: '#14779f', deep: '#0c3244', accent: '#0f7aa6', paper: '#dce9ee', paper2: '#a6cbd8',
  },
  {
    slug: 'rouge-spice', no: '02', first: 'Rouge', last: 'Spice', family: 'Spicy, bold',
    tagline: 'Say it with heat.',
    intro: 'Blood orange and pink pepper on a bed of rose, anise and warm amber.',
    story: 'A market at closing time. Orange, pepper and anise in the air, a handful of rose petals, and amber glowing underneath.',
    price: 149, size: '100 ml',
    top: [{ name: 'Blood orange' }, { name: 'Pink pepper' }, { name: 'Saffron' }],
    heart: [{ name: 'Red rose' }, { name: 'Star anise' }, { name: 'Cinnamon' }],
    base: [{ name: 'Amber' }, { name: 'Sandalwood' }, { name: 'Vanilla' }],
    mood: 'Spicy', art: { ratio: 0.5686, neck: 0.394, base: 0.2955 },
    alt: 'Rounded deep red EYOS bottle with an engraved black cap and gold collar', liquid: '#a8161a', deep: '#430c10', accent: '#b81f20', paper: '#f2ded8', paper2: '#dda59a',
  },
  {
    slug: 'amber-oud', no: '03', first: 'Amber', last: 'Oud', family: 'Warm, resinous',
    tagline: 'Smoke, resin, slow evenings.',
    intro: 'Saffron and orange peel over dark oud wood, held together with amber.',
    story: 'A lantern-lit room and a tray of resin. The saffron speaks first, the oud takes its time, and the amber stays until morning.',
    price: 159, size: '100 ml',
    top: [{ name: 'Saffron' }, { name: 'Orange peel' }, { name: 'Cinnamon' }],
    heart: [{ name: 'Oud wood' }, { name: 'Rose' }, { name: 'Clove' }],
    base: [{ name: 'Amber' }, { name: 'Vanilla' }, { name: 'Sandalwood' }],
    mood: 'Warm', art: { ratio: 0.536, neck: 0.4288, base: 0.2847 },
    alt: 'Amber EYOS bottle with a black cap and gold collar', liquid: '#b8620c', deep: '#3d1e0c', accent: '#b0560f', paper: '#f0e3d2', paper2: '#dcb98e',
  },
  {
    slug: 'velvet-noir', no: '04', first: 'Velvet', last: 'Noir', family: 'Dark, floral',
    tagline: 'The last one to leave.',
    intro: 'Black plum and pepper folded into rose, with vanilla in the shadows.',
    story: 'Heavy curtains, low light. Plum and pepper arrive together, a rose opens somewhere behind them, and vanilla closes the door.',
    price: 149, size: '100 ml',
    top: [{ name: 'Black plum' }, { name: 'Black pepper' }, { name: 'Bergamot' }],
    heart: [{ name: 'Dark rose' }, { name: 'Jasmine' }, { name: 'Star anise' }],
    base: [{ name: 'Patchouli' }, { name: 'Vanilla' }, { name: 'Tonka' }],
    mood: 'Floral', art: { ratio: 0.5351, neck: 0.4319, base: 0.2716 },
    alt: 'Smoky black EYOS bottle with a black cap and gold collar', liquid: '#6b1c5c', deep: '#2b1029', accent: '#8a2475', paper: '#e8dce6', paper2: '#c3a3c0',
  },
  {
    slug: 'cedar-vert', no: '05', first: 'Cedar', last: 'Vert', family: 'Green, woody',
    tagline: 'A garden after rain.',
    intro: 'Lime zest and basil on a trunk of cedar, with cool moss underneath.',
    story: 'Snap a stem and breathe in. Lime and basil flash past, fig leaf follows, and then you are standing among tall, dry cedars.',
    price: 139, size: '100 ml',
    top: [{ name: 'Lime' }, { name: 'Basil' }, { name: 'Cardamom' }],
    heart: [{ name: 'Fig leaf' }, { name: 'Jasmine' }, { name: 'Green pepper' }],
    base: [{ name: 'Cedarwood' }, { name: 'Vetiver' }, { name: 'Oakmoss' }],
    mood: 'Woody', art: { ratio: 0.5256, neck: 0.4476, base: 0.2902 },
    alt: 'Emerald green EYOS bottle with a black cap and gold collar', liquid: '#17794f', deep: '#0f3324', accent: '#1a7a50', paper: '#dfebe2', paper2: '#a5c9b2',
  },
];

export const bySlug = (s: string) => PERFUMES.find((p) => p.slug === s);
export const nameOf = (p: Perfume) => `${p.first} ${p.last}`;
export const notesOf = (p: Perfume) => [...p.top, ...p.heart, ...p.base];

/** Verified from the Instagram bio and poster. */
export const SHOPS = [
  { name: 'Al Nahda 2', city: 'Dubai', phone: '+971 50 503 9248', tel: '+971505039248' },
  { name: 'Qusais Ind 5', city: 'Wasl Village', phone: '+971 50 503 9349', tel: '+971505039349' },
];
export const INSTAGRAM = 'https://www.instagram.com/eyos.perfumes/';

/** Ingredient cut-outs in public/img/note. Notes without a picture simply show their name. */
const NOTE_IMG: Record<string, string> = {
  Bergamot: 'bergamot', 'Pink pepper': 'pinkpepper', Jasmine: 'jasmine', Cardamom: 'cardamom', Cedarwood: 'cedarwood', Saffron: 'saffron', Cinnamon: 'cinnamon', 'Oud wood': 'oud',
  Rose: 'rose', 'Red rose': 'rose', 'Dark rose': 'rose', Vanilla: 'vanilla', Sandalwood: 'sandalwood', 'Black plum': 'plum', 'Black pepper': 'blackpepper', 'Star anise': 'anise',
  Patchouli: 'oakmoss', Oakmoss: 'oakmoss', Tonka: 'tonka', Lime: 'lime', Basil: 'basil', 'Fig leaf': 'figleaf', 'Blood orange': 'bloodorange',
  Mint: 'mint', Sage: 'sage', 'White musk': 'musk', Amber: 'amber', 'Orange peel': 'orangepeel', Clove: 'clove', 'Green pepper': 'greenpepper', Vetiver: 'vetiver',
};
export const imgOf = (note: string) => (NOTE_IMG[note] ? `img/note/${NOTE_IMG[note]}.webp` : '');
export const bottleImg = (p: Perfume) => `img/bottle/${p.slug}.webp`;
/** Other angles in public/img/view, then the box every bottle comes in. */
export const viewsOf = (p: Perfume) => [...[['front', 'Front'], ['angle', 'Three-quarter'], ['side', 'Side'], ['rear', 'Back']].map(([f, t]) => ({ src: `img/view/${p.slug}-${f}.webp`, t })), { src: 'img/view/box.webp', t: 'The box' }];
