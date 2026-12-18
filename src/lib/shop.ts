/**
 * Shop directory: Indian sellers of snooker equipment, grouped by part.
 *
 * Every vendor, link and price here comes from a public page (the vendor's own
 * site or its IndiaMART / TradeIndia listing) read in December 2026. Claims a
 * vendor makes about itself (founding year, "authorised distributor") are kept
 * in `says` and shown as the vendor's own words, not as checked facts.
 * Prices are what the listing showed then; sellers change them.
 */

export const SHOP_CHECKED = '2026-12';

export const CATEGORIES = [
  'tables', 'cues', 'balls', 'cloth', 'chalk', 'lights', 'accessories', 'room', 'services', 'online',
] as const;
export type Category = (typeof CATEGORIES)[number];
export const isCategory = (x: string | undefined): x is Category => !!x && (CATEGORIES as readonly string[]).includes(x);

/** Ball colour used for each tab's dot, and the illustration drawn on its cards. */
export const CATEGORY_STYLE: Record<Category, { ball: string; art: Art }> = {
  tables: { ball: 'green', art: 'table' },
  cues: { ball: 'brown', art: 'cue' },
  balls: { ball: 'red', art: 'balls' },
  cloth: { ball: 'green', art: 'cloth' },
  chalk: { ball: 'blue', art: 'chalk' },
  lights: { ball: 'yellow', art: 'light' },
  accessories: { ball: 'pink', art: 'rest' },
  room: { ball: 'purple', art: 'carpet' },
  services: { ball: 'yellow', art: 'tools' },
  online: { ball: 'blue', art: 'store' },
};
export type Art = 'table' | 'cue' | 'balls' | 'cloth' | 'chalk' | 'light' | 'rest' | 'carpet' | 'tools' | 'store';

export type VendorKind = 'distributor' | 'maker' | 'dealer' | 'marketplace' | 'import';
export type ListingHost = 'own' | 'indiamart' | 'tradeindia' | 'marketplace';

export interface Offer {
  cat: Category;
  /** What this seller offers in this part, in a line. */
  what: string;
  /** Brands carried in this part, if the listing names them. */
  brands?: string[];
  /** A price as listed, e.g. "₹1,50,000 per table (6×12 ft)". */
  price?: string;
  /** The page with this offer. */
  url: string;
}

export interface Vendor {
  id: string;
  name: string;
  /** City and state; null when the listing doesn't say. */
  city: string | null;
  state: string | null;
  kind: VendorKind;
  host: ListingHost;
  /** Main page for this vendor: its own site, or its marketplace storefront. */
  url: string;
  address?: string;
  /** Phone as printed on the vendor's public listing. */
  phone?: string;
  /** One-line summary. */
  blurb: string;
  /** What the vendor says about itself, unverified by us. */
  says?: string[];
  offers: Offer[];
}

const IM = 'https://m.indiamart.com';

