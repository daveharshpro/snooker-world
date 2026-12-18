/**
 * Snooker table buying guide: every part of a table at four levels of quality,
 * and the professional tables we point buyers to.
 *
 * Written in English only for now (like the Learn course): other languages show
 * this text with a note. Facts about tables and suppliers come from the sources
 * listed in TABLE_GUIDE.sources; Indian prices are sellers' listings in Dec 2026.
 */

export const TIERS = ['entry', 'club', 'pro', 'championship'] as const;
export type Tier = (typeof TIERS)[number];

export interface TierInfo {
  name: string;
  /** Snooker ball colour for the tier, lowest value to highest. */
  ball: 'yellow' | 'green' | 'blue' | 'black';
  forWho: string;
  price: string;
  sum: string;
}

export interface Part {
  id: string;
  name: string;
  why: string;
  levels: Record<Tier, { spec: string; text: string; names?: string[] }>;
  ask: string;
}

export interface Pick {
  name: string;
  maker: string;
  tier: Tier;
  why: string;
  bestFor: string;
  india: string;
  watch?: string;
  links: { label: string; url: string }[];
}

export interface PickGroup { title: string; picks: Pick[] }

export interface TableGuide {
  title: string;
  lede: string;
  tiersTitle: string;
  tiersIntro: string;
  tiers: Record<Tier, TierInfo>;
  advice: { title: string; text: string };
  partsTitle: string;
  partsIntro: string;
  parts: Part[];
  kitTitle: string;
  kitIntro: string;
  kit: Part[];
  askLabel: string;
  picksTitle: string;
  picksIntro: string;
  picks: PickGroup[];
  labels: { bestFor: string; india: string; watch: string; tier: string; forWho: string; price: string; jump: string; names: string };
  checklistTitle: string;
  checklist: string[];
  sourcesTitle: string;
  sources: { label: string; url: string }[];
  makersCta: string;
}

