/* Seed ingredients — per 100 g raw.
 * Source: IFCT 2017 (NIN Hyderabad) unless marked otherwise.
 * These are the strongest numbers in the system (~±3%). All the real
 * uncertainty lives one layer up, in the recipes.  */

export type SeedIngredient = {
  id: string; name: string; nameMr?: string;
  group: "staple"|"dal"|"vegetable"|"protein"|"fish"|"dairy"|"fat"|"fruit"|"packaged"|"spice";
  source: "ifct"|"usda"|"label"|"derived"|"estimate"|"other";
  kcal: number; protein: number; carbs: number; fat: number;
  fiber?: number; satFat?: number; sugar?: number; sodium?: number;
  /** mg per 100 g */
  potassium?: number; calcium?: number; iron?: number;
  isLiquid?: boolean; density?: number; notes?: string;
};

export const INGREDIENTS: SeedIngredient[] = [
  /* ── staples & flours ────────────────────────────────────────── */
  { id:"atta",          name:"Atta, whole wheat flour", nameMr:"गव्हाचे पीठ", group:"staple", source:"ifct", kcal:320, protein:10.6, carbs:64.2, fat:1.5, fiber:11.4, sugar:1.8, satFat:0.2, sodium:2, potassium:311, calcium:31, iron:4.1, notes:"IFCT 2017 A019 Wheat flour, atta" },
  { id:"basmati-raw",   name:"Basmati rice, raw milled", group:"staple", source:"ifct", kcal:356, protein:7.9, carbs:78.2, fat:0.5, fiber:2.8, sugar:0.7, satFat:0.2, sodium:2, potassium:108, calcium:7, iron:0.7, notes:"IFCT 2017 A015 Rice, raw, milled" },
  { id:"poha",          name:"Poha, rice flakes", nameMr:"पोहे", group:"staple", source:"ifct", kcal:354, protein:7.4, carbs:76.8, fat:1.1, fiber:3.5, sugar:0.3, satFat:0.3, sodium:3, potassium:148, calcium:9, iron:4.5, notes:"IFCT 2017 A011 Rice flakes" },
  { id:"besan",         name:"Besan, bengal gram flour", group:"staple", source:"ifct", kcal:329, protein:21.6, carbs:46.7, fat:5.3, fiber:15.2, sugar:1, satFat:0.5, sodium:21, potassium:957, calcium:46, iron:6.1, notes:"IFCT 2017 B001 Bengal gram, dal (besan is milled chana dal)" },
  { id:"rava",          name:"Rava, semolina", group:"staple", source:"ifct", kcal:334, protein:11.4, carbs:68.4, fat:0.7, fiber:9.7, sugar:1.6, satFat:0.1, sodium:2, potassium:284, calcium:29, iron:3, notes:"IFCT 2017 A022 Wheat, semolina" },
  { id:"jowar-flour",   name:"Jowar flour", nameMr:"ज्वारीचे पीठ", group:"staple", source:"ifct", kcal:334, protein:10, carbs:67.7, fat:1.7, fiber:10.2, sugar:1.3, satFat:0.2, sodium:5, potassium:328, calcium:28, iron:4, notes:"IFCT 2017 A005 Jowar (whole grain)" },
  { id:"bajri-flour",   name:"Bajri flour", nameMr:"बाजरीचे पीठ", group:"staple", source:"ifct", kcal:348, protein:11, carbs:61.8, fat:5.4, fiber:11.5, sugar:0.8, satFat:0.9, sodium:4, potassium:365, calcium:27, iron:6.4, notes:"IFCT 2017 A003 Bajra (whole grain)" },
  { id:"dosa-batter",   name:"Dosa batter, fermented", group:"staple", source:"derived", kcal:166, protein:5.6, carbs:34.1, fat:0.4, fiber:2.4, sugar:0.3, satFat:0.1, sodium:3, potassium:177, calcium:9, iron:0.8, notes:"Rice + urad 3:1, fermented and hydrated (IFCT A015 + B003) × 0.48" },
  { id:"idli-batter",   name:"Idli batter, fermented", group:"staple", source:"derived", kcal:114, protein:3.8, carbs:23.3, fat:0.3, fiber:1.7, sugar:0.2, satFat:0.1, sodium:2, potassium:121, calcium:6, iron:0.5, notes:"Rice + urad 3:1, more hydrated than dosa batter (IFCT A015 + B003) × 0.33" },
  { id:"shev",          name:"Shev, fried besan", group:"staple", source:"label", kcal:601, protein:13, carbs:36, fat:45, fiber:9, sugar:3, satFat:12, sodium:400, potassium:526, calcium:25, iron:3.3, notes:"Haldiram's long sev label; K, Ca, Fe estimated from its ~55% besan (IFCT)" },
  { id:"oats-pintola",  name:"Pintola rolled oats", group:"staple", source:"label", kcal:382, protein:13.9, carbs:72, fat:5.3, fiber:11.6, sugar:0, satFat:0.7, sodium:6, potassium:362, calcium:52, iron:4.2, notes:"label: Pintola Jumbo Rolled Oats 1 kg (EAN 8906136651456) + USDA FDC 173904 for minerals" },
  { id:"sugar",         name:"Sugar", group:"staple", source:"usda", kcal:387, protein:0, carbs:100, fat:0, fiber:0, sugar:99.8, satFat:0, sodium:1, potassium:2, calcium:1, iron:0.1, notes:"USDA FDC 169655 Sugars, granulated" },

  /* ── dals & pulses — all seeded, chosen at log time ───────────── */
  { id:"toor-dal",      name:"Toor dal", nameMr:"तूर डाळ", group:"dal", source:"ifct", kcal:331, protein:21.7, carbs:55.2, fat:1.6, fiber:9.1, sugar:2.1, satFat:0.3, sodium:18, potassium:1395, calcium:72, iron:3.9, notes:"IFCT 2017 B021 Red gram, dal" },
  { id:"moong-split",   name:"Moong dal, split", group:"dal", source:"ifct", kcal:326, protein:23.9, carbs:52.6, fat:1.4, fiber:9.4, sugar:0.9, satFat:0.2, sodium:10, potassium:1268, calcium:43, iron:3.9, notes:"IFCT 2017 B010 Green gram, dal" },
  { id:"moong-whole",   name:"Moong, whole", group:"dal", source:"ifct", kcal:294, protein:22.5, carbs:46.1, fat:1.1, fiber:17, sugar:0.5, satFat:0.3, sodium:12, potassium:1177, calcium:92, iron:4.9, notes:"IFCT 2017 B011 Green gram, whole" },
  { id:"masoor-dal",    name:"Masoor dal", group:"dal", source:"ifct", kcal:322, protein:24.4, carbs:52.5, fat:0.8, fiber:10.4, sugar:1.9, satFat:0.1, sodium:10, potassium:786, calcium:44, iron:7.1, notes:"IFCT 2017 B013 Lentil dal" },
  { id:"chana-dal",     name:"Chana dal", group:"dal", source:"ifct", kcal:329, protein:21.6, carbs:46.7, fat:5.3, fiber:15.2, sugar:1, satFat:0.5, sodium:21, potassium:957, calcium:46, iron:6.1, notes:"IFCT 2017 B001 Bengal gram, dal" },
  { id:"urad-dal",      name:"Urad dal", group:"dal", source:"ifct", kcal:324, protein:23.1, carbs:51, fat:1.7, fiber:11.9, sugar:0.8, satFat:0.3, sodium:19, potassium:1157, calcium:56, iron:4.7, notes:"IFCT 2017 B003 Black gram, dal" },
  { id:"rajma",         name:"Rajma", group:"dal", source:"ifct", kcal:299, protein:19.9, carbs:48.6, fat:1.8, fiber:16.6, sugar:1.5, satFat:0.3, sodium:10, potassium:1324, calcium:126, iron:6.1, notes:"IFCT 2017 B020 Rajmah, red" },
  { id:"kabuli-chana",  name:"Kabuli chana", group:"dal", source:"usda", kcal:378, protein:20.5, carbs:50.8, fat:6, fiber:12.2, sugar:10.7, satFat:0.6, sodium:24, potassium:718, calcium:57, iron:4.3, notes:"USDA FDC 173756 Chickpeas (garbanzo beans, bengal gram), mature seeds, raw" },
  { id:"kala-chana",    name:"Kala chana", group:"dal", source:"ifct", kcal:287, protein:18.8, carbs:39.6, fat:5.1, fiber:25.2, sugar:1, satFat:0.5, sodium:27, potassium:935, calcium:150, iron:6.8, notes:"IFCT 2017 B002 Bengal gram, whole" },
  { id:"matki-dry",     name:"Matki, moth bean, dry", nameMr:"मटकी", group:"dal", source:"ifct", kcal:309, protein:19.8, carbs:52.1, fat:1.8, fiber:15.1, sugar:1.4, satFat:0.4, sodium:26, potassium:1356, calcium:154, iron:7.9, notes:"IFCT 2017 B016 Moth bean" },
  { id:"matki-sprouted",name:"Matki, sprouted raw", nameMr:"मोड आलेली मटकी", group:"dal", source:"derived", kcal:127, protein:8.2, carbs:21.5, fat:0.7, fiber:6.2, sugar:0.6, satFat:0.2, sodium:11, potassium:560, calcium:64, iron:3.3, notes:"Dry matki (IFCT B016) ÷ 2.3× hydration, −5% germination loss. Eaten RAW in salad." },
  { id:"vatana",        name:"Vatana, dried peas", group:"dal", source:"ifct", kcal:303, protein:20.4, carbs:48.9, fat:1.9, fiber:17, sugar:2, satFat:0.2, sodium:23, potassium:922, calcium:75, iron:5.1, notes:"IFCT 2017 B017 Peas, dry" },
  { id:"cooked-dal-thick", name:"Cooked dal, thick varan", group:"dal", source:"derived", kcal:114, protein:7.4, carbs:19, fat:0.5, fiber:3.1, sugar:0.7, satFat:0.1, sodium:6, potassium:479, calcium:25, iron:1.3, notes:"Toor dal (IFCT B021) × 0.34 — thick/varan consistency." },

  /* ── vegetables ──────────────────────────────────────────────── */
  { id:"bhendi",        name:"Bhendi, okra", nameMr:"भेंडी", group:"vegetable", source:"ifct", kcal:28, protein:2.1, carbs:3.6, fat:0.2, fiber:4.1, sugar:0.5, satFat:0.1, sodium:7, potassium:263, calcium:86, iron:0.8, notes:"IFCT 2017 D056 Ladies finger" },
  { id:"potato",        name:"Potato", nameMr:"बटाटा", group:"vegetable", source:"usda", kcal:77, protein:2, carbs:15.4, fat:0.1, fiber:2.1, sugar:0.8, satFat:0, sodium:6, potassium:425, calcium:12, iron:0.8, notes:"USDA FDC 170026 Potatoes, flesh and skin, raw" },
  { id:"vange",         name:"Vange, brinjal", nameMr:"वांगी", group:"vegetable", source:"ifct", kcal:25, protein:1.5, carbs:3.5, fat:0.3, fiber:4, sugar:1, satFat:0.1, sodium:4, potassium:247, calcium:17, iron:0.4, notes:"IFCT 2017 D031 Brinjal - all varieties" },
  { id:"onion",         name:"Onion", nameMr:"कांदा", group:"vegetable", source:"usda", kcal:40, protein:1.1, carbs:7.6, fat:0.1, fiber:1.7, sugar:4.2, satFat:0, sodium:4, potassium:146, calcium:23, iron:0.2, notes:"USDA FDC 170000 Onions, raw" },
  { id:"tomato",        name:"Tomato", nameMr:"टोमॅटो", group:"vegetable", source:"usda", kcal:18, protein:0.9, carbs:2.7, fat:0.2, fiber:1.2, sugar:2.6, satFat:0, sodium:5, potassium:237, calcium:10, iron:0.3, notes:"USDA FDC 170457 Tomatoes, red, ripe, raw, year round average" },
  { id:"cucumber",      name:"Cucumber", nameMr:"काकडी", group:"vegetable", source:"ifct", kcal:20, protein:0.7, carbs:3.5, fat:0.2, fiber:2.1, sugar:0.3, satFat:0.1, sodium:6, potassium:183, calcium:16, iron:0.5, notes:"IFCT 2017 D043 Cucumber, green, elongate" },
  { id:"bhopla",        name:"Bhopla, pumpkin", nameMr:"भोपळा", group:"vegetable", source:"ifct", kcal:23, protein:0.8, carbs:4, fat:0.2, fiber:2.6, sugar:3, satFat:0, sodium:9, potassium:253, calcium:23, iron:0.4, notes:"IFCT 2017 D066 Pumpkin, orange, round (Mar. lal bhopla)" },
  { id:"methi-leaves",  name:"Methi leaves, fresh", nameMr:"मेथी", group:"vegetable", source:"ifct", kcal:34, protein:3.7, carbs:2.2, fat:0.8, fiber:4.9, sugar:0.9, satFat:0.2, sodium:47, potassium:226, calcium:274, iron:5.7, notes:"IFCT 2017 C020 Fenugreek leaves" },
  { id:"coconut-fresh", name:"Coconut, fresh", nameMr:"ओले खोबरे", group:"vegetable", source:"ifct", kcal:409, protein:3.8, carbs:6.3, fat:41.4, fiber:10.4, sugar:6.2, satFat:28.1, sodium:8, potassium:246, calcium:8, iron:1.3, notes:"IFCT 2017 H007 Coconut, kernel, fresh" },

  /* ── meat, egg & protein ─────────────────────────────────────── */
  { id:"chicken-curry-cut", name:"Chicken, boneless", group:"protein", source:"usda", kcal:119, protein:21.4, carbs:0, fat:3.1, fiber:0, sugar:0, satFat:0.8, sodium:77, potassium:229, calcium:12, iron:0.9, notes:"Skinless and boneless, weighed raw without bones. USDA FDC 171052 broiler meat only, raw." },
  { id:"chicken-breast",name:"Chicken breast", group:"protein", source:"usda", kcal:120, protein:22.5, carbs:0, fat:2.6, fiber:0, sugar:0, satFat:0.6, sodium:45, potassium:334, calcium:5, iron:0.4, notes:"USDA FDC 171077 Chicken, broiler or fryers, breast, skinless, boneless, meat only, raw" },
  { id:"mutton",        name:"Mutton, goat curry-cut", group:"protein", source:"ifct", kcal:105, protein:13.6, carbs:0, fat:5.6, fiber:0, sugar:0, satFat:2.6, sodium:29, potassium:218, calcium:4, iron:1.1, notes:"Goat curry-cut, bone-in. IFCT 2017 goat mean × 0.65 edible (30–40% bone and gristle, estimate)" },
  { id:"egg",           name:"Egg, whole", group:"protein", source:"usda", kcal:143, protein:12.6, carbs:0.7, fat:9.5, fiber:0, sugar:0.4, satFat:3.1, sodium:142, potassium:138, calcium:56, iron:1.8, notes:"USDA FDC 171287 Egg, whole, raw, fresh" },
  { id:"paneer",        name:"Paneer, packet", group:"protein", source:"label", kcal:314, protein:20, carbs:4.5, fat:25, fiber:0, sugar:4.5, satFat:15, sodium:22, potassium:64, calcium:480, iron:0.9, notes:"label: Amul Malai Paneer (EAN 8901262180016 / 8901262180030) + IFCT 2017 L003 for K, Fe; not published: fiber" },
  { id:"soya-chunks",   name:"Soya chunks, dry", group:"protein", source:"label", kcal:354, protein:53.2, carbs:33.5, fat:0.8, fiber:13.3, sugar:7.2, satFat:0.2, sodium:8, potassium:2384, calcium:400, iron:18, notes:"label: Nutrela Soya Mini Chunks, Indian pack (EAN 8906032018919); fibre/Ca/Fe from Nutrela export label; K fro" },
  { id:"peanut-roasted",name:"Peanut, roasted (dana kut)", nameMr:"दाणे कूट", group:"protein", source:"usda", kcal:587, protein:24.4, carbs:12.9, fat:49.7, fiber:8.4, sugar:4.9, satFat:7.7, sodium:6, potassium:634, calcium:58, iron:1.6, notes:"USDA FDC 173806 Peanuts, all types, dry-roasted, without salt" },

  /* ── fish ────────────────────────────────────────────────────── */
  { id:"pomfret",       name:"Pomfret", nameMr:"पापलेट", group:"fish", source:"ifct", kcal:123, protein:19, carbs:0, fat:5.1, fiber:0, sugar:0, satFat:2.7, sodium:46, potassium:255, calcium:14, iron:0.3, notes:"IFCT 2017 P057 Pomfret, white (Pampus argenteus; Mar. paplet/saranga)" },
  { id:"ravas",         name:"Ravas, Indian salmon", group:"fish", source:"ifct", kcal:125, protein:20.9, carbs:0, fat:4.5, fiber:0, sugar:0, satFat:2.1, sodium:29, potassium:420, calcium:8, iron:0.5, notes:"IFCT 2017 P022 Kalamaara (Leptomelanosoma indicum, Indian threadfin / 'Indian salmon'; Mar. dara/darha)" },
  { id:"surmai",        name:"Surmai, kingfish", group:"fish", source:"ifct", kcal:136, protein:22.3, carbs:0, fat:5.2, fiber:0, sugar:0, satFat:2.2, sodium:35, potassium:473, calcium:10, iron:0.4, notes:"IFCT 2017 P087 Vanjaram (Scomberomorus commerson, king seer; Guj./Mar. surmai)" },
  { id:"bangda",        name:"Bangda, mackerel", nameMr:"बांगडा", group:"fish", source:"ifct", kcal:101, protein:21.5, carbs:0, fat:1.5, fiber:0, sugar:0, satFat:0.6, sodium:83, potassium:309, calcium:31, iron:1.5, notes:"IFCT 2017 P034 Mackerel (Rastrelliger kanagurta, Indian mackerel; bangda)" },
  { id:"bombil",        name:"Bombil, Bombay duck", nameMr:"बोंबील", group:"fish", source:"ifct", kcal:69, protein:13.5, carbs:0, fat:1, fiber:0, sugar:0, satFat:0.4, sodium:223, potassium:188, calcium:159, iron:0.8, notes:"IFCT 2017 P007 Bombay duck (Harpadon nehereus; Mar. bombil)" },
  { id:"prawns",        name:"Prawns", nameMr:"कोळंबी", group:"fish", source:"ifct", kcal:71, protein:13.1, carbs:0, fat:0.8, fiber:0, sugar:0, satFat:0.2, sodium:78, potassium:224, calcium:68, iron:0.9, notes:"IFCT 2017 S009 Prawns, small (Macrobrachium sp., collected in Mumbai) + USDA FDC 175179 for carbs = 0; not published: fiber, sugar" },
  { id:"rohu",          name:"Rohu", group:"fish", source:"ifct", kcal:102, protein:19.7, carbs:0, fat:2.4, fiber:0, sugar:0, satFat:2, sodium:36, potassium:303, calcium:39, iron:1, notes:"IFCT 2017 S006 Rohu (Labeo rohita)" },
  { id:"katla",         name:"Katla", group:"fish", source:"ifct", kcal:94, protein:17.9, carbs:0, fat:2.1, fiber:0, sugar:0, satFat:1.7, sodium:37, potassium:301, calcium:44, iron:1.1, notes:"IFCT 2017 S002 Catla (Catla catla)" },
  { id:"halwa-fish",    name:"Halwa fish", group:"fish", source:"ifct", kcal:123, protein:18.9, carbs:0, fat:4.8, fiber:0, sugar:0, satFat:2.2, sodium:69, potassium:295, calcium:18, iron:0.8, notes:"IFCT 2017 P055 Pomfret, black (Parastromateus niger; Mar./Kon. halwa)" },
  { id:"mandeli",       name:"Mandeli, anchovy", group:"fish", source:"ifct", kcal:88, protein:19.9, carbs:0, fat:0.8, fiber:0, sugar:0, satFat:0.2, sodium:212, potassium:270, calcium:37, iron:0.5, notes:"IFCT 2017 P003 anchovy (no Coilia in IFCT — closest relative)" },
  { id:"crab",          name:"Crab", group:"fish", source:"ifct", kcal:68, protein:15.4, carbs:0, fat:0.6, fiber:0, sugar:0, satFat:0.1, sodium:313, potassium:252, calcium:333, iron:1, notes:"IFCT 2017 Q002 Crab, sea (Portunus sanguinolentus) + USDA FDC 174204 for carbs/fibre; not published: sugar" },

  /* ── dairy & fats ────────────────────────────────────────────── */
  { id:"toned-milk",    name:"Toned milk", group:"dairy", source:"label", kcal:56.3, protein:2.9, carbs:4.6, fat:2.9, fiber:0, sugar:4.6, satFat:1.9, sodium:39, potassium:140, calcium:107, iron:0, isLiquid:true, density:1.03,
    notes:"Amul Taaza label; K from USDA FDC 171267. Label states 58 kcal per 100 ML. This table is per 100 G, so ALL the label figures are divided by the 1.03 density. Skipping that step over-counts every cup of coffee by ~2 kcal — trivial once, ~1,400 kcal across six months." },
  { id:"groundnut-oil", name:"Groundnut oil", nameMr:"शेंगदाणा तेल", group:"fat", source:"usda", kcal:884, protein:0, carbs:0, fat:100, fiber:0, sugar:0, satFat:18.9, sodium:0, potassium:0, calcium:0, iron:0, isLiquid:true, density:0.916, notes:"USDA FDC 171410 Oil, peanut, salad or cooking; satFat from IFCT 2017 (groundnut oil fatty-acid table)" },

  /* ── fruit ───────────────────────────────────────────────────── */
  { id:"apple",         name:"Apple", group:"fruit", source:"usda", kcal:52, protein:0.3, carbs:11.4, fat:0.2, fiber:2.4, sugar:10.4, satFat:0, sodium:1, potassium:107, calcium:6, iron:0.1, notes:"USDA FDC 171688 Apples, raw, with skin" },
  { id:"banana",        name:"Banana", group:"fruit", source:"usda", kcal:89, protein:1.1, carbs:20.2, fat:0.3, fiber:2.6, sugar:12.2, satFat:0.1, sodium:1, potassium:358, calcium:5, iron:0.3, notes:"USDA FDC 173944 Bananas, raw" },
  { id:"pomegranate",   name:"Pomegranate, arils", nameMr:"डाळिंब", group:"fruit", source:"ifct", kcal:55, protein:1.3, carbs:11.6, fat:0.1, fiber:2.8, sugar:10.9, satFat:0, sodium:2, potassium:206, calcium:11, iron:0.3, notes:"IFCT 2017 E055 Pomegranate, maroon seeds (arils)" },
  { id:"dragon-fruit",  name:"Dragon fruit", group:"fruit", source:"other", kcal:61, protein:1.1, carbs:11, fat:1.4, fiber:1.7, sugar:7.6, satFat:0.1, sodium:0, potassium:270, calcium:6, iron:0, notes:"Centre for Food Safety, Hong Kong fruit study (USDA has no measured dragon fruit); iron not published" },

  /* ── packaged ────────────────────────────────────────────────── */
  { id:"whey-biozyme",  name:"MuscleBlaze Biozyme whey", group:"packaged", source:"label", kcal:365, protein:75.8, carbs:9.4, fat:3.6, fiber:0, sugar:3.3, satFat:0, sodium:388, potassium:0, calcium:0, iron:0, notes:"MuscleBlaze Biozyme Whey (plain): 33 g scoop = 120 kcal / 25 g protein; sodium 388 mg/100 g from muscleblaze.com; K, Ca, Fe not published" },
  { id:"pintola-pb",    name:"Pintola High Protein peanut butter, dark chocolate", group:"packaged", source:"label", kcal:583, protein:30, carbs:27, fat:38, fiber:6.2, sugar:15.5, satFat:7, sodium:14, potassium:380, calcium:35, iron:0.9, notes:"Pintola High Protein, Dark Chocolate (label via Open Food Facts 8908010900971); K, Ca, Fe estimated from its 60% peanuts (USDA)" },
  { id:"maxprotein-pb", name:"Max Protein peanut butter", group:"packaged", source:"label", kcal:573, protein:27.6, carbs:27.9, fat:38.5, fiber:2.8, sugar:8.4, satFat:8.2, sodium:91, potassium:745, calcium:45, iron:1.9, notes:"label: RiteBite Max Protein Peanut Butter, crunchy (EAN 8906009534350 / 8906009534343) + USDA FDC 172469 for K" },
  { id:"maxprotein-cookie", name:"Max Protein 7-grain cookie, choco chips", group:"packaged", source:"label", kcal:478, protein:18.2, carbs:45.1, fat:24.9, fiber:7.3, sugar:18.2, satFat:14.7, sodium:220, potassium:0, calcium:546, iron:0, notes:"label: RiteBite Max Protein 7 Grain Breakfast Cookie, Choco Chips 55 g (EAN 0046019533108 / 8906009532912); not published: potassium, iron" },

  /* ── spice & aromatics ───────────────────────────────────────── */
  { id:"ginger-garlic", name:"Ginger-garlic paste", group:"spice", source:"derived", kcal:89, protein:4.6, carbs:15.4, fat:0.5, fiber:5.3, sugar:3.6, satFat:0.1, sodium:10, potassium:418, calcium:19, iron:1.5, notes:"50:50 ginger (IFCT G014) + garlic (IFCT G011)" },
  { id:"mustard-cumin", name:"Mustard + cumin seeds", group:"spice", source:"derived", kcal:407, protein:16.7, carbs:19.7, fat:28.4, fiber:22.2, sugar:3.2, satFat:1.4, sodium:64, potassium:1290, calcium:640, iron:17, notes:"50:50 mustard (IFCT H013) + cumin (IFCT G025)" },
  { id:"masala-mix",    name:"Goda masala, haldi, tikhat, salt", group:"spice", source:"estimate", kcal:218, protein:9, carbs:22.9, fat:9.1, fiber:25.5, sugar:1.9, satFat:0.9, sodium:7909, potassium:1596, calcium:364, iron:18.1, notes:"80% spices (IFCT chilli G022, coriander G024, cumin G025, turmeric G033) + 20% salt. Salt goes in by taste — sodium is an estimate." },
];
