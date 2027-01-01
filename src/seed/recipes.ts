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
  { id:"pohe", name:"Kanda pohe (poha)", nameMr:"पोहे", meals:["breakfast"], method:"pan_fry", yieldFactor:1.85,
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
  { id:"eggs-boiled-white", name:"Boiled egg whites", meals:["breakfast","snack"], method:"boil",
    logAs:"unit", pieces:1, pieceLabel:"1 egg white", yieldFactor:1.0, confidence:"measured",
    items:[{ing:"egg-white",g:33,note:"1 large egg white"}],
    notes:"Yolk taken out. ~17 kcal and 3.6 g protein a white. Switch to whole eggs on the amount sheet." },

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

  /* ── more breakfast & snacks ────────────────────────────────── */
  { id:"sabudana-khichdi", name:"Sabudana khichdi", nameMr:"साबुदाणा खिचडी", meals:["breakfast","snack"],
    method:"pan_fry", cookedG:400,
    items:[{ing:"sabudana",g:150,note:"dry weight, soaked overnight"},{ing:"peanut-roasted",g:50,note:"dana kut"},
           {ing:"potato",g:100},{ing:"ghee",g:15},{ing:"mustard-cumin",g:2,note:"jeera"},
           {ing:"masala-mix",g:4,note:"green chilli, salt"},{ing:"sugar",g:3}],
    notes:"150 g dry sabudana soaks to ~240 g. Peanuts and ghee are most of the fat; dense, so weigh it." },

  { id:"sabudana-vada", name:"Sabudana vada", nameMr:"साबुदाणा वडा", meals:["breakfast","snack"],
    method:"deep_fry", logAs:"unit", pieces:12, pieceLabel:"1 vada", cookedG:600,
    items:[{ing:"sabudana",g:150,note:"dry weight, soaked"},{ing:"potato",g:200},{ing:"peanut-roasted",g:60},
           {ing:"groundnut-oil",g:60,note:"oil absorbed in deep frying, ~5 g a vada"},{ing:"masala-mix",g:5}] },

  { id:"upma", name:"Upma", nameMr:"उपमा", meals:["breakfast"], method:"pan_fry", cookedG:600,
    items:[{ing:"rava",g:150},{ing:"groundnut-oil",g:15},{ing:"onion",g:80},{ing:"green-peas",g:30},
           {ing:"peanut-roasted",g:10},{ing:"mustard-cumin",g:3},{ing:"masala-mix",g:4}],
    notes:"Rava takes up about 2.5× its weight in water." },

  { id:"sheera", name:"Sheera, rava", nameMr:"शिरा", meals:["breakfast","snack"], method:"pan_fry", cookedG:480,
    items:[{ing:"rava",g:100},{ing:"ghee",g:40},{ing:"sugar",g:80},{ing:"toned-milk",g:200}],
    notes:"Ghee and sugar are ~60% of the calories." },

  { id:"kanda-bhaji", name:"Kanda bhaji, onion pakoda", nameMr:"कांदा भजी", meals:["snack"],
    method:"deep_fry", logAs:"unit", pieces:20, pieceLabel:"1 bhaji", yieldFactor:0.8,
    items:[{ing:"onion",g:300},{ing:"besan",g:120},{ing:"groundnut-oil",g:80,note:"oil absorbed in deep frying"},
           {ing:"masala-mix",g:5}] },

  { id:"dhokla", name:"Dhokla, khaman", nameMr:"ढोकळा", meals:["breakfast","snack"], method:"steam", cookedG:450,
    items:[{ing:"besan",g:150},{ing:"curd",g:100},{ing:"groundnut-oil",g:20,note:"10 g in batter, 10 g tadka"},
           {ing:"sugar",g:10},{ing:"mustard-cumin",g:3},{ing:"masala-mix",g:3}] },

  { id:"chilla-moong", name:"Moong dal chilla", nameMr:"मूग डाळ धिरडे", meals:["breakfast"],
    method:"tawa", logAs:"unit", pieces:8, pieceLabel:"1 chilla", cookedG:480,
    items:[{ing:"moong-split",g:200,note:"soaked and ground"},{ing:"onion",g:60},{ing:"groundnut-oil",g:24},{ing:"masala-mix",g:5}],
    notes:"~12 g protein per chilla." },

  { id:"chilla-besan", name:"Besan chilla", nameMr:"बेसन धिरडे", meals:["breakfast"],
    method:"tawa", logAs:"unit", pieces:6, pieceLabel:"1 chilla", cookedG:420,
    items:[{ing:"besan",g:150},{ing:"onion",g:60},{ing:"tomato",g:40},{ing:"groundnut-oil",g:20},{ing:"masala-mix",g:4}] },
  { id:"chilla-besan-soya-paneer", name:"Besan soya paneer chilla", nameMr:"बेसन सोया पनीर धिरडे", meals:["breakfast","lunch","dinner"],
    method:"tawa", logAs:"unit", pieces:6, pieceLabel:"1 chilla", cookedG:720,
    items:[{ing:"besan",g:150},{ing:"soya-chunks",g:60,note:"dry weight, soaked, squeezed and crushed"},
           {ing:"paneer",g:120,note:"grated"},{ing:"onion",g:60},{ing:"tomato",g:40},
           {ing:"groundnut-oil",g:24,note:"4 g a chilla on the tawa"},{ing:"masala-mix",g:5}],
    notes:"20 g paneer and 10 g dry soya a chilla, ~15 g protein each. Different amounts? Log it by its parts: chillas + paneer + soya." },

  { id:"uttapam", name:"Uttapam", meals:["breakfast"], method:"tawa", logAs:"unit", pieces:6, pieceLabel:"1 uttapam", yieldFactor:0.85,
    items:[{ing:"dosa-batter",g:600},{ing:"onion",g:80},{ing:"tomato",g:60},{ing:"groundnut-oil",g:30}] },

  { id:"medu-vada", name:"Medu vada", meals:["breakfast","snack"], method:"deep_fry", logAs:"unit", pieces:12, pieceLabel:"1 vada", cookedG:480,
    items:[{ing:"urad-dal",g:200,note:"soaked and ground"},{ing:"groundnut-oil",g:60,note:"oil absorbed in deep frying"},{ing:"masala-mix",g:4}] },

  { id:"sandwich-veg", name:"Veg sandwich", meals:["breakfast","snack"], method:"raw", logAs:"unit", pieces:1, pieceLabel:"1 sandwich", yieldFactor:1.0,
    items:[{ing:"white-bread",g:50,note:"2 slices"},{ing:"butter",g:5},{ing:"cucumber",g:30},{ing:"tomato",g:30},
           {ing:"potato",g:30,note:"boiled"},{ing:"masala-mix",g:1,note:"chutney, chaat masala"}],
    confidence:"estimated" },

  /* ── breads ─────────────────────────────────────────────────── */
  { id:"bhakri-jowar", name:"Jowar bhakri", nameMr:"ज्वारीची भाकरी", meals:["lunch","dinner"], method:"tawa",
    logAs:"unit", pieces:6, pieceLabel:"1 bhakri", yieldFactor:1.3, items:[{ing:"jowar-flour",g:300}],
    notes:"50 g flour a bhakri, no oil." },
  { id:"bhakri-bajri", name:"Bajri bhakri", nameMr:"बाजरीची भाकरी", meals:["lunch","dinner"], method:"tawa",
    logAs:"unit", pieces:6, pieceLabel:"1 bhakri", yieldFactor:1.3, items:[{ing:"bajri-flour",g:300}],
    notes:"50 g flour a bhakri, no oil." },
  { id:"bhakri-nachni", name:"Nachni bhakri", nameMr:"नाचणीची भाकरी", meals:["lunch","dinner"], method:"tawa",
    logAs:"unit", pieces:6, pieceLabel:"1 bhakri", yieldFactor:1.3, items:[{ing:"ragi-flour",g:300}],
    notes:"50 g flour a bhakri, no oil. Highest calcium of any bread here." },

  { id:"paratha-plain", name:"Paratha, plain", nameMr:"पराठा", meals:["breakfast","lunch","dinner"], method:"tawa",
    logAs:"unit", pieces:8, pieceLabel:"1 paratha", cookedG:460,
    items:[{ing:"atta",g:320},{ing:"groundnut-oil",g:40,note:"5 g a paratha, layered and on the tawa"}] },
  { id:"paratha-aloo", name:"Aloo paratha", nameMr:"आलू पराठा", meals:["breakfast","lunch","dinner"], method:"tawa",
    logAs:"unit", pieces:6, pieceLabel:"1 medium paratha", cookedG:700,
    items:[{ing:"atta",g:300},{ing:"potato",g:300,note:"boiled"},{ing:"ghee",g:36,note:"6 g a paratha"},{ing:"masala-mix",g:6}],
    notes:"Medium ≈ 18 cm across, 117 g. Small (≈ 15 cm) and large (≈ 22 cm) scale with the area: 80 g and 175 g." },
  { id:"paratha-methi", name:"Methi paratha", nameMr:"मेथी पराठा", meals:["breakfast","lunch","dinner"], method:"tawa",
    logAs:"unit", pieces:8, pieceLabel:"1 paratha", cookedG:520,
    items:[{ing:"atta",g:300},{ing:"methi-leaves",g:100},{ing:"groundnut-oil",g:36},{ing:"masala-mix",g:4}] },
  { id:"puri", name:"Puri", nameMr:"पुरी", meals:["breakfast","lunch","dinner"], method:"deep_fry",
    logAs:"unit", pieces:12, pieceLabel:"1 puri", cookedG:300,
    items:[{ing:"atta",g:200},{ing:"groundnut-oil",g:40,note:"oil absorbed in deep frying"}] },

  /* ── rice ───────────────────────────────────────────────────── */
  { id:"jeera-rice", name:"Jeera rice", nameMr:"जिरा राईस", meals:["lunch","dinner"], method:"boil", cookedG:580,
    items:[{ing:"basmati-raw",g:200},{ing:"ghee",g:15},{ing:"mustard-cumin",g:3,note:"jeera"}] },
  { id:"masale-bhaat", name:"Masale bhaat", nameMr:"मसाले भात", meals:["lunch","dinner"], method:"pressure_cook", cookedG:720,
    items:[{ing:"basmati-raw",g:200},{ing:"groundnut-oil",g:20},{ing:"vange",g:100},{ing:"green-peas",g:50},
           {ing:"onion",g:60},{ing:"coconut-fresh",g:20},{ing:"mustard-cumin",g:3},{ing:"masala-mix",g:10,note:"goda masala"}] },
  { id:"veg-pulao", name:"Veg pulao", nameMr:"पुलाव", meals:["lunch","dinner"], method:"pressure_cook", cookedG:680,
    items:[{ing:"basmati-raw",g:200},{ing:"ghee",g:15},{ing:"green-peas",g:60},{ing:"potato",g:60},
           {ing:"onion",g:60},{ing:"masala-mix",g:5,note:"whole spices, salt"}] },
  { id:"curd-rice", name:"Curd rice", nameMr:"दही भात", meals:["lunch","dinner"], method:"boil", cookedG:540,
    items:[{ing:"basmati-raw",g:100},{ing:"curd",g:200},{ing:"toned-milk",g:50},{ing:"groundnut-oil",g:5,note:"tadka"},
           {ing:"mustard-cumin",g:2}] },
  { id:"chicken-biryani", name:"Chicken biryani, homemade", nameMr:"चिकन बिर्याणी", meals:["lunch","dinner"],
    method:"pressure_cook", cookedG:1500,
    items:[{ing:"basmati-raw",g:300},{ing:"chicken-curry-cut",g:500},{ing:"curd",g:100},
           {ing:"onion",g:200,note:"fried brown"},{ing:"groundnut-oil",g:40},{ing:"ghee",g:20},
           {ing:"ginger-garlic",g:15},{ing:"masala-mix",g:15,note:"biryani masala, salt"}],
    notes:"Chicken is weighed boneless. Rice and chicken aren't spread evenly, so a plate is ±15% — log it by its parts (rice + chicken) to fix that." },
  /* The same pot split in two, so a plate can be logged as "this much rice +
     this much chicken". Together they are exactly the batch above. */
  { id:"biryani-rice", name:"Biryani rice only, homemade (no chicken)", nameMr:"बिर्याणी भात", meals:["lunch","dinner"],
    method:"pressure_cook", cookedG:900,
    items:[{ing:"basmati-raw",g:300},{ing:"ghee",g:20},{ing:"onion",g:100,note:"fried brown, half of the batch's"},
           {ing:"groundnut-oil",g:15,note:"frying the onions"},{ing:"masala-mix",g:7,note:"whole spices, salt"}],
    notes:"The rice layer of Chicken biryani, homemade. Weigh it cooked." },
  { id:"biryani-chicken", name:"Biryani chicken with masala, homemade", meals:["lunch","dinner"],
    method:"pressure_cook", cookedG:600,
    items:[{ing:"chicken-curry-cut",g:500,note:"boneless"},{ing:"curd",g:100,note:"marinade"},{ing:"onion",g:100,note:"fried brown"},
           {ing:"groundnut-oil",g:25},{ing:"ginger-garlic",g:15},{ing:"masala-mix",g:8,note:"biryani masala"}],
    notes:"The chicken layer of Chicken biryani, homemade, weighed cooked with the masala clinging to it. 500 g boneless raw → ~600 g. A boneless piece ≈ 40 g." },

  /* ── dals, curries & gravies ────────────────────────────────── */
  { id:"amti", name:"Amti, Maharashtrian toor dal", nameMr:"आमटी", meals:["lunch","dinner"], method:"pressure_cook", cookedG:900,
    items:[{ing:"toor-dal",g:150},{ing:"groundnut-oil",g:15},{ing:"jaggery",g:15},{ing:"tomato",g:40},
           {ing:"mustard-cumin",g:2},{ing:"masala-mix",g:8,note:"goda masala, kokum, salt"}],
    notes:"Thinner than varan, with jaggery and goda masala." },
  { id:"kadhi", name:"Kadhi", nameMr:"कढी", meals:["lunch","dinner"], method:"boil", cookedG:450,
    items:[{ing:"curd",g:200},{ing:"besan",g:25},{ing:"groundnut-oil",g:8},{ing:"sugar",g:5},
           {ing:"mustard-cumin",g:2},{ing:"masala-mix",g:3}] },
  { id:"pithla", name:"Pithla", nameMr:"पिठलं", meals:["lunch","dinner"], method:"pan_fry", cookedG:450,
    items:[{ing:"besan",g:80},{ing:"onion",g:100},{ing:"groundnut-oil",g:15},{ing:"ginger-garlic",g:5},
           {ing:"mustard-cumin",g:3},{ing:"masala-mix",g:5}],
    notes:"Pourable pithla, made with water. Goes with bhakri." },
  { id:"zunka", name:"Zunka", nameMr:"झुणका", meals:["lunch","dinner"], method:"pan_fry", cookedG:330,
    items:[{ing:"besan",g:100},{ing:"onion",g:200},{ing:"groundnut-oil",g:20},{ing:"ginger-garlic",g:5},
           {ing:"mustard-cumin",g:3},{ing:"masala-mix",g:6}],
    notes:"Dry, crumbly pithla — much denser than the pourable one." },
  { id:"chole", name:"Chole, homemade", nameMr:"छोले", meals:["lunch","dinner"], method:"pressure_cook", cookedG:950,
    items:[{ing:"kabuli-chana",g:200,note:"dry weight"},{ing:"onion",g:150},{ing:"tomato",g:200},{ing:"groundnut-oil",g:20},
           {ing:"ginger-garlic",g:10},{ing:"masala-mix",g:12,note:"chole masala, salt"}],
    notes:"Punjabi-style, onion-tomato gravy. 1 katori (150 ml) ≈ 160 g. The restaurant plate is Chole bhature." },
  { id:"chole-dry", name:"Chole, dry (sukhe chole), homemade", nameMr:"सुके छोले", meals:["breakfast","lunch","dinner","snack"],
    method:"pan_fry", cookedG:620,
    items:[{ing:"kabuli-chana",g:200,note:"dry weight, soaked and boiled (≈ 460 g boiled)"},{ing:"onion",g:100},{ing:"tomato",g:80},
           {ing:"groundnut-oil",g:15,note:"1 tbsp"},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:12,note:"chole masala, amchur, salt"}],
    notes:"Boiled chana tossed in a little onion-tomato masala, almost no gravy — about 158 kcal and 7 g protein per 100 g. Boiled chickpeas alone are 164 kcal/100 g (USDA FDC 173757); the masala adds oil but the onion and tomato dilute it. Wetter chole with gravy is Chole, homemade (112 kcal/100 g)." },
  { id:"rajma-masala", name:"Rajma masala", nameMr:"राजमा", meals:["lunch","dinner"], method:"pressure_cook", cookedG:950,
    items:[{ing:"rajma",g:200,note:"dry weight"},{ing:"onion",g:120},{ing:"tomato",g:200},{ing:"groundnut-oil",g:20},
           {ing:"ginger-garlic",g:10},{ing:"masala-mix",g:12}],
    notes:"Onion-tomato gravy. The plain, varan-style one is Rajma dal." },

  /* ── more sabjis ────────────────────────────────────────────── */
  sabji("sabji-cabbage","Cabbage sabji","कोबीची भाजी","cabbage"),
  sabji("sabji-flower","Cauliflower sabji","फ्लॉवरची भाजी","cauliflower"),
  sabji("sabji-dudhi","Dudhi sabji","दुधी भोपळ्याची भाजी","dudhi"),
  { ...sabji("sabji-methi","Methi sabji","मेथीची भाजी","methi-leaves",400), yieldFactor:0.75,
    notes:"Leafy — wilts to well under its raw weight, hence 0.75." },
  { ...sabji("sabji-palak","Palak sabji","पालकाची भाजी","spinach",400), yieldFactor:0.75,
    notes:"Leafy — wilts to well under its raw weight, hence 0.75." },
  { id:"aloo-matar", name:"Aloo matar", nameMr:"बटाटा मटार", meals:["lunch","dinner"], method:"pan_fry", cookedG:800,
    items:[{ing:"potato",g:300},{ing:"green-peas",g:150},{ing:"onion",g:100},{ing:"tomato",g:150},
           {ing:"groundnut-oil",g:15},{ing:"ginger-garlic",g:5},{ing:"masala-mix",g:8}] },
  { id:"bharli-vangi", name:"Bharli vangi", nameMr:"भरली वांगी", meals:["lunch","dinner"], method:"pan_fry", yieldFactor:0.85,
    items:[{ing:"vange",g:400},{ing:"peanut-roasted",g:40},{ing:"coconut-fresh",g:40},{ing:"onion",g:80},
           {ing:"groundnut-oil",g:25},{ing:"jaggery",g:5},{ing:"ginger-garlic",g:5},{ing:"masala-mix",g:10,note:"goda masala, salt"}],
    notes:"Stuffing of peanut, coconut and masala — richer than plain vange sabji." },

  /* ── paneer & egg ───────────────────────────────────────────── */
  { id:"paneer-bhurji", name:"Paneer bhurji", nameMr:"पनीर भुर्जी", meals:["breakfast","lunch","dinner"], method:"pan_fry", yieldFactor:0.88,
    items:[{ing:"paneer",g:200},{ing:"onion",g:80},{ing:"tomato",g:80},{ing:"capsicum",g:50},
           {ing:"groundnut-oil",g:10},{ing:"masala-mix",g:5}] },
  { id:"palak-paneer", name:"Palak paneer", nameMr:"पालक पनीर", meals:["lunch","dinner"], method:"pan_fry", yieldFactor:0.8,
    items:[{ing:"spinach",g:400},{ing:"paneer",g:200},{ing:"onion",g:80},{ing:"tomato",g:60},
           {ing:"groundnut-oil",g:15},{ing:"butter",g:10},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:6}] },
  { id:"matar-paneer", name:"Matar paneer", nameMr:"मटार पनीर", meals:["lunch","dinner"], method:"pan_fry", cookedG:800,
    items:[{ing:"paneer",g:200},{ing:"green-peas",g:150},{ing:"onion",g:100},{ing:"tomato",g:150},
           {ing:"groundnut-oil",g:20},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:8}] },
  { id:"egg-curry", name:"Egg curry", nameMr:"अंडा करी", meals:["lunch","dinner"], method:"pan_fry",
    logAs:"unit", pieces:6, pieceLabel:"1 egg with gravy", cookedG:750,
    items:[{ing:"egg",g:300,note:"6 eggs, boiled"},{ing:"onion",g:150},{ing:"tomato",g:120},{ing:"coconut-fresh",g:20},
           {ing:"groundnut-oil",g:20},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:10}] },

  /* ── chicken & seafood ──────────────────────────────────────── */
  { id:"butter-chicken", name:"Butter chicken, homemade", nameMr:"बटर चिकन", meals:["lunch","dinner"], method:"pan_fry", yieldFactor:0.85,
    items:[{ing:"chicken-curry-cut",g:500},{ing:"curd",g:100,note:"marinade"},{ing:"butter",g:40},{ing:"tomato",g:300},
           {ing:"onion",g:80},{ing:"ginger-garlic",g:15},{ing:"masala-mix",g:10}],
    notes:"No cream. A spoon of cream on top is about 30 kcal more a bowl." },
  { id:"fish-curry", name:"Fish curry, Malvani (Pomfret)", nameMr:"माशाची आमटी", meals:["lunch","dinner"], method:"boil", cookedG:900,
    items:[{ing:"pomfret",g:400},{ing:"coconut-fresh",g:80},{ing:"onion",g:80},{ing:"groundnut-oil",g:15},
           {ing:"ginger-garlic",g:10},{ing:"masala-mix",g:15,note:"Malvani masala, kokum, salt"}] },
  { id:"prawns-masala", name:"Prawns masala", nameMr:"कोळंबी मसाला", meals:["lunch","dinner"], method:"pan_fry", yieldFactor:0.85,
    items:[{ing:"prawns",g:300},{ing:"onion",g:120},{ing:"tomato",g:100},{ing:"coconut-fresh",g:30},
           {ing:"groundnut-oil",g:20},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:10}] },

  /* ── sweets ─────────────────────────────────────────────────── */
  { id:"puran-poli", name:"Puran poli", nameMr:"पुरणपोळी", meals:["lunch","dinner","snack"], method:"tawa",
    logAs:"unit", pieces:10, pieceLabel:"1 puran poli", cookedG:700,
    items:[{ing:"chana-dal",g:200},{ing:"jaggery",g:200},{ing:"atta",g:150},{ing:"ghee",g:30,note:"on the tawa; tup on top is extra — log it as Ghee"}] },
  { id:"modak", name:"Ukadiche modak", nameMr:"उकडीचे मोदक", meals:["snack"], method:"steam",
    logAs:"unit", pieces:15, pieceLabel:"1 modak", cookedG:530,
    items:[{ing:"rice-flour",g:150},{ing:"coconut-fresh",g:150},{ing:"jaggery",g:100},{ing:"ghee",g:10}] },
  { id:"besan-ladoo", name:"Besan ladoo", nameMr:"बेसन लाडू", meals:["snack"], method:"roast",
    logAs:"unit", pieces:16, pieceLabel:"1 ladoo", cookedG:450,
    items:[{ing:"besan",g:200},{ing:"ghee",g:120},{ing:"sugar",g:150}] },
  { id:"kheer", name:"Rice kheer", nameMr:"खीर", meals:["snack","dinner"], method:"boil", cookedG:700,
    items:[{ing:"toned-milk",g:1000,note:"1 litre, reduced"},{ing:"basmati-raw",g:50},{ing:"sugar",g:70}] },
  { id:"shrikhand", name:"Shrikhand", nameMr:"श्रीखंड", meals:["lunch","dinner","snack"], method:"raw", cookedG:600,
    items:[{ing:"curd",g:1000,note:"hung to ~400 g chakka; the whey drained is mostly water and lactose"},{ing:"sugar",g:200}],
    confidence:"estimated" },

  /* ── drinks ─────────────────────────────────────────────────── */
  { id:"chai", name:"Chai, with milk and sugar", nameMr:"चहा", meals:["breakfast","snack"], method:"boil",
    logAs:"unit", pieces:1, pieceLabel:"1 cup", cookedG:130,
    items:[{ing:"toned-milk",g:75},{ing:"sugar",g:6,note:"1½ tsp"}],
    notes:"75 ml milk + 75 ml water, boiled down. Tea leaves add nothing worth counting." },
  { id:"chaas", name:"Chaas, buttermilk", nameMr:"ताक", meals:["lunch","dinner","snack"], method:"raw",
    logAs:"unit", pieces:1, pieceLabel:"1 glass", cookedG:250, confidence:"estimated",
    items:[{ing:"curd",g:100},{ing:"masala-mix",g:1,note:"jeera, salt"}] },
  { id:"lassi", name:"Lassi, sweet", nameMr:"लस्सी", meals:["lunch","snack"], method:"raw",
    logAs:"unit", pieces:1, pieceLabel:"1 glass", cookedG:270, confidence:"estimated",
    items:[{ing:"curd",g:200},{ing:"sugar",g:20}] },

  /* ── oats with milk ───────────────────────────────────────── */
  { id:"oats-hp-milk", name:"Pintola High Protein Oats with milk", meals:["breakfast","snack"], method:"boil",
    logAs:"unit", pieces:1, pieceLabel:"1 bowl (50 g oats + 200 ml milk)", cookedG:240,
    items:[{ing:"oats-pintola-hp-choc",g:50,note:"1 serving"},{ing:"toned-milk",g:206,note:"200 ml"}],
    notes:"Already sweet — no sugar added. ~19 g protein a bowl (13 from the oats, 6 from the milk). Different amount? Log the oats and the milk (Toned milk) separately instead." },
  { id:"oats-milk", name:"Rolled oats with milk", meals:["breakfast","snack"], method:"boil",
    logAs:"unit", pieces:1, pieceLabel:"1 bowl (40 g oats + 200 ml milk)", cookedG:230,
    items:[{ing:"oats-pintola",g:40,note:"1 serving"},{ing:"toned-milk",g:206,note:"200 ml"}],
    notes:"Plain Pintola rolled oats, no sugar. Sugar or honey on top: log it separately." },
  { id:"oats-yogabar-kesar-pista-kulfi-milk", name:"Yogabar High Protein Oats, Kesar Pista Kulfi, with milk", meals:["breakfast","snack"], method:"boil",
    logAs:"unit", pieces:1, pieceLabel:"1 bowl (50 g oats + 200 ml milk)", cookedG:240,
    items:[{ing:"yogabar-protein-oats-kesar-pista-kulfi",g:50,note:"1 serving (pack label)"},{ing:"toned-milk",g:206,note:"200 ml"}],
    notes:"Cooked in 200 ml toned milk, nothing added (the oats are already flavoured). ~19 g protein a bowl: 13 from the oats, 6 from the milk. Different amount? Log the oats and the milk separately." },
  { id:"oats-yogabar-fruit-nut-milk", name:"Yogabar High Protein Oats, Fruit & Nut, with milk", meals:["breakfast","snack"], method:"boil",
    logAs:"unit", pieces:1, pieceLabel:"1 bowl (50 g oats + 200 ml milk)", cookedG:240,
    items:[{ing:"yogabar-protein-oats-fruit-nut",g:50,note:"1 serving (pack label)"},{ing:"toned-milk",g:206,note:"200 ml"}],
    notes:"Cooked in 200 ml toned milk, nothing added (the oats are already flavoured). ~19 g protein a bowl: 13 from the oats, 6 from the milk. Different amount? Log the oats and the milk separately." },
  { id:"oats-yogabar-filter-kaapi-milk", name:"Yogabar High Protein Oats, Filter Kaapi, with milk", meals:["breakfast","snack"], method:"boil",
    logAs:"unit", pieces:1, pieceLabel:"1 bowl (50 g oats + 200 ml milk)", cookedG:240,
    items:[{ing:"yogabar-protein-oats-filter-kaapi",g:50,note:"1 serving (pack label)"},{ing:"toned-milk",g:206,note:"200 ml"}],
    notes:"Cooked in 200 ml toned milk, nothing added (the oats are already flavoured). ~19 g protein a bowl: 13 from the oats, 6 from the milk. Different amount? Log the oats and the milk separately." },
  { id:"oats-yogabar-dark-chocolate-milk", name:"Yogabar High Protein Oats, Dark Chocolate, with milk", meals:["breakfast","snack"], method:"boil",
    logAs:"unit", pieces:1, pieceLabel:"1 bowl (50 g oats + 200 ml milk)", cookedG:240,
    items:[{ing:"yogabar-protein-oats-dark-chocolate",g:50,note:"1 serving (pack label)"},{ing:"toned-milk",g:206,note:"200 ml"}],
    notes:"Cooked in 200 ml toned milk, nothing added (the oats are already flavoured). ~19 g protein a bowl: 13 from the oats, 6 from the milk. Different amount? Log the oats and the milk separately." },

  /* ── fried rice — with or without chicken ─────────────────── */
  { id:"chicken-fried-rice", name:"Chicken fried rice, homemade", meals:["lunch","dinner"], method:"pan_fry", cookedG:1050,
    items:[{ing:"basmati-raw",g:200,note:"cooked and cooled first"},{ing:"chicken-curry-cut",g:250,note:"boneless"},
           {ing:"egg",g:100,note:"2 eggs"},{ing:"onion",g:80},{ing:"capsicum",g:80},{ing:"cabbage",g:80},
           {ing:"groundnut-oil",g:25},{ing:"soy-sauce",g:20},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:2,note:"pepper, salt"}],
    notes:"Weigh your plate. More chicken on top? Add it as Stir-fried chicken." },
  { id:"egg-fried-rice", name:"Egg fried rice, homemade (no chicken)", meals:["lunch","dinner"], method:"pan_fry", cookedG:860,
    items:[{ing:"basmati-raw",g:200,note:"cooked and cooled first"},{ing:"egg",g:100,note:"2 eggs"},
           {ing:"onion",g:80},{ing:"capsicum",g:80},{ing:"cabbage",g:80},
           {ing:"groundnut-oil",g:25},{ing:"soy-sauce",g:20},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:2}],
    notes:"The base without chicken. Add chicken separately as Stir-fried chicken, weighed cooked." },
  { id:"chicken-stir-fry", name:"Stir-fried chicken (to add to rice)", meals:["lunch","dinner"], method:"pan_fry", yieldFactor:0.78,
    items:[{ing:"chicken-curry-cut",g:500,note:"boneless"},{ing:"groundnut-oil",g:10},{ing:"soy-sauce",g:15},{ing:"ginger-garlic",g:10}],
    notes:"Weigh it cooked. Cooked chicken is denser than raw: 100 g cooked ≈ 128 g raw." },

  /* ── air fryer ─────────────────────────────────────────────── */
  { id:"fries-air-fryer", name:"French fries, air-fried, homemade", meals:["lunch","dinner","snack"], method:"air_fry",
    yieldFactor:0.55,
    items:[{ing:"potato",g:500,note:"peeled, cut into fries"},{ing:"groundnut-oil",g:9,note:"2 tsp tossed through the batch"},{ing:"masala-mix",g:2,note:"salt, peri-peri or chaat masala"}],
    notes:"Air-frying dries the fries to ~55% of their raw weight, so cooked fries are denser than raw potato: ≈ 167 kcal per 100 g cooked with 2 tsp oil on 500 g. Generic air-fryer entries (FatSecret 128 kcal/100 g) assume less drying; frozen pre-fried fries in the air fryer are ~240 (McCain). Best: log it by its parts — raw potato + oil — which is exact however crisp they get." },

  /* ── chaat, burgers, pasta, pizza ──────────────────────────── */
  { id:"pani-puri", name:"Pani puri", nameMr:"पाणीपुरी", meals:["snack"], method:"deep_fry",
    logAs:"unit", pieces:30, pieceLabel:"1 pani puri", cookedG:850,
    items:[{ing:"rava",g:100,note:"puri shells"},{ing:"groundnut-oil",g:25,note:"oil absorbed frying the shells"},
           {ing:"potato",g:150,note:"boiled"},{ing:"kala-chana",g:40,note:"dry weight, boiled"},
           {ing:"jaggery",g:30,note:"sweet tamarind chutney"},{ing:"masala-mix",g:6,note:"pani: mint, chilli, black salt"}],
    notes:"About 15 ml pani a puri — nearly no calories. The shells' frying oil is most of the fat. A plate of 6 ≈ 185 kcal." },

  { id:"burger-aloo", name:"Aloo tikki burger, homemade", meals:["lunch","dinner","snack"], method:"pan_fry",
    logAs:"unit", pieces:4, pieceLabel:"1 burger", cookedG:790,
    items:[{ing:"burger-bun",g:200,note:"4 buns"},{ing:"potato",g:320,note:"boiled"},{ing:"green-peas",g:40},
           {ing:"rava",g:40,note:"tikki coating"},{ing:"groundnut-oil",g:24,note:"shallow-fried, 6 g a tikki"},
           {ing:"mayo-eggless",g:60,note:"1 tbsp a burger"},{ing:"tomato",g:80},{ing:"onion",g:60},{ing:"masala-mix",g:6}],
    notes:"Extra cheese slice: add Cheese slice. Mayo is ~55 kcal a tbsp." },
  { id:"burger-chicken", name:"Chicken burger, homemade", meals:["lunch","dinner","snack"], method:"pan_fry",
    logAs:"unit", pieces:4, pieceLabel:"1 burger", cookedG:900,
    items:[{ing:"burger-bun",g:200,note:"4 buns"},{ing:"chicken-curry-cut",g:400,note:"boneless, minced for patties"},
           {ing:"egg",g:50,note:"binder"},{ing:"rava",g:40,note:"coating"},{ing:"groundnut-oil",g:24,note:"shallow-fried"},
           {ing:"cheese-slice",g:80,note:"1 slice a burger"},{ing:"mayo-eggless",g:60,note:"1 tbsp a burger"},
           {ing:"tomato",g:80},{ing:"onion",g:60},{ing:"masala-mix",g:8}],
    notes:"100 g raw chicken a patty." },

  { id:"pasta-red", name:"Pasta, red sauce, homemade", meals:["lunch","dinner"], method:"boil", cookedG:880,
    items:[{ing:"pasta-dry",g:200},{ing:"tomato",g:300},{ing:"onion",g:80},{ing:"capsicum",g:80},
           {ing:"groundnut-oil",g:20},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:6,note:"chilli flakes, oregano, salt"},
           {ing:"mozzarella",g:30,note:"on top"}],
    notes:"Weigh your plate. Chicken in it? Add Stir-fried chicken by cooked weight." },
  { id:"pasta-white", name:"Pasta, white sauce, homemade", meals:["lunch","dinner"], method:"boil", cookedG:1000,
    items:[{ing:"pasta-dry",g:200},{ing:"toned-milk",g:400},{ing:"butter",g:30},{ing:"maida",g:25},
           {ing:"mozzarella",g:50},{ing:"capsicum",g:80},{ing:"onion",g:50},{ing:"masala-mix",g:3,note:"pepper, oregano, salt"}],
    notes:"Butter, maida and milk sauce. Chicken in it? Add Stir-fried chicken by cooked weight." },

  { id:"pizza-veg", name:"Veg pizza, homemade", meals:["lunch","dinner","snack"], method:"roast",
    logAs:"unit", pieces:8, pieceLabel:"1 slice", cookedG:620,
    items:[{ing:"maida",g:250,note:"dough, one 12-inch pizza"},{ing:"groundnut-oil",g:20,note:"15 g dough, 5 g sauce"},{ing:"sugar",g:5},
           {ing:"tomato",g:150,note:"sauce"},{ing:"mozzarella",g:150},{ing:"onion",g:60},{ing:"capsicum",g:60},
           {ing:"masala-mix",g:3,note:"oregano, chilli flakes, salt"}],
    notes:"One 12-inch pizza cut in 8. Extra cheese is ~25 kcal per 10 g — add Mozzarella." },
  { id:"pizza-chicken", name:"Chicken pizza, homemade", meals:["lunch","dinner","snack"], method:"roast",
    logAs:"unit", pieces:8, pieceLabel:"1 slice", cookedG:740,
    items:[{ing:"maida",g:250,note:"dough, one 12-inch pizza"},{ing:"groundnut-oil",g:25,note:"dough, sauce and chicken"},{ing:"sugar",g:5},
           {ing:"tomato",g:150,note:"sauce"},{ing:"mozzarella",g:150},{ing:"chicken-curry-cut",g:150,note:"boneless, cooked as tikka first"},
           {ing:"onion",g:60},{ing:"capsicum",g:60},{ing:"masala-mix",g:5}],
    notes:"One 12-inch pizza cut in 8." },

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
  { id:"chicken-sukka", name:"Chicken sukka, boneless", nameMr:"चिकन सुक्का", meals:["lunch","dinner"], method:"pan_fry", yieldFactor:0.75,
    items:[{ing:"chicken-breast",g:700,note:"boneless, mainly breast — as answered 2026-12-25"},{ing:"onion",g:120},{ing:"coconut-fresh",g:60,note:"fresh grated (ole khobre), ~2 tbsp per 250 g chicken — as answered"},
           {ing:"groundnut-oil",g:12.6,note:"1 tsp per 250 g chicken — as answered 2026-12-25"},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:15}],
    notes:"Dry preparation — cooks down hard, hence the 0.75 yield" },

  { id:"chicken-sukka-bone", name:"Chicken sukka, with bone", nameMr:"चिकन सुक्का", meals:["lunch","dinner"], method:"pan_fry",
    yieldFactor:0.79, logAs:"unit", pieces:12, pieceLabel:"1 piece with masala",
    items:[{ing:"chicken-curry-cut-bone",g:700,note:"≈ 500 g meat + 200 g bone"},{ing:"onion",g:120},{ing:"coconut-fresh",g:60},
           {ing:"groundnut-oil",g:10},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:15}],
    notes:"Same pot as the boneless sukka, cooked with curry-cut pieces on the bone. Weigh or count it WITH the bones: the bones are in the weight but carry no calories, so 100 g of this is less meat than 100 g boneless. The bone loses no water, so the pot keeps more of its weight (0.79 against 0.75). 700 g raw ≈ 12 pieces, ≈ 60 g each cooked with their masala." },

  { id:"chicken-bhaji", name:"Chicken bhaji", meals:["lunch","dinner"], method:"pan_fry", yieldFactor:0.92,
    items:[{ing:"chicken-curry-cut",g:700},{ing:"onion",g:150},{ing:"tomato",g:120},
           {ing:"groundnut-oil",g:15},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:15}],
    notes:"Gravy preparation — holds its water" },

  { id:"mutton-sukka", name:"Mutton sukka, with bone", meals:["dinner"], method:"pressure_cook", yieldFactor:0.75,
    logAs:"unit", pieces:16, pieceLabel:"1 piece with masala",
    items:[{ing:"mutton",g:700},{ing:"onion",g:120},{ing:"coconut-fresh",g:60},
           {ing:"groundnut-oil",g:15},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:15}],
    notes:"Curry-cut goat on the bone. Weigh or count it WITH the bones: they're in the weight but carry no calories. 700 g raw ≈ 16 pieces, ≈ 45 g each cooked with their masala." },

  { id:"mutton-sukka-boneless", name:"Mutton sukka, boneless", meals:["dinner"], method:"pressure_cook", yieldFactor:0.68,
    items:[{ing:"mutton-boneless",g:500,note:"the meat in 700 g bone-in"},{ing:"onion",g:120},{ing:"coconut-fresh",g:60},
           {ing:"groundnut-oil",g:15},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:15}],
    notes:"Boneless goat, same masala as the bone-in pot. Without bones to hold weight, the pot cooks down further (0.68 against 0.75)." },

  /* ── sukka, pieces only: Ishan eats the pieces and leaves about half the masala
     (answered 2027-01-01), and logs the weight of the PIECES. So each recipe is the
     meat plus half the pot's masala, divided by the cooked weight of the meat alone. */
  { id:"chicken-sukka-pieces", name:"Chicken sukka, boneless (pieces, half masala)", nameMr:"चिकन सुक्का", meals:["lunch","dinner"], method:"pan_fry", cookedG:525,
    items:[{ing:"chicken-breast",g:700,note:"boneless, mainly breast; cooks to ~525 g (0.75)"},{ing:"onion",g:60,note:"half the masala"},{ing:"coconut-fresh",g:30,note:"half the masala"},
           {ing:"groundnut-oil",g:6.3,note:"half the masala"},{ing:"ginger-garlic",g:5},{ing:"masala-mix",g:7.5}],
    notes:"Weigh the pieces you eat. Counts the chicken plus the half of the masala that comes with it; the masala left in the pan isn't counted." },
  { id:"chicken-sukka-bone-pieces", name:"Chicken sukka, with bone (pieces, half masala)", nameMr:"चिकन सुक्का", meals:["lunch","dinner"], method:"pan_fry", cookedG:574,
    logAs:"unit", pieces:12, pieceLabel:"1 piece with bone",
    items:[{ing:"chicken-curry-cut-bone",g:700,note:"≈ 500 g meat + 200 g bone; cooks to ~574 g (bone keeps its weight)"},{ing:"onion",g:60,note:"half the masala"},{ing:"coconut-fresh",g:30,note:"half the masala"},
           {ing:"groundnut-oil",g:5,note:"half the masala"},{ing:"ginger-garlic",g:5},{ing:"masala-mix",g:7.5}],
    notes:"Weigh or count the pieces WITH their bones. Counts the meat plus the half of the masala that comes with it." },
  { id:"mutton-sukka-pieces", name:"Mutton sukka, with bone (pieces, half masala)", meals:["dinner"], method:"pressure_cook", cookedG:524,
    logAs:"unit", pieces:16, pieceLabel:"1 piece with bone",
    items:[{ing:"mutton",g:700,note:"curry-cut on the bone; meat cooks to ~0.65, bone keeps its weight → ~524 g"},{ing:"onion",g:60,note:"half the masala"},{ing:"coconut-fresh",g:30,note:"half the masala"},
           {ing:"groundnut-oil",g:7.5,note:"half the masala"},{ing:"ginger-garlic",g:5},{ing:"masala-mix",g:7.5}],
    notes:"Weigh or count the pieces WITH their bones. Counts the meat plus the half of the masala that comes with it." },
  { id:"mutton-sukka-boneless-pieces", name:"Mutton sukka, boneless (pieces, half masala)", meals:["dinner"], method:"pressure_cook", cookedG:325,
    items:[{ing:"mutton-boneless",g:500,note:"cooks to ~325 g (0.65)"},{ing:"onion",g:60,note:"half the masala"},{ing:"coconut-fresh",g:30,note:"half the masala"},
           {ing:"groundnut-oil",g:7.5,note:"half the masala"},{ing:"ginger-garlic",g:5},{ing:"masala-mix",g:7.5}],
    notes:"Weigh the pieces you eat. Counts the meat plus the half of the masala that comes with it." },

  { id:"mutton-bhaji", name:"Mutton bhaji", meals:["dinner"], method:"pressure_cook", yieldFactor:0.92,
    items:[{ing:"mutton",g:700},{ing:"onion",g:150},{ing:"tomato",g:120},
           {ing:"groundnut-oil",g:15},{ing:"ginger-garlic",g:10},{ing:"masala-mix",g:15}] },

  { id:"fish-fry", name:"Fish fry, Pomfret (tawa)", nameMr:"मासे फ्राय", meals:["lunch","dinner"], method:"pan_fry", yieldFactor:0.82,
    items:[{ing:"pomfret",g:400},{ing:"rava",g:40},{ing:"groundnut-oil",g:20},{ing:"masala-mix",g:8}],
    notes:"Pomfret, rava-coated, shallow-fried on a tawa. Switch fish or method on the amount sheet (src/seed/fish.ts)." },

  { id:"fried-chicken", name:"Chicken fry, Boneless (air-fried)", meals:["lunch"], method:"air_fry", yieldFactor:0.78,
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