const en: TableGuide = {
  title: 'Snooker table buying guide',
  lede: 'A snooker table is a set of parts: slate, frame, legs, cushions, cloth and pockets. The parts decide how it plays and how long it lasts. This guide explains each part at four levels of quality, from a home table to a championship table, and then names the professional tables we recommend.',

  tiersTitle: 'The four levels',
  tiersIntro: 'Levels go from the lowest-value ball to the highest. Prices are what Indian sellers listed in December 2026 for a table with fitting. Imported tables cost more once shipping and import duty are added.',
  tiers: {
    entry: {
      name: 'Entry', ball: 'yellow',
      forWho: 'Families and beginners playing at home for fun.',
      price: 'Under about ₹1 lakh. A 10 × 5 ft slate table is listed from about ₹1,05,000.',
      sum: 'Small table, board or thin slate, basic rubber and felt.',
    },
    club: {
      name: 'Club', ball: 'green',
      forWho: 'Snooker parlours, clubs, colleges and keen home players.',
      price: 'About ₹1.1–2 lakh for an Indian-made 12 × 6 ft slate table.',
      sum: 'Full-size, 5-piece slate, hardwood frame, worsted cloth.',
    },
    pro: {
      name: 'Professional', ball: 'blue',
      forWho: 'Premium clubs, academies and serious players who practise daily.',
      price: 'About ₹2–4 lakh in Indian listings; imported brands cost more.',
      sum: '45 mm slate, heavy frame, branded rubber, tournament cloth.',
    },
    championship: {
      name: 'Championship', ball: 'black',
      forWho: 'Tournament venues, national academies and ranking events.',
      price: 'About ₹9 lakh and up. A Star XW101-12S is listed in India at ₹9,00,000 a set.',
      sum: 'Built to WPBSA tolerances, tournament pockets, steel-block cushions, heated bed.',
    },
  },
  advice: {
    title: 'Our advice for most Indian clubs',
    text: 'Buy an Indian-made 12 × 6 ft table with 45 mm, 5-piece slate from an established maker. Spend the money you save on the parts you feel on every shot: Strachan cloth, Northern Rubber cushions and a good fitter. That table plays close to professional standard for a fraction of the price.',
  },

  partsTitle: 'Every part, from entry to championship',
  partsIntro: 'For each part: what it does, what you get at each level, the grade and brand names to look for, and what to ask the seller.',
  parts: [
    {
      id: 'size', name: 'Size and height',
      why: 'A full-size table is 12 × 6 ft. Under WPBSA rules the playing area between the cushion faces is 3,569 × 1,778 mm (11 ft 8½ in × 5 ft 10 in), within ±13 mm. The cushion rail is 851–876 mm above the floor. Smaller tables are fine for fun, but angles and cue power don\'t carry over to full size.',
      levels: {
        entry: { spec: '6 × 3 ft to 8 × 4 ft', text: 'Fits a living room. Good for children and casual games, but not for learning match play.', names: ['6 ft', '7 ft', '8 ft', 'Folding / dining-top tables'] },
        club: { spec: '10 × 5 ft or 12 × 6 ft', text: 'A 10 × 5 ft table needs a room of about 18 × 13 ft and suits juniors. Clubs should go full size.', names: ['10 × 5 ft ("mini snooker")', '12 × 6 ft'] },
        pro: { spec: '12 × 6 ft full size', text: 'The size every tournament is played on. Needs a room of about 22 × 16 ft.', names: ['12 × 6 ft full size'] },
        championship: { spec: '12 × 6 ft built to WPBSA tolerances', text: 'Playing area, cushion height and pockets all checked against the official specification.', names: ['WPBSA specification', 'Tournament specification'] },
      },
      ask: 'Measure the room before anything else. Riley gives 671 × 489 cm (about 22 × 16 ft) for its 12 ft table, so players can cue from every side.',
    },
    {
      id: 'slate', name: 'Bed (slate)',
      why: 'The bed is what the ball rolls on. If it isn\'t perfectly flat, slow balls drift off line. Full-size tables use five pieces of slate, modern ones about 45 mm thick. Together they weigh close to a tonne.',
      levels: {
        entry: { spec: 'Board, MDF or thin slate', text: 'Board beds warp in humid weather and never play true again. Thin slate (under about 25 mm) is better but can sag.', names: ['MDF / board bed', 'Plywood bed', '18–25 mm slate', '1-piece slate (small tables)'] },
        club: { spec: '5-piece slate, about 30–45 mm', text: 'Indian or Chinese slate, joints filled and levelled by the fitter. Plays well when fitted carefully. Some Indian listings offer a marble bed instead: ask why, because slate is the standard.', names: ['Indian slate', 'Chinese slate', '30 / 35 / 40 mm', '5-piece'] },
        pro: { spec: '45 mm, 5-piece, honed flat', text: 'Slate from a named quarry, ground flat, dowelled and bolted to the frame.', names: ['Italian slate', 'Brazilian slate', 'Selected Chinese slate', '45 mm, 5-piece'] },
        championship: { spec: '45 mm, matched and precision-ground', text: 'Selected slates matched as a set and ground to a tight flatness tolerance, with heaters under the bed.', names: ['Matched 5-piece set', 'Precision-ground', 'Tournament slate'] },
      },
      ask: 'Ask for the slate thickness, number of pieces, quarry and flatness in writing. Quality varies more between factories than between countries, so judge the maker, not only the quarry.',
    },
    {
      id: 'heating', name: 'Bed heating',
      why: 'Damp cloth plays slow and heavy. A heater under the slate keeps the cloth dry, so the table plays the same in the monsoon as in winter.',
      levels: {
        entry: { spec: 'None', text: 'Fine for occasional play in a dry room. Riley advises against heaters on its home tables, because steady heat can dry out the wood.', names: ['No heating'] },
        club: { spec: 'None; dry room instead', text: 'Air-conditioning or a dehumidifier keeps the cloth usable. Cover the table when it isn\'t in use.', names: ['AC / dehumidifier', 'Dust cover'] },
        pro: { spec: 'Heater pads or a heater mat with a thermostat', text: 'Flat pads fixed flush under the slate, or a hot-wire mat, switched by a thermostat. One supplier\'s full-size kit is 880 W for club tables. Worth it in humid cities like Mumbai, Chennai and Kolkata.', names: ['Heater pads (club kit, ~880 W)', 'Hot-wire heater mat', 'Single thermostat'] },
        championship: { spec: 'Competition heating under every slate', text: 'A higher-power competition kit (about 1,400 W for a 12 ft table from the same supplier), or tubular heaters, with thermostat control so the cloth stays dry all session.', names: ['Competition heater pads (~1,400 W)', 'Tubular heaters', 'Thermostat per heater / digital controller'] },
      },
      ask: 'In a humid city, ask whether a heater kit can be fitted now or later, its wattage and what it costs to run. Keep tubular heaters well below the slate, never touching wood.',
    },
    {
      id: 'frame', name: 'Frame and body (wood)',
      why: 'The frame carries more than a tonne of slate. If it flexes or the wood moves, the bed goes out of level.',
      levels: {
        entry: { spec: 'Particleboard or MDF with veneer', text: 'Light and cheap. Can sag under slate and swell if it gets damp.', names: ['Particleboard', 'MDF', 'Laminate / veneer finish'] },
        club: { spec: 'Plywood or solid hardwood', text: 'Indian makers often use sheesham (Indian rosewood) or teak for the frame and legs. Strong enough for daily club use if well joined.', names: ['Plywood', 'Sheesham (Indian rosewood)', 'Teak'] },
        pro: { spec: 'Heavy hardwood with cross-members', text: 'A cross-member under every slate joint so the joints can\'t drop. Polished finish.', names: ['Solid teak', 'Solid sheesham', 'Mahogany', 'Oak'] },
        championship: { spec: 'Engineered heavy frame', text: 'Built so nothing moves under the full slate load, finished by hand.', names: ['Mahogany', 'Oak', 'Hand-finished solid hardwood'] },
      },
      ask: 'Check the floor can take over a tonne, especially upstairs. Ask what wood the frame, cross-members and legs are made of, not just the outer finish.',
    },
    {
      id: 'legs', name: 'Legs and levelling feet',
      why: 'Legs spread the weight to the floor. Levelling feet let the fitter make the bed level without packing.',
      levels: {
        entry: { spec: '4 legs, fixed feet', text: 'Levelled with packing under the feet, which moves over time.', names: ['4 legs', 'Fixed feet'] },
        club: { spec: '6–8 solid legs with screw adjusters', text: 'Easy to re-level when the floor settles.', names: ['6 or 8 legs', 'Screw adjusters'] },
        pro: { spec: '8 solid legs, threaded levelling feet', text: 'The traditional full-size layout, steady on a level floor.', names: ['8 turned or square legs', 'Threaded levelling feet'] },
        championship: { spec: '8 heavy legs, precision levelling', text: 'Levelled with an engineer\'s level and checked again before events.', names: ['8 heavy legs', 'Precision levellers'] },
      },
      ask: 'Ask whether levelling is adjustable at every leg, and whether the fitter will come back to re-level after the table settles.',
    },
    {
      id: 'cushions', name: 'Cushions (rubber and blocks)',
      why: 'A cushion is a rubber strip glued to a block that is bolted to the slate. Together they decide how the ball bounces and the angles it comes off at.',
      levels: {
        entry: { spec: 'Generic rubber on softwood blocks', text: 'Bounce is dead or uneven, and the rubber hardens in heat.', names: ['Unbranded rubber', 'Softwood or MDF blocks'] },
        club: { spec: 'Club rubber on hardwood blocks', text: 'A consistent bounce when bolted firmly to the slate. One UK retailer expects club rubber to last about 5 years in normal use.', names: ['Club-grade rubber', 'Hardwood cushion blocks'] },
        pro: { spec: 'Northern Rubber, hardwood or steel block', text: 'Its maker says Northern Rubber was developed with the WPBSA; it is the usual choice on pro tables, and the same retailer expects it to last about twice as long as club rubber.', names: ['Northern Championship rubber', 'L-profile, 7/8 in (full size)', 'Hardwood blocks'] },
        championship: { spec: 'Steel-block cushions, Northern Rubber, tournament templates', text: 'A steel plate under the block (first used by Burroughes & Watts) gives a firm, quiet, even bounce. Cushions are cut to the tournament profile.', names: ['Steel-block cushions', 'Riley V1 steel block', 'Northern Championship rubber'] },
      },
      ask: 'Steel block is not magic: a heavy hardwood cushion on a well-built table plays just as well, and cheap tables with steel blocks can be poor. Ask for the rubber brand and roll balls into each cushion at the same pace to compare.',
    },
    {
      id: 'cloth', name: 'Cloth',
      why: 'Cloth sets the speed of the table and how straight a slow ball runs. Snooker cloth is napped worsted wool; the nap runs from the baulk end towards the black spot. Heavier, finer cloths play truer and last longer.',
      levels: {
        entry: { spec: 'Felt, nylon blend or napless "speed" cloth', text: 'Felt is slow, wears quickly and shows chalk marks. Napless cloths such as Hainsworth Elite Pro are made mainly for pool, not snooker.', names: ['Felt', 'Wool–nylon blend', 'Hainsworth Elite Pro (pool)'] },
        club: { spec: 'Napped club cloth', text: 'Wool cloth with a proper nap that plays true for club use. Strachan 6811 Club is a cheaper alternative to the Tournament cloth and doesn\'t last as long.', names: ['Hainsworth Smart', 'Strachan 6811 Club (~28 oz)'] },
        pro: { spec: 'Tournament worsted cloth', text: 'The cloths most top club tables use. Brushed and ironed daily. Strachan 6811 Tournament has a finer weave than the Club grade.', names: ['Strachan 6811 Tournament (30 oz)', 'Hainsworth Match'] },
        championship: { spec: 'Championship worsted cloth, new for each event', text: 'Strachan is the IBSF\'s official cloth supplier. Only professionals would notice the difference between No.10 and 6811 Tournament. Fresh cloth is fitted, brushed and ironed before every session.', names: ['Strachan No.10 Championship', 'Strachan 6811 Tournament', 'Strachan Superfine', 'Hainsworth Precision'] },
      },
      ask: 'Ask for the exact cloth name and weight, not just "Strachan". Busy club tables usually need new cloth about once a year. Strachan used to call its top cloth "6811 Gold"; older listings may still use that name.',
    },
    {
      id: 'pockets', name: 'Pockets',
      why: 'Pocket width and the way the slate is cut at the pocket decide how hard it is to pot. Tournament pockets are cut to official templates that only licensed makers have.',
      levels: {
        entry: { spec: 'Wide pockets, basic nets', text: 'Easy to pot, so standards don\'t carry over to real tables.', names: ['Wide pockets', 'Plastic or cord nets'] },
        club: { spec: 'Club-cut pockets', text: 'Slightly more forgiving than tournament pockets. Right for most clubs and home players.', names: ['Club cut', 'Leather pockets with nets'] },
        pro: { spec: 'Club cut or tournament cut, leather and nets', text: 'Academies often choose tournament cut so players practise on match conditions.', names: ['Club cut', 'Tournament cut', 'Leather pocket irons and nets'] },
        championship: { spec: 'Cut to official tournament templates', text: 'Width, fall and shape exactly as at ranking events.', names: ['WPBSA / WST templates', 'Tournament cut'] },
      },
      ask: 'Ask whether the pockets are club cut or tournament cut. Riley sells the same Aristocrat table both ways.',
    },
    {
      id: 'fitting', name: 'Fitting and levelling',
      why: 'A good table fitted badly plays badly. Fitting is where the slates are joined, levelled and the cloth stretched.',
      levels: {
        entry: { spec: 'Assembled by delivery staff', text: 'Levelled by eye. Fine for casual play only.', names: ['Self or delivery assembly'] },
        club: { spec: 'Installed by the maker\'s team', text: 'Slates levelled with a spirit level, joints filled, cloth fitted.', names: ['Maker installation', 'Spirit level'] },
        pro: { spec: 'Trained fitter', text: 'Slates shimmed level with a precision level, joints filled with plaster or wax, cloth stretched by hand, cushions checked.', names: ['Professional fitter', 'Precision level', 'Hand-stretched cloth'] },
        championship: { spec: 'Tournament fitter', text: 'Re-levelled and re-clothed for each event and checked every day of play.', names: ['Tournament fitter', 'Engineer\'s level'] },
      },
      ask: 'Fitting a full-size table takes most of a day. Ask who fits it and whether a free re-level after the first few months is included, because new tables settle.',
    },
    {
      id: 'lighting', name: 'Lighting',
      why: 'Even light with no shadows lets players judge contact and distance. Ordinary room lights leave dark corners and glare.',
      levels: {
        entry: { spec: 'Room ceiling lights', text: 'Shadows from the cue and players fall on the table.', names: ['Ceiling lights'] },
        club: { spec: 'Canopy light over the table', text: 'Tube or LED canopy hung over the table.', names: ['Fluorescent tube canopy', 'LED tube canopy'] },
        pro: { spec: 'LED canopy sized to the table', text: 'Even light at about 5000–6000 K, hung about 1 m above the bed.', names: ['LED panel canopy', '5000–6000 K'] },
        championship: { spec: 'Broadcast-grade even lighting', text: 'No hot spots or dark corners anywhere on the cloth.', names: ['Full-table LED canopy', 'TV lighting'] },
      },
      ask: 'Buy the light sized for your table. See the Lights tab for Indian makers.',
    },
  ],
  kitTitle: 'Balls, cues, tips and chalk',
  kitIntro: 'What goes with the table, at the same four levels. Prices are Indian sellers\' listings in December 2026.',
  kit: [
    {
      id: 'balls', name: 'Balls',
      why: 'Snooker balls are 52.5 mm. What separates a cheap set from a professional one is how closely every ball matches in size and weight, and whether the material keeps its shine and roundness. Aramith (Belgium) makes the balls used on the professional tour.',
      levels: {
        entry: { spec: 'Unbranded resin set', text: 'Size and weight vary from ball to ball, and they chip and lose their shine. Check they are snooker size, not pool size.', names: ['Unbranded polyester / resin', '"Aramith-style" copies'] },
        club: { spec: 'Aramith Premier', text: 'Aramith\'s set for home and recreational play. Phenolic resin that keeps its shine.', names: ['Aramith Premier'] },
        pro: { spec: 'Aramith Tournament Champion', text: 'Weights within 3 grams across the set, the official tolerance. Super Crystalate is Aramith\'s other set to the same tolerance.', names: ['Aramith Tournament Champion', 'Super Crystalate'] },
        championship: { spec: 'Aramith Tournament Champion Super Pro 1G', text: 'Every ball within 1 gram of the others. Aramith has supplied professional snooker for over 40 years. Snooker Alley lists the 1G set at ₹30,900.', names: ['Aramith Tournament Champion Super Pro 1G'] },
      },
      ask: 'Fake Aramith sets are common in India. Buy from an authorised distributor, ask for the import invoice, and check the logo and the set\'s box and certificate.',
    },
    {
      id: 'cues', name: 'Cues',
      why: 'Most snooker cues are 57–58 inches with a 9.5–10 mm tip, and most players start at about 18–18.5 oz. Quality shows in the wood, the straightness of the grain and how the butt is joined to the shaft (the splice).',
      levels: {
        entry: { spec: 'Machine-made one-piece cue', text: 'Club cues and house cues. Fine to learn on, but weight, balance and straightness vary.', names: ['One-piece', 'Machine-spliced', 'Unbranded hardwood'] },
        club: { spec: '3/4 jointed, ash shaft', text: 'An ash shaft with visible grain, a brass joint three-quarters down so it fits a case. Wiraka cues start at about ₹2,000 in India.', names: ['3/4 jointed', 'One-piece', 'Ash shaft', 'Brass joint and ferrule', 'Wiraka', 'Master'] },
        pro: { spec: 'Hand-spliced, selected ash, ebony butt', text: 'Hand-spliced butt in ebony or rosewood, a straight-grained ash or maple shaft, and an extension joint in the butt. Ton Praram cues start at about ₹15,000 in India.', names: ['Hand-spliced', 'Selected ash', 'Maple', 'Ebony / rosewood butt', 'Mini-butt extension', 'Ton Praram', 'Peradon'] },
        championship: { spec: 'Hand-made to order', text: 'Made by a cue maker to your length, weight, tip size and balance, from hand-picked timber.', names: ['Custom hand-made', 'John Parris', 'Ton Praram custom'] },
      },
      ask: 'Ash or maple is a matter of feel. Ash is the traditional snooker wood; maple has less visible grain. Try both, check the cue rolls straight on the table, and ask for its exact weight and tip size.',
    },
    {
      id: 'tips', name: 'Cue tips',
      why: 'The tip is the only part that touches the ball. Most snooker players prefer a soft tip. A pressed tip is one piece of leather; a layered (laminated) tip is several thin layers glued together and is more consistent but costs more.',
      levels: {
        entry: { spec: 'Unbranded glue-on tip', text: 'Hardness varies and it mushrooms or falls off quickly.', names: ['Unbranded glue-on'] },
        club: { spec: 'Pressed leather tip', text: 'Elkmaster is the most common snooker tip, used even by professionals. A single Elkmaster tip is listed at about ₹75.', names: ['Elkmaster', "O'min", 'Brunswick', 'Sapphire'] },
        pro: { spec: 'Premium pressed tip', text: 'Denser leather that holds its shape longer. Blue Diamond is, with Elkmaster, the traditional soft snooker tip.', names: ['Blue Diamond'] },
        championship: { spec: 'Layered (laminated) tip', text: 'Very consistent contact. Kamui suits players who like a slightly harder feel. One Kamui Black snooker tip is listed at ₹1,399.', names: ['Kamui Black', 'Kamui Original', 'Talisman', 'Tiger Everest'] },
      },
      ask: 'Hardness labels like "medium" are not the same between brands. Ask for 9.5 or 10 mm, and have it fitted by someone who shapes it properly.',
    },
    {
      id: 'chalk', name: 'Chalk',
      why: 'Chalk stops the tip slipping off the ball (a miscue). Good chalk grips without leaving heavy marks on the cloth or balls.',
      levels: {
        entry: { spec: 'Unbranded chalk', text: 'Gritty or greasy, marks the cloth and the cue ball.', names: ['Unbranded cubes'] },
        club: { spec: 'Branded club chalk', text: 'Reliable grip for everyday play, sold by the box.', names: ['Triangle', 'Master'] },
        pro: { spec: 'Premium chalk', text: 'Fine-grain chalk that grips well with little residue. Taom V10 is listed at about ₹2,000.', names: ['Taom V10', 'Kamui'] },
        championship: { spec: 'Premium chalk matched to your tip', text: 'Players pick a chalk that suits their tip, often from the same maker.', names: ['Taom V10', 'Taom Pyro', 'Kamui'] },
      },
      ask: 'Blue or green chalk to match the cloth leaves fewer visible marks. Don\'t grind the tip into the chalk; brush the chalk on.',
    },
  ],
  askLabel: 'Ask the seller',

  picksTitle: 'Professional tables we recommend',
  picksIntro: 'These are tables used at professional and international events, or built to the same specification. None of them is made in India, so we also name the best-value option from Indian makers.',
  picks: [
    {
      title: 'For tournament venues and national academies',
      picks: [
        {
          name: 'Star XW101-12S Tournament', maker: 'Star (Xing Pai), China', tier: 'championship',
          why: 'World Snooker signed Star Xing Pai as its table supplier in 2014 and later renewed the deal. Xing Pai says this model passed the WPBSA\'s technical appraisal.',
          bestFor: 'Venues that host ranking or national events, and academies training players for them.',
          india: 'Sold through Indian dealers. One Noida dealer lists a Star XW101-12S Gold tournament table at ₹9,00,000 a set.',
          watch: 'Many tables in India carry a "Star" name. Ask for Xing Pai\'s certificate and serial number before you pay.',
          links: [
            { label: 'Xing Pai on the XW101-12S', url: 'https://en.xingpaibilliard.com/news/hydt/2020/06/01/4595.html' },
            { label: 'World Snooker and Star deal', url: 'https://www.isportconnect.com/star-to-supply-world-snooker-tables-in-new-deal' },
          ],
        },
        {
          name: 'Riley Aristocrat Tournament Champion', maker: 'Riley, England', tier: 'championship',
          why: 'Riley says the cushions are fitted to the tournament templates World Snooker sets for ranking events.',
          bestFor: 'Venues and academies that want an English-built championship table.',
          india: 'Imported to order. Ask Riley for a quote with shipping, duty and fitting in India.',
          links: [{ label: 'Riley Aristocrat Tournament Champion', url: 'https://riley-snooker-international.com/product-page/aristocrattournamentchampion' }],
        },
        {
          name: 'Rasson tournament snooker table', maker: 'Rasson, China', tier: 'championship',
          why: 'In 2022 the IBSF named Rasson official table sponsor of its World Championships for three years. Rasson also supplied the table for the Champion of Champions.',
          bestFor: 'Venues hosting amateur internationals and IBSF-style events.',
          india: 'Imported to order. Ask Rasson or an Asian distributor for a quote.',
          links: [
            { label: 'IBSF names Rasson table sponsor', url: 'https://wcbs.sport/rasson-billiards-mfg-to-be-the-official-table-sponsor/' },
            { label: 'Rasson at the Champion of Champions', url: 'https://championofchampionssnooker.co.uk/rasson-billiards-provide-table-manbetx-champion-champions/' },
          ],
        },
      ],
    },
    {
      title: 'For premium clubs and serious home players',
      picks: [
        {
          name: 'Riley Aristocrat', maker: 'Riley, England', tier: 'pro',
          why: 'Built to the same standard as the Tournament Champion, with club-cut slate and pockets that are more forgiving. You can choose V1 steel-block or traditional wood cushions.',
          bestFor: 'A flagship table for a premium club, or a home table for a player who wants the best.',
          india: 'Imported to order.',
          links: [{ label: 'Riley Aristocrat', url: 'https://www.riley-snooker-international.com/product-page/riley-aristocrat-snooker-table' }],
        },
      ],
    },
    {
      title: 'For clubs and players on a budget',
      picks: [
        {
          name: 'Indian-made 12 × 6 ft slate table', maker: 'Indian makers', tier: 'club',
          why: 'Delhi NCR and other Indian makers build full-size tables with 5-piece slate and hardwood frames for a fraction of an imported table. Fitted with Strachan cloth and Northern Rubber, it plays close to professional standard.',
          bestFor: 'Most snooker parlours, clubs, colleges and home players with the space.',
          india: 'Listed from about ₹1.1 lakh to ₹2 lakh with fitting. Compare makers in the Tables tab.',
          watch: 'Ask for 45 mm slate, a hardwood frame with cross-members, and the cloth and rubber brands in writing.',
          links: [],
        },
        {
          name: 'Riley Renaissance', maker: 'Riley, England', tier: 'club',
          why: 'Riley calls it the workhorse of its range. It is mostly used in clubs and comes in 8, 9, 10 and 12 ft sizes.',
          bestFor: 'Clubs that want an imported brand without championship prices.',
          india: 'Imported to order.',
          links: [{ label: 'Riley Renaissance', url: 'https://www.riley-snooker-international.com/product-page/9ft-riley-renaissance-snooker-table' }],
        },
      ],
    },
  ],
  labels: { bestFor: 'Best for', india: 'In India', watch: 'Watch out', tier: 'Level', forWho: 'For', price: 'Price in India', jump: 'Jump to a part', names: 'Names to look for' },

  checklistTitle: 'Questions to ask before you pay',
  checklist: [
    'What size is the playing area, and does it meet WPBSA dimensions?',
    'How thick is the slate, how many pieces, and from which quarry?',
    'What wood is the frame, and is there a cross-member under every slate joint?',
    'Which cushion rubber is fitted, and are the cushions wood or steel block?',
    'Which cloth is included, and is fitting included?',
    'Are the pockets club cut or tournament cut?',
    'Who installs the table, and is a free re-level included after it settles?',
    'What does the warranty cover, and for how long?',
    'Will I get a GST invoice, and for imported parts, proof they are genuine?',
  ],
  sourcesTitle: 'Sources',
  sources: [
    { label: 'WPBSA rules: table dimensions', url: 'https://wpbsa.com/wp-content/uploads/Rulebook-Website-Updated-May-2022.pdf' },
    { label: 'Snooker Heritage: table beds', url: 'https://snookerheritage.co.uk/articles/billiardsnooker-table-beds/' },
    { label: 'Snooker Heritage: cushions', url: 'https://snookerheritage.co.uk/normans-lectures/billiard-table-cushions/' },
    { label: 'Hainsworth: Northern Rubber', url: 'https://www.awhainsworth.co.uk/brand/northern-rubber/' },
    { label: 'IBSF chooses Strachan cloth', url: 'https://www.intergameonline.com/coin-op/news/ibsf-chooses-strachan-again' },
    { label: 'World Snooker renews agreement with Star', url: 'https://azbilliards.com/?p=58006' },
  ],
  makersCta: 'Compare Indian table makers',
};

const GUIDES: Record<string, TableGuide> = { en };

export function getTableGuide(lang: string): { guide: TableGuide; translated: boolean } {
  const g = GUIDES[lang];
  return g ? { guide: g, translated: true } : { guide: en, translated: lang === 'en' };
}
