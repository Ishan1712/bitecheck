/* Seed recipes — built from the Phase 0 questionnaire.
 *
 * A recipe is: ingredients at raw weight → cooked batch weight → per-100 g.
 * cookedWeightG is the number that cannot be derived, because water leaves
 * the pot during cooking. Part C (weighing batches) was skipped by decision,
 * so every cooked dish here uses a published yield factor and is flagged
 * `estimated`. Raw dishes are `measured` — nothing evaporates from a salad.  */

export type SeedItem = { ing: string; g: number; scales?: boolean; note?: string };
export type SeedRecipe = {
  id: string; name: string; nameMr?: string;
  meals: ("breakfast"|"lunch"|"dinner"|"snack")[];
  method: "pan_fry"|"air_fry"|"deep_fry"|"boil"|"pressure_cook"|"roast"|"steam"|"tawa"|"raw";
  items: SeedItem[];
  /** cooked ÷ raw. Applied to the raw total when cookedG is not given. */
  yieldFactor?: number;
  /** explicit cooked batch weight — used where water is ADDED (dal, rice, khichdi) */
  cookedG?: number;
  logAs?: "weight"|"unit";
  pieces?: number;          // batch yields this many pieces, for unit-logged recipes
  pieceLabel?: string;      // what one piece is called, when "1 <name>" reads badly
  confidence?: "measured"|"estimated"|"guess";
  notes?: string;
};

/* The shared sabji base — 500 g of main vegetable goes on top.
 * Oil at 15 g reflects the ×0.73 scaling from the oil-bottle cross-check.
 * Dana kut at 30 g is ~170 kcal — more than the oil in the same pot. */
const SABJI_BASE: SeedItem[] = [
  { ing:"groundnut-oil",  g:15, note:"Part B, scaled ×0.73 by the oil-bottle cross-check" },
  { ing:"peanut-roasted", g:30, note:"dana kut — confirmed twice" },
  { ing:"onion",          g:100 },
  { ing:"tomato",         g:80 },
  { ing:"mustard-cumin",  g:3 },
  { ing:"ginger-garlic",  g:5 },
  { ing:"masala-mix",     g:5 },
];

const sabji = (id: string, name: string, nameMr: string, veg: string, vegG = 500, extra: SeedItem[] = []): SeedRecipe => ({
  id, name, nameMr, meals:["lunch","dinner"], method:"pan_fry",
  items:[{ ing:veg, g:vegG }, ...SABJI_BASE, ...extra],
  yieldFactor:0.90,
});

const DALS = [
  ["toor-dal","Toor"], ["moong-split","Moong split"], ["moong-whole","Moong whole"],
  ["masoor-dal","Masoor"], ["chana-dal","Chana"], ["rajma","Rajma"], ["kala-chana","Kala chana"],
] as const;