export const VENDORS: Vendor[] = [
  {
    id: 'snooker-alley',
    name: 'Snooker Alley',
    city: 'Bengaluru', state: 'Karnataka',
    kind: 'distributor', host: 'own',
    url: 'https://snookeralley.com',
    address: '18/3, Andree Road, Shanti Nagar, Bengaluru 560027',
    phone: '+91 80 4383 0960',
    blurb: 'The largest online cue-sports store in India: cues, balls, cloth, tips, chalk and tables, with a showroom in Bengaluru and delivery across India.',
    says: [
      'The only authorised distributor of Aramith balls in India',
      'Authorised distributor of Strachan cloth in India',
      'Runs a Cue Sports Experience Centre in Bengaluru',
      'Pan-India delivery and cloth fitting',
    ],
    offers: [
      { cat: 'balls', what: 'Aramith snooker ball sets, imported and sold as the authorised importer.', brands: ['Aramith'], price: '₹30,900 for an Aramith 1G set', url: 'https://snookeralley.com/products/aramith-1g-snooker-ball-set-1760' },
      { cat: 'cloth', what: 'Strachan worsted cloth, sold with fitting in major cities.', brands: ['Strachan 6811', 'Strachan Superfine'], url: 'https://snookeralley.com/product/strachan-superfine-cloth-1152' },
      { cat: 'cues', what: 'More than 250 snooker and billiard cues, from entry-level to hand-made.', brands: ['Wiraka', 'Ton Praram', 'Master', 'Snooker Alley'], price: 'Wiraka from about ₹2,000; Ton Praram from about ₹15,000', url: 'https://snookeralley.com/collections/snooker-billiard-cues' },
      { cat: 'chalk', what: 'Cue tips and chalk from the major tip makers.', brands: ['Kamui', 'Taom'], price: '₹1,399 for one Kamui Black snooker tip', url: 'https://snookeralley.com/products/taom-fusion-1752' },
      { cat: 'tables', what: 'Snooker, billiards and pool tables, including custom designs.', url: 'https://snookeralley.com/pages/designer-customised-pool-table' },
      { cat: 'accessories', what: 'Rest heads, cue extensions, cases and table care, with a buying guide.', url: 'https://snookeralley.com/blogs/blog/top-snooker-table-accessories-to-buy' },
      { cat: 'services', what: 'Cloth supply and fitting in Bengaluru, Mumbai, Pune, Chennai, Chandigarh and other cities.', url: 'https://snookeralley.com/snooker-table-cloth/bangalore' },
    ],
  },
  {
    id: 'billiard-co',
    name: 'Billiard Co.',
    city: 'New Delhi', state: 'Delhi',
    kind: 'maker', host: 'indiamart',
    url: `${IM}/billiardco`,
    address: '4th Floor, Delite Cinema Building, Asaf Ali Road, Darya Ganj, New Delhi 110002',
    blurb: 'One of the oldest table makers in Delhi: snooker and pool tables, table lights, balls and cues.',
    says: ['Established in 1949'],
    offers: [
      { cat: 'tables', what: 'Solid-wood snooker tables, new and restored.', price: '₹2,00,000 for a 10 ft solid-wood table (partly restored)', url: `${IM}/billiardco/snooker-table.html` },
      { cat: 'lights', what: 'Table lights with metal shades.', price: '₹12,001 for a 7 ft table light', url: `${IM}/billiardco/billiards-table-lights.html` },
      { cat: 'services', what: 'Table making and restoration.', url: `${IM}/billiardco/profile.html` },
    ],
  },
  {
    id: 'pammi',
    name: 'Pammi Billiards',
    city: 'Delhi', state: 'Delhi',
    kind: 'maker', host: 'own',
    url: 'https://pammibilliards.com.webkartindia.com/',
    address: 'Pandav Nagar, Delhi',
    blurb: 'Snooker and pool table maker in east Delhi that also makes LED light panels and installs tables across India.',
    says: ['Making snooker tables since 1990', 'Exports to South Asia and the Middle East', 'Delivery and installation across India'],
    offers: [
      { cat: 'tables', what: 'Full-size and mini snooker tables made to order.', url: 'https://pammibilliards.com.webkartindia.com/snooker-table.htm' },
      { cat: 'lights', what: 'LED light panels sized for snooker tables.', url: 'https://www.pammibilliard.com.webkartindia.com/snooker-led-light-set-panel.htm' },
      { cat: 'services', what: 'Delivery, installation and levelling in cities across India.', url: 'https://www.pammibilliard.com.webkartindia.com/snooker-table-manufacturer.htm' },
    ],
  },
  {
    id: 'sharma',
    name: 'Sharma Billiard Accessories',
    city: 'New Delhi', state: 'Delhi',
    kind: 'dealer', host: 'indiamart',
    url: `${IM}/sharmabilliards`,
    blurb: 'Large Delhi dealer and exporter with one of the widest accessory ranges: chalk, tips, cues, cloth, tables and full room packages.',
    says: ['Manufacturer, exporter, importer and distributor'],
    offers: [
      { cat: 'chalk', what: 'Taom and Triangle chalk, and leather cue tips by the pack.', brands: ['Taom V10', 'Taom Pyro', 'Triangle', 'Elkmaster', "O'min"], price: '₹2,000 for Taom V10 chalk; ₹3,200 for a pack of Elkmaster tips', url: `${IM}/sharmabilliards/billiard-chalk.html` },
      { cat: 'cues', what: 'Snooker cues from club cues to premium ones.', price: 'Up to about ₹90,000', url: `${IM}/sharmabilliards/snooker-cues.html` },
      { cat: 'cloth', what: 'Worsted table cloth.', url: `${IM}/sharmabilliards/billiard-table-cloth.html` },
      { cat: 'tables', what: 'Snooker tables, including a premium table with a full set of accessories.', price: '₹4,50,000 for the premium table with accessories', url: `${IM}/sharmabilliards/snooker-table.html` },
      { cat: 'accessories', what: 'Scoreboards, rests, brushes and covers, sold with tables or on their own.', url: `${IM}/sharmabilliards/know-us.html` },
    ],
  },
  {
    id: 'pm-billiards',
    name: 'PM Billiards',
    city: 'New Delhi', state: 'Delhi',
    kind: 'dealer', host: 'indiamart',
    url: `${IM}/pmbilliards/`,
    blurb: 'Delhi supplier of tournament cloth, cue tips and cues.',
    offers: [
      { cat: 'cloth', what: 'Strachan 30 oz tournament cloth for snooker tables.', brands: ['Strachan'], url: `${IM}/pmbilliards/billiard-cloth.html` },
      { cat: 'chalk', what: 'Snooker cue tips from several makers.', brands: ['Brunswick', "O'min", 'Talisman', 'Sapphire'], url: `${IM}/pmbilliards/billiard-cue-tips.html` },
      { cat: 'cues', what: 'Snooker cues and sticks.', url: `${IM}/pmbilliards/billiard-stick.html` },
    ],
  },
  {
    id: 'bcd',
    name: 'BCD Billiards',
    city: 'Siliguri', state: 'West Bengal',
    kind: 'maker', host: 'indiamart',
    url: `${IM}/bcdbilliards/profile.html`,
    address: 'Pradhan Nagar, Siliguri',
    blurb: 'Table maker serving West Bengal and the North-East, with full-size and mini tables and Aramith ball sets.',
    offers: [
      { cat: 'tables', what: 'International-size 6×12 ft tables in solid wood, and 5×10 ft mini tables.', price: '₹1,50,000 for 6×12 ft; ₹1,05,000 for 5×10 ft', url: `${IM}/bcdbilliards/snooker-table.html` },
      { cat: 'balls', what: 'Aramith snooker ball sets.', brands: ['Aramith'], url: `${IM}/bcdbilliards/snooker-balls.html` },
    ],
  },
  {
    id: 'tanishq',
    name: 'Tanishq Billiards',
    city: 'New Delhi', state: 'Delhi',
    kind: 'maker', host: 'indiamart',
    url: 'https://www.indiamart.com/tanishq-billiards/',
    blurb: 'Delhi maker and seller of snooker and billiards tables.',
    says: ['Making tables since 2010'],
    offers: [
      { cat: 'tables', what: 'Snooker and billiards tables.', url: 'https://www.indiamart.com/tanishq-billiards/' },
    ],
  },
  {
    id: 'sti',
    name: 'Snooker Table Industries',
    city: 'Ghaziabad', state: 'Uttar Pradesh',
    kind: 'maker', host: 'tradeindia',
    url: 'https://www.tradeindia.com/snooker-table-industries-154259389/',
    blurb: 'Table maker in the Delhi NCR.',
    says: ['Founded in 2002'],
    offers: [
      { cat: 'tables', what: 'Snooker tables in standard and mini sizes.', url: 'https://www.tradeindia.com/snooker-table-industries-154259389/' },
    ],
  },
  {
    id: 'diemension',
    name: 'Diemension Billiards',
    city: 'Bengaluru', state: 'Karnataka',
    kind: 'maker', host: 'indiamart',
    url: `${IM}/dimensionbilliards`,
    blurb: 'Bengaluru maker of snooker and pool tables, pockets, balls and cloth.',
    offers: [
      { cat: 'tables', what: 'Snooker and pool tables, with pockets and rails.', url: `${IM}/dimensionbilliards` },
      { cat: 'cloth', what: 'Snooker table cloth.', url: `${IM}/dimensionbilliards` },
    ],
  },
  {
    id: 'cs-billiards',
    name: 'C.S. Billiards',
    city: 'Hyderabad', state: 'Telangana',
    kind: 'dealer', host: 'indiamart',
    url: `${IM}/csbilliards/`,
    blurb: 'Hyderabad supplier of table cloth and cue balls.',
    offers: [
      { cat: 'cloth', what: 'Table cloth for snooker and pool.', url: `${IM}/csbilliards/pool-table-cloth.html` },
      { cat: 'balls', what: 'Cue balls and ball sets.', url: `${IM}/csbilliards/cue-balls.html` },
    ],
  },
  {
    id: 'diana',
    name: 'Diana Billiards',
    city: 'Amritsar', state: 'Punjab',
    kind: 'maker', host: 'indiamart',
    url: `${IM}/dianabilliards/franchisee.html`,
    blurb: 'Punjab maker of wooden cues and seller of ball sets.',
    offers: [
      { cat: 'cues', what: 'Indian-made wooden snooker cues.', url: `${IM}/dianabilliards/franchisee.html` },
      { cat: 'balls', what: 'Snooker and pool ball sets, including Aramith.', brands: ['Aramith'], url: `${IM}/dianabilliards/pool-ball.html` },
    ],
  },
  {
    id: 'chalks-n-cues',
    name: 'Chalks N Cues',
    city: 'Kota', state: 'Rajasthan',
    kind: 'dealer', host: 'indiamart',
    url: `${IM}/chalksncues/about-us.html`,
    blurb: 'Rajasthan seller of snooker tables, cues and accessories.',
    offers: [
      { cat: 'tables', what: 'Snooker tables.', url: `${IM}/chalksncues/about-us.html` },
      { cat: 'cues', what: 'Cues and accessories.', url: `${IM}/chalksncues/about-us.html` },
    ],
  },
  {
    id: 'bomrha',
    name: 'Bomrha Bros',
    city: 'Lucknow', state: 'Uttar Pradesh',
    kind: 'dealer', host: 'indiamart',
    url: `${IM}/bomrha-billiarlucknow`,
    blurb: 'Lucknow seller of club equipment: scoreboards, brushes and cue stands.',
    offers: [
      { cat: 'accessories', what: 'Custom scoreboards, standard and deluxe table brushes, round cue stands.', url: `${IM}/bomrha-billiarlucknow` },
    ],
  },
  {
    id: 'vijul-thakran',
    name: 'Vijul Thakran Billiards',
    city: null, state: null,
    kind: 'dealer', host: 'indiamart',
    url: `${IM}/vijulthakranbilliards`,
    blurb: 'Accessory seller: brass spider rests, brushes, cue cases, chalk boxes and scoreboards.',
    says: ['Established in 2020'],
    offers: [
      { cat: 'accessories', what: 'Brass spider rests, small and medium table brushes, scoreboards.', url: `${IM}/vijulthakranbilliards` },
      { cat: 'cues', what: 'Snooker cue cases.', url: `${IM}/vijulthakranbilliards` },
    ],
  },
  {
    id: 'om-billiard',
    name: 'Om Billiard',
    city: null, state: null,
    kind: 'dealer', host: 'indiamart',
    url: `${IM}/om-billiard/`,
    blurb: 'Cue cases in leatherette and wood.',
    offers: [
      { cat: 'cues', what: 'Leatherette and wooden cue cases.', url: `${IM}/om-billiard/` },
    ],
  },
  {
    id: 'zipsport',
    name: 'Zipsport',
    city: null, state: null,
    kind: 'dealer', host: 'indiamart',
    url: `${IM}/zipsport`,
    blurb: 'Aluminium cue cases and ball triangles.',
    offers: [
      { cat: 'cues', what: 'Aluminium cue cases.', url: `${IM}/zipsport` },
      { cat: 'accessories', what: 'Plastic snooker triangles.', url: `${IM}/zipsport/pool-accessory.html` },
    ],
  },
  {
    id: 'bill-n-snook',
    name: 'Bill N Snook',
    city: 'Kochi', state: 'Kerala',
    kind: 'maker', host: 'indiamart',
    url: `${IM}/billnsnook`,
    blurb: 'Kerala seller of snooker and pool tables that also lays flooring.',
    offers: [
      { cat: 'tables', what: 'Snooker and pool tables.', url: `${IM}/billnsnook/pool-table.html` },
      { cat: 'room', what: 'Complete flooring for game rooms and courts.', url: `${IM}/billnsnook` },
    ],
  },
  {
    id: 'surfaces-india',
    name: 'Surfaces (India) Flooring',
    city: null, state: null,
    kind: 'maker', host: 'indiamart',
    url: `${IM}/surfaces-india/quality.html`,
    blurb: 'Commercial carpet tiles: a common choice for snooker club floors. Ask for a heavy-traffic, low-pile range.',
    says: ['Founded in 1997'],
    offers: [
      { cat: 'room', what: 'Commercial carpet tiles.', url: `${IM}/surfaces-india/quality.html` },
    ],
  },
  {
    id: 'nupin',
    name: 'Nupin Enterprises',
    city: null, state: null,
    kind: 'dealer', host: 'indiamart',
    url: `${IM}/nupinenterprises/services.html`,
    blurb: 'Sports wooden flooring, for a club that wants a hard floor instead of carpet.',
    offers: [
      { cat: 'room', what: 'Sports wooden flooring systems.', url: `${IM}/nupinenterprises/services.html` },
    ],
  },

  /* ---- Marketplaces: many sellers, compare before you buy ---- */
  {
    id: 'indiamart',
    name: 'IndiaMART',
    city: null, state: null,
    kind: 'marketplace', host: 'marketplace',
    url: 'https://dir.indiamart.com/impcat/snooker-tables.html',
    blurb: 'Where most Indian table makers and dealers list. Search by part, then ask several sellers for a quote.',
    offers: [
      { cat: 'online', what: 'All snooker table sellers.', url: 'https://dir.indiamart.com/impcat/snooker-tables.html' },
      { cat: 'tables', what: 'Every snooker table seller on IndiaMART, by city.', url: 'https://dir.indiamart.com/impcat/snooker-tables.html' },
      { cat: 'cues', what: 'Every snooker cue seller.', url: `${IM}/impcat/snooker-cues.html` },
      { cat: 'balls', what: 'Every snooker ball seller.', url: `${IM}/impcat/snooker-balls.html` },
      { cat: 'cloth', what: 'Every table cloth seller.', url: `${IM}/impcat/snooker-table-cloth.html` },
      { cat: 'chalk', what: 'Chalk and cue tip sellers.', url: `${IM}/impcat/billiard-chalk.html` },
      { cat: 'lights', what: 'Every table light seller.', url: `${IM}/impcat/billiard-lights.html` },
      { cat: 'accessories', what: 'Rests, brushes, covers and other accessories.', url: `${IM}/impcat/billiards-accessory.html` },
    ],
  },
  {
    id: 'flipkart',
    name: 'Flipkart',
    city: null, state: null,
    kind: 'marketplace', host: 'marketplace',
    url: 'https://www.flipkart.com/search?q=snooker+cue',
    blurb: 'Fast delivery for cues, chalk and small parts. Check the seller name, since many brands are sold by third parties.',
    offers: [
      { cat: 'online', what: 'Cues, chalk, balls and small accessories.', url: 'https://www.flipkart.com/search?q=snooker+cue' },
    ],
  },
  {
    id: 'amazon-in',
    name: 'Amazon.in',
    city: null, state: null,
    kind: 'marketplace', host: 'marketplace',
    url: 'https://www.amazon.in/s?k=snooker+cue',
    blurb: 'Wide choice of cues, chalk, tips and cases. Prefer listings sold by the brand or an authorised dealer.',
    offers: [
      { cat: 'online', what: 'Cues, chalk, tips, cases and small accessories.', url: 'https://www.amazon.in/s?k=snooker+cue' },
    ],
  },
  {
    id: 'ubuy',
    name: 'Ubuy India',
    city: null, state: null,
    kind: 'import', host: 'marketplace',
    url: 'https://www.ubuy.co.in/productuk/ILI64ZT2E-peradon',
    blurb: 'Brands with no Indian dealer (Peradon, Powerglide and others), shipped from the UK or USA. Shipping and customs are added at checkout.',
    offers: [
      { cat: 'online', what: 'Imported cues and tips from UK and US sellers.', brands: ['Peradon', 'Powerglide', 'Kamui'], url: 'https://www.ubuy.co.in/productuk/ILI64ZT2E-peradon' },
    ],
  },
];

const KIND_ORDER: Record<VendorKind, number> = { distributor: 0, maker: 1, dealer: 2, marketplace: 3, import: 4 };

/** Vendors for one tab, best first: Indian distributors and makers, then dealers, then marketplaces, then imports. */
export function vendorsFor(cat: Category | 'all'): Vendor[] {
  const list = cat === 'all' ? VENDORS.filter((v) => v.kind !== 'marketplace' && v.kind !== 'import') : VENDORS.filter((v) => v.offers.some((o) => o.cat === cat));
  return [...list].sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]
    || (cat === 'all' ? 0 : b.offers.filter((o) => o.cat === cat).length - a.offers.filter((o) => o.cat === cat).length)
    || Number(!!b.address) - Number(!!a.address));
}

export const countFor = (cat: Category) => VENDORS.filter((v) => v.offers.some((o) => o.cat === cat)).length;