export const RECIPES: SeedRecipe[] = [
  /* ── breakfast ─────────────────────────────────────────────── */
  { id:"pohe", name:"Pohe", nameMr:"पोहे", meals:["breakfast"], method:"pan_fry", yieldFactor:1.85,
    items:[{ing:"poha",g:160},{ing:"peanut-roasted",g:30},{ing:"groundnut-oil",g:15},
           {ing:"onion",g:100},{ing:"mustard-cumin",g:3},{ing:"masala-mix",g:4}],
    notes:"2 cups dry poha. Poha absorbs water when soaked, hence yield > 1." },

  { id:"thalipeeth-bhopla", name:"Bhopla thalipeeth", nameMr:"भोपळा थालीपीठ", meals:["breakfast"],
    method:"tawa", logAs:"unit", pieces:6, pieceLabel:"1 thalipeeth", yieldFactor:0.92,
    items:[{ing:"jowar-flour",g:240},{ing:"bhopla",g:180},{ing:"groundnut-oil",g:24}] },

  { id:"thalipeeth-methi", name:"Methi thalipeeth", nameMr:"मेथी थालीपीठ", meals:["breakfast"],
    method:"tawa", logAs:"unit", pieces:6, pieceLabel:"1 thalipeeth", yieldFactor:0.92,
    items:[{ing:"jowar-flour",g:240},{ing:"methi-leaves",g:100},{ing:"groundnut-oil",g:24}],
    notes:"One bunch of methi per batch" },

  { id:"thalipeeth-dal", name:"Dal thalipeeth", nameMr:"डाळ थालीपीठ", meals:["breakfast"],
    method:"tawa", logAs:"unit", pieces:6, pieceLabel:"1 thalipeeth", yieldFactor:0.92,
    items:[{ing:"jowar-flour",g:240},{ing:"cooked-dal-thick",g:200},{ing:"groundnut-oil",g:24}],
    notes:"Leftover thick varan kneaded in. Richest of the three thalipeeth." },

  { id:"dosa", name:"Dosa, plain", meals:["breakfast"], method:"tawa", logAs:"unit", pieces:8, pieceLabel:"1 dosa", yieldFactor:0.80,
    items:[{ing:"dosa-batter",g:480},{ing:"groundnut-oil",g:28}] },

  { id:"idli", name:"Idli", meals:["breakfast"], method:"steam", logAs:"unit", pieces:12, pieceLabel:"1 idli", yieldFactor:1.0,
    items:[{ing:"idli-batter",g:600}], notes:"Steamed, no oil — the leanest item on the list" },

  { id:"chutney-coconut", name:"Coconut chutney", meals:["breakfast"], method:"raw", cookedG:260,
    items:[{ing:"coconut-fresh",g:100},{ing:"peanut-roasted",g:20},{ing:"ginger-garlic",g:5},{ing:"masala-mix",g:3}],
    confidence:"estimated", notes:"Ground with water — 128 g of solids makes ~260 g of chutney" },

  { id:"sambar", name:"Sambar", meals:["breakfast"], method:"pressure_cook", cookedG:1200,
    items:[{ing:"toor-dal",g:150},{ing:"bhopla",g:100},{ing:"tomato",g:80},{ing:"onion",g:80},
           {ing:"groundnut-oil",g:10},{ing:"masala-mix",g:10}] },

  { id:"matki-salad", name:"Matki salad, raw sprouted", nameMr:"मोड आलेली मटकी कोशिंबीर",
    meals:["breakfast","lunch"], method:"raw", yieldFactor:1.0, confidence:"measured",
    items:[{ing:"matki-sprouted",g:200},{ing:"cucumber",g:100},{ing:"tomato",g:80},{ing:"onion",g:50}],
    notes:"RAW — no cooking, so no water loss and no yield factor. One of the most accurate dishes in the database, and ~9.5 g protein per 100 g with zero oil." },

  { id:"egg-bhurji", name:"Egg bhurji", meals:["breakfast","lunch","dinner"], method:"pan_fry",
    logAs:"unit", pieces:4, pieceLabel:"per egg", yieldFactor:0.85,
    items:[{ing:"egg",g:200},{ing:"onion",g:80},{ing:"tomato",g:60},{ing:"groundnut-oil",g:10},{ing:"masala-mix",g:4}],
    notes:"Per-egg basis: batch of 4 eggs. Log by egg count." },

  { id:"egg-omelette", name:"Egg omelette", meals:["breakfast"], method:"pan_fry",
    logAs:"unit", pieces:2, pieceLabel:"per egg", yieldFactor:0.88,
    items:[{ing:"egg",g:100},{ing:"onion",g:30},{ing:"groundnut-oil",g:8}] },

  { id:"coffee", name:"Coffee", nameMr:"कॉफी", meals:["breakfast","snack"], method:"boil",
    logAs:"unit", pieces:1, pieceLabel:"1 cup", yieldFactor:1.0, confidence:"measured",
    items:[{ing:"toned-milk",g:113,note:"110 ml — mostly milk, as answered"},
           {ing:"sugar",g:1,note:"1/5 tsp"}],
    notes:"~68 kcal a cup, and you have two a day. That is ~135 kcal — 30% of the 450 kcal deficit, from coffee alone. Had this been seeded as a water-based coffee (~22 kcal) the model would have run ~90 kcal/day light, which compounds to roughly 2 kg of unexplained shortfall over six months." },

  { id:"eggs-boiled", name:"Boiled eggs", meals:["breakfast","snack"], method:"boil",
    logAs:"unit", pieces:2, pieceLabel:"1 egg", yieldFactor:1.0, confidence:"measured",
    items:[{ing:"egg",g:100}] },

  /* ── breads & staples ──────────────────────────────────────── */
  { id:"chapati", name:"Chapati", nameMr:"चपाती", meals:["lunch","dinner"], method:"tawa",
    logAs:"unit", pieces:10, pieceLabel:"1 chapati", yieldFactor:1.32, confidence:"measured",
    items:[{ing:"atta",g:320}], notes:"Small-to-medium, no oil or ghee. 32 g atta → ~42 g cooked." },

  { id:"rice-cooked", name:"Basmati rice, cooked", meals:["lunch","dinner"], method:"boil", cookedG:840,
    items:[{ing:"basmati-raw",g:300}], notes:"Yield ×2.8 — rice roughly triples in weight" },

  { id:"khichdi-sadhi", name:"Sadhi khichdi", nameMr:"साधी खिचडी", meals:["dinner"], method:"pressure_cook", cookedG:900,
    items:[{ing:"basmati-raw",g:200},{ing:"moong-split",g:100},
           {ing:"groundnut-oil",g:8,note:"light tadka only"},
           {ing:"mustard-cumin",g:2},{ing:"masala-mix",g:4,note:"haldi + salt"}],
    notes:"Plain — rice, moong dal, a light tadka. No ghee, confirmed in Part D5." },

  { id:"khichdi-masala", name:"Masala khichdi", nameMr:"मसाला खिचडी", meals:["dinner"], method:"pressure_cook", cookedG:1150,
    items:[{ing:"basmati-raw",g:200},{ing:"moong-split",g:100},
           {ing:"groundnut-oil",g:15},{ing:"onion",g:80},{ing:"tomato",g:60},
           {ing:"potato",g:100},{ing:"mustard-cumin",g:3},
           {ing:"ginger-garlic",g:5},{ing:"masala-mix",g:8,note:"goda masala, haldi, tikhat"}],
    notes:"With vegetables and a full masala base. Nearly twice the oil of the plain version, plus potato — worth picking the right one at log time rather than treating khichdi as one dish." },

  /* ── pav bhaji — bhaji by weight, pav by count ──────────────── */
  { id:"pav-bhaji", name:"Pav bhaji, homemade (bhaji only)", nameMr:"पावभाजी", meals:["lunch","dinner","snack"],
    method:"pan_fry", yieldFactor:0.90,
    items:[{ing:"potato",g:400},{ing:"cauliflower",g:150},{ing:"green-peas",g:100},{ing:"capsicum",g:100},
           {ing:"onion",g:150},{ing:"tomato",g:300},
           {ing:"butter",g:40,note:"cooked into the bhaji"},{ing:"groundnut-oil",g:10},
           {ing:"ginger-garlic",g:10},{ing:"masala-mix",g:15,note:"pav bhaji masala, chilli, salt"}],
    notes:"Bhaji only: weigh your bowl. Add the pavs separately: \"Pav\" (plain, by count) or \"Pav, butter-toasted\". Extra butter on top goes in as Butter." },

  { id:"pav-butter", name:"Pav, butter-toasted", nameMr:"बटर पाव", meals:["lunch","dinner","snack"],
    method:"tawa", logAs:"unit", pieces:4, pieceLabel:"1 medium pav", yieldFactor:0.98,
    items:[{ing:"pav",g:140,note:"4 medium pavs, 35 g each"},{ing:"butter",g:12,note:"3 g a pav on the tawa"}],
    notes:"Medium ladi pav toasted on the tawa with butter. More butter? Add it as Butter." },

  /* ── vada pav & misal ──────────────────────────────────────── */
  { id:"batata-vada", name:"Batata vada, homemade", nameMr:"बटाटा वडा", meals:["breakfast","snack"],
    method:"deep_fry", logAs:"unit", pieces:8, pieceLabel:"1 vada", cookedG:600,
    items:[{ing:"potato",g:500,note:"boiled and mashed"},{ing:"besan",g:100,note:"batter"},
           {ing:"groundnut-oil",g:60,note:"oil absorbed in deep frying, ~7.5 g a vada (tadka included)"},
           {ing:"ginger-garlic",g:10},{ing:"mustard-cumin",g:3},{ing:"masala-mix",g:6,note:"green chilli, haldi, salt"}],
    notes:"8 vadas of ~75 g. Frying oil is the uncertain part: soggier vadas soak up more." },

  { id:"vada-pav", name:"Vada pav, homemade", nameMr:"वडा पाव", meals:["breakfast","snack"],
    method:"deep_fry", logAs:"unit", pieces:8, pieceLabel:"1 vada pav", cookedG:920,
    items:[{ing:"potato",g:500,note:"boiled and mashed"},{ing:"besan",g:100,note:"batter"},
           {ing:"groundnut-oil",g:60,note:"oil absorbed in deep frying"},
           {ing:"ginger-garlic",g:10},{ing:"mustard-cumin",g:3},{ing:"masala-mix",g:6},
           {ing:"pav",g:280,note:"8 medium pavs, 35 g each"},
           {ing:"lasun-chutney",g:40,note:"5 g a pav; green chutney adds almost nothing"}],
    notes:"One vada pav = 1 vada (~75 g) + 1 medium pav + dry garlic chutney. An extra vada: log Batata vada." },

  { id:"misal", name:"Misal, homemade (with farsan)", nameMr:"मिसळ", meals:["breakfast","lunch","snack"],
    method:"pressure_cook", cookedG:1200,
    items:[{ing:"matki-sprouted",g:300},{ing:"potato",g:100},{ing:"onion",g:120},{ing:"tomato",g:100},
           {ing:"coconut-fresh",g:30},{ing:"groundnut-oil",g:30,note:"usal 10 g + kat/tarri 20 g"},
           {ing:"ginger-garlic",g:10},{ing:"masala-mix",g:20,note:"kanda-lasun masala, salt"},
           {ing:"shev",g:100,note:"farsan on top, ~25 g a bowl"}],
    notes:"Usal + kat + farsan, 4 bowls. Weigh the bowl as served; add pavs separately (Pav or Pav, butter-toasted). Extra kat is mostly water and oil." },

  /* ── dals — seeded across variants, chosen at log time ──────── */
  ...DALS.map(([ing,label]): SeedRecipe => ({
    id:`dal-${ing}`, name:`${label} dal`, meals:["lunch","dinner"], method:"pressure_cook",
    cookedG:580,
    items:[{ing,g:200},{ing:"groundnut-oil",g:10,note:"tadka only"},
           {ing:"mustard-cumin",g:2},{ing:"masala-mix",g:5},{ing:"tomato",g:40}],
    notes:"Thick / varan-style, confirmed. 1 cup dry per batch.",
  })),

  /* ── sabjis — shared base ───────────────────────────────────── */
  sabji("sabji-bhendi","Bhendi sabji","भेंडीची भाजी","bhendi"),
  sabji("sabji-vange","Vange sabji","वांग्याची भाजी","vange"),
  sabji("sabji-potato","Potato sabji","बटाट्याची भाजी","potato"),
  { ...sabji("sabji-matki","Matki sabji","मटकीची भाजी","matki-sprouted",460,[]),
    notes:"460 g sprouted ≈ 200 g dry. Using the DRY row here would have read ~2× high — dry pulses roughly double when sprouted." },
  { ...sabji("sabji-shev","Shev bhaji","शेव भाजी","onion",200,[{ing:"shev",g:60,note:"deep-fried besan — 330 kcal, densest thing in any sabji"}]),
    notes:"Onion-tomato gravy with shev added. Your most calorie-dense sabji by a clear margin." },
  { ...sabji("sabji-paneer","Paneer sabji","पनीरची भाजी","paneer",250,[]) },

  { id:"paneer-roasted", name:"Roasted / air-fried paneer", meals:["lunch","dinner"], method:"air_fry", yieldFactor:0.88,
    items:[{ing:"paneer",g:250},{ing:"groundnut-oil",g:14,note:"air-fried batch — direct observation, NOT scaled"},{ing:"masala-mix",g:4}] },

  /* ── non-veg ────────────────────────────────────────────────── */
  { id:"chicken-sukka", name:"Chicken sukka", nameMr:"चिकन सुक्का", meals:["lunch","dinner"], method:"pan_fry", yieldFactor:0.75,
    items:[{ing:"chicken-curry-cut",g:700},{ing:"onion",g:120},{ing:"coconut-fresh",g:60},
           {ing:"groundnut-oil",g:10},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:15}],
    notes:"Dry preparation — cooks down hard, hence the 0.75 yield" },

  { id:"chicken-bhaji", name:"Chicken bhaji", meals:["lunch","dinner"], method:"pan_fry", yieldFactor:0.92,
    items:[{ing:"chicken-curry-cut",g:700},{ing:"onion",g:150},{ing:"tomato",g:120},
           {ing:"groundnut-oil",g:15},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:15}],
    notes:"Gravy preparation — holds its water" },

  { id:"mutton-sukka", name:"Mutton sukka", meals:["dinner"], method:"pressure_cook", yieldFactor:0.75,
    items:[{ing:"mutton",g:700},{ing:"onion",g:120},{ing:"coconut-fresh",g:60},
           {ing:"groundnut-oil",g:15},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:15}] },

  { id:"mutton-bhaji", name:"Mutton bhaji", meals:["dinner"], method:"pressure_cook", yieldFactor:0.92,
    items:[{ing:"mutton",g:700},{ing:"onion",g:150},{ing:"tomato",g:120},
           {ing:"groundnut-oil",g:15},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:15}] },

  { id:"fish-fry", name:"Fish fry", nameMr:"मासे फ्राय", meals:["lunch","dinner"], method:"pan_fry", yieldFactor:0.82,
    items:[{ing:"pomfret",g:400},{ing:"rava",g:40},{ing:"groundnut-oil",g:20},{ing:"masala-mix",g:8}],
    notes:"Pomfret or ravas — swap the fish at recipe level. Rava-coated, pan or air fried." },

  { id:"fried-chicken", name:"Fried chicken, air-fried", meals:["lunch"], method:"air_fry", yieldFactor:0.78,
    items:[{ing:"chicken-curry-cut",g:500},{ing:"besan",g:40},
           {ing:"groundnut-oil",g:14,note:"air-fried batch — direct observation, NOT scaled"},{ing:"masala-mix",g:8}] },

  /* ── salads ─────────────────────────────────────────────────── */
  { id:"soya-salad", name:"Soyabean salad", meals:["lunch"], method:"raw", cookedG:300, confidence:"guess",
    items:[{ing:"soya-chunks",g:50},{ing:"cucumber",g:80},{ing:"tomato",g:50},{ing:"onion",g:20}],
    notes:"50 g dry soya rehydrates to ~150 g, plus 150 g veg = 300 g bowl. Weight tells the app how much, not what the mix was — flagged guess at ±20%." },

  { id:"salad-cucumber-tomato", name:"Cucumber–tomato salad", meals:["lunch","dinner"], method:"raw",
    yieldFactor:1.0, confidence:"measured",
    items:[{ing:"cucumber",g:150},{ing:"tomato",g:100}], notes:"Plain, no oil" },
];
