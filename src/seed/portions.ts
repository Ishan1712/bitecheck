/* Standard weights for countable things — the quantity-stepper path.
 * Every one is overridable at log time: the app shows the resolved grams
 * and lets you tap to correct them.
 *
 * errorBand is what the standard costs when the item sits at the edge of its
 * plausible size range. Whey scoop is exact; peanut butter is the weakest. */

import { FRUIT_PORTIONS } from "./fruits";

export type SeedPortion = {
  id: string; targetType: "ingredient"|"recipe"; targetId: string;
  label: string; grams: number; isDefault?: boolean; errorBand?: number;
};

export const PORTIONS: SeedPortion[] = [
  /* Checked against USDA FoodData Central portion weights (Dec 2026). */
  { id:"p-egg",        targetType:"ingredient", targetId:"egg",           label:"1 large egg",  grams:50,  isDefault:true, errorBand:11 },
  { id:"p-egg-medium", targetType:"ingredient", targetId:"egg",           label:"1 medium egg", grams:44,  errorBand:6  },
  { id:"p-whey",       targetType:"ingredient", targetId:"whey-biozyme",  label:"1 scoop",      grams:33,  isDefault:true, errorBand:0  },
  { id:"p-pintola",    targetType:"ingredient", targetId:"pintola-pb",    label:"1 tbsp",       grams:16,  isDefault:true, errorBand:36 },
  { id:"p-maxprotein", targetType:"ingredient", targetId:"maxprotein-pb", label:"1 tbsp",       grams:16,  isDefault:true, errorBand:33 },
  { id:"p-mp-cookie",  targetType:"ingredient", targetId:"maxprotein-cookie", label:"1 cookie", grams:55,  isDefault:true, errorBand:0  },
  { id:"p-oats",       targetType:"ingredient", targetId:"oats-pintola",  label:"1 serving",    grams:40,  isDefault:true, errorBand:12 },
  { id:"p-oats-hp",    targetType:"ingredient", targetId:"oats-pintola-hp-choc", label:"1 serving (50 g)", grams:50, isDefault:true, errorBand:10 },
  { id:"p-oats-hp-half",targetType:"ingredient",targetId:"oats-pintola-hp-choc", label:"½ serving (25 g)", grams:25, errorBand:5 },
  { id:"p-apple",      targetType:"ingredient", targetId:"apple",         label:"1 medium apple", grams:182, isDefault:true, errorBand:26 },
  { id:"p-banana",     targetType:"ingredient", targetId:"banana",        label:"1 medium banana", grams:118, isDefault:true, errorBand:18 },
  { id:"p-banana-small",targetType:"ingredient",targetId:"banana",        label:"1 small banana",  grams:101, errorBand:12 },
  { id:"p-banana-large",targetType:"ingredient",targetId:"banana",        label:"1 large banana",  grams:136, errorBand:14 },
  { id:"p-pomegranate",targetType:"ingredient", targetId:"pomegranate",   label:"1 small bowl", grams:150, isDefault:true, errorBand:24 },
  { id:"p-pomegranate-cup",targetType:"ingredient",targetId:"pomegranate",label:"1 cup arils",  grams:174, errorBand:10 },
  // Was 200 g. A dragon fruit weighs ~395–450 g whole with 65–72% flesh.
  { id:"p-dragon",     targetType:"ingredient", targetId:"dragon-fruit",  label:"1 fruit (flesh)", grams:285, isDefault:true, errorBand:50 },
  { id:"p-dragon-half",targetType:"ingredient", targetId:"dragon-fruit",  label:"½ fruit",      grams:142, errorBand:25 },
  { id:"p-pav",        targetType:"ingredient", targetId:"pav",           label:"1 medium pav", grams:35,  isDefault:true, errorBand:12 },
  { id:"p-pav-large",  targetType:"ingredient", targetId:"pav",           label:"1 large pav",  grams:50,  errorBand:14 },
  { id:"p-butter",     targetType:"ingredient", targetId:"butter",        label:"1 tsp",        grams:5,   isDefault:true, errorBand:14 },
  { id:"p-ghee",       targetType:"ingredient", targetId:"ghee",          label:"1 tsp",        grams:5,   isDefault:true, errorBand:14 },
  { id:"p-curd",       targetType:"ingredient", targetId:"curd",          label:"1 small vati (100 g)", grams:100, isDefault:true, errorBand:18 },
  { id:"p-epigamia-natural", targetType:"ingredient", targetId:"epigamia-greek-natural", label:"1 cup (85 g)", grams:85, isDefault:true, errorBand:0 },
  { id:"p-epigamia-strawberry", targetType:"ingredient", targetId:"epigamia-greek-strawberry", label:"1 cup (85 g)", grams:85, isDefault:true, errorBand:0 },
  { id:"p-epigamia-blueberry", targetType:"ingredient", targetId:"epigamia-greek-blueberry", label:"1 cup (85 g)", grams:85, isDefault:true, errorBand:0 },
  { id:"p-epigamia-mango", targetType:"ingredient", targetId:"epigamia-greek-mango", label:"1 cup (85 g)", grams:85, isDefault:true, errorBand:0 },
  { id:"p-epigamia-vanilla", targetType:"ingredient", targetId:"epigamia-greek-vanilla", label:"1 cup (85 g)", grams:85, isDefault:true, errorBand:0 },
  { id:"p-epigamia-raspberry", targetType:"ingredient", targetId:"epigamia-greek-raspberry", label:"1 cup (85 g)", grams:85, isDefault:true, errorBand:0 },
  { id:"p-epigamia-natural-tub-katori", targetType:"ingredient", targetId:"epigamia-greek-natural-tub", label:"1 katori (100 g)", grams:100, isDefault:true, errorBand:0 },
  { id:"p-epigamia-natural-tub-tbsp", targetType:"ingredient", targetId:"epigamia-greek-natural-tub", label:"1 tbsp (20 g)", grams:20, isDefault:false, errorBand:0 },
  { id:"p-epigamia-natural-tub-whole", targetType:"ingredient", targetId:"epigamia-greek-natural-tub", label:"Whole tub (400 g)", grams:400, isDefault:false, errorBand:0 },
  { id:"p-epigamia-zero-blueberry", targetType:"ingredient", targetId:"epigamia-zero-blueberry", label:"1 cup (85 g)", grams:85, isDefault:true, errorBand:0 },
  { id:"p-epigamia-zero-mango", targetType:"ingredient", targetId:"epigamia-zero-mango", label:"1 cup (85 g)", grams:85, isDefault:true, errorBand:0 },
  { id:"p-epigamia-zero-strawberry", targetType:"ingredient", targetId:"epigamia-zero-strawberry", label:"1 cup (85 g)", grams:85, isDefault:true, errorBand:0 },
  { id:"p-epigamia-zero-mixed-berries", targetType:"ingredient", targetId:"epigamia-zero-mixed-berries", label:"1 cup (85 g)", grams:85, isDefault:true, errorBand:0 },
  { id:"p-epigamia-turbo-natural", targetType:"ingredient", targetId:"epigamia-turbo-natural", label:"1 cup (140 g)", grams:140, isDefault:true, errorBand:0 },
  { id:"p-epigamia-turbo-mango", targetType:"ingredient", targetId:"epigamia-turbo-mango", label:"1 cup (140 g)", grams:140, isDefault:true, errorBand:0 },
  { id:"p-epigamia-turbo-blueberry", targetType:"ingredient", targetId:"epigamia-turbo-blueberry", label:"1 cup (140 g)", grams:140, isDefault:true, errorBand:0 },
  { id:"p-epigamia-turbo-strawberry", targetType:"ingredient", targetId:"epigamia-turbo-strawberry", label:"1 cup (140 g)", grams:140, isDefault:true, errorBand:0 },
  { id:"p-epigamia-turbo-mixed-berries", targetType:"ingredient", targetId:"epigamia-turbo-mixed-berries", label:"1 cup (140 g)", grams:140, isDefault:true, errorBand:0 },
  { id:"p-epigamia-turbo-tub-katori", targetType:"ingredient", targetId:"epigamia-turbo-natural-tub", label:"1 katori (100 g)", grams:100, isDefault:true, errorBand:0 },
  { id:"p-epigamia-turbo-tub-whole", targetType:"ingredient", targetId:"epigamia-turbo-natural-tub", label:"Whole tub (460 g)", grams:460, isDefault:false, errorBand:0 },
  { id:"p-yogabar-shake-double-chocolate", targetType:"ingredient", targetId:"yogabar-shake-double-chocolate", label:"1 bottle (250 ml)", grams:260, isDefault:true, errorBand:0 },
  { id:"p-yogabar-shake-cold-coffee", targetType:"ingredient", targetId:"yogabar-shake-cold-coffee", label:"1 bottle (250 ml)", grams:260, isDefault:true, errorBand:0 },
  { id:"p-yogabar-shake-mango", targetType:"ingredient", targetId:"yogabar-shake-mango", label:"1 bottle (250 ml)", grams:260, isDefault:true, errorBand:0 },
  { id:"p-yogabar-oat-drink-unsweetened", targetType:"ingredient", targetId:"yogabar-oat-drink-unsweetened", label:"1 serving (100 ml)", grams:103, isDefault:false, errorBand:0 },
  { id:"p-yogabar-og-muesli-dark-chocolate", targetType:"ingredient", targetId:"yogabar-og-muesli-dark-chocolate", label:"1 serving (40 g)", grams:40, isDefault:false, errorBand:0 },
  { id:"p-yogabar-og-smoothie", targetType:"ingredient", targetId:"yogabar-og-smoothie", label:"1 bottle (160 ml)", grams:168, isDefault:true, errorBand:0 },
  { id:"p-yogabar-20g-protein-bar-coffee-crush", targetType:"ingredient", targetId:"yogabar-20g-protein-bar-coffee-crush", label:"1 bar (70 g)", grams:70, isDefault:true, errorBand:0 },
  { id:"p-yogabar-20g-protein-bar-choco-pb", targetType:"ingredient", targetId:"yogabar-20g-protein-bar-choco-pb", label:"1 bar (70 g)", grams:70, isDefault:true, errorBand:0 },
  { id:"p-yogabar-whey-isolate-yeast-chocolate", targetType:"ingredient", targetId:"yogabar-whey-isolate-yeast-chocolate", label:"1 scoop (36 g)", grams:36, isDefault:true, errorBand:0 },
  { id:"p-yogabar-whey-isolate-yeast-unflavoured", targetType:"ingredient", targetId:"yogabar-whey-isolate-yeast-unflavoured", label:"1 scoop (36 g)", grams:36, isDefault:true, errorBand:0 },
  { id:"p-yogabar-yeast-protein-unflavoured", targetType:"ingredient", targetId:"yogabar-yeast-protein-unflavoured", label:"1 scoop (38 g)", grams:38, isDefault:true, errorBand:0 },
  { id:"p-yogabar-yeast-protein-chocolate", targetType:"ingredient", targetId:"yogabar-yeast-protein-chocolate", label:"1 scoop (38 g)", grams:38, isDefault:true, errorBand:0 },
  { id:"p-yogabar-protein-wafer-strawberry-pop", targetType:"ingredient", targetId:"yogabar-protein-wafer-strawberry-pop", label:"1 bar (40 g)", grams:40, isDefault:true, errorBand:0 },
  { id:"p-yogabar-protein-wafer-cookies-cream", targetType:"ingredient", targetId:"yogabar-protein-wafer-cookies-cream", label:"1 bar (40 g)", grams:40, isDefault:true, errorBand:0 },
  { id:"p-yogabar-protein-wafer-dark-chocolate", targetType:"ingredient", targetId:"yogabar-protein-wafer-dark-chocolate", label:"1 bar (40 g)", grams:40, isDefault:true, errorBand:0 },
  { id:"p-yogabar-peanut-butter-unsweetened", targetType:"ingredient", targetId:"yogabar-peanut-butter-unsweetened", label:"1 serving (30 g)", grams:30, isDefault:false, errorBand:0 },
  { id:"p-yogabar-proclean-whey-concentrate", targetType:"ingredient", targetId:"yogabar-proclean-whey-concentrate", label:"1 scoop (35 g)", grams:35, isDefault:true, errorBand:0 },
  { id:"p-yogabar-protein-oats-kesar-pista-kulfi", targetType:"ingredient", targetId:"yogabar-protein-oats-kesar-pista-kulfi", label:"1 serving (50 g)", grams:50, isDefault:false, errorBand:0 },
  { id:"p-yogabar-protein-oats-fruit-nut", targetType:"ingredient", targetId:"yogabar-protein-oats-fruit-nut", label:"1 serving (50 g)", grams:50, isDefault:false, errorBand:0 },
  { id:"p-yogabar-protein-oats-filter-kaapi", targetType:"ingredient", targetId:"yogabar-protein-oats-filter-kaapi", label:"1 serving (50 g)", grams:50, isDefault:false, errorBand:0 },
  { id:"p-yogabar-protein-oats-dark-chocolate", targetType:"ingredient", targetId:"yogabar-protein-oats-dark-chocolate", label:"1 serving (50 g)", grams:50, isDefault:false, errorBand:0 },
  { id:"p-yogabar-date-minis-classic", targetType:"ingredient", targetId:"yogabar-date-minis-classic", label:"1 date mini (20 g)", grams:20, isDefault:true, errorBand:0 },
  { id:"p-yogabar-date-minis-choco-dipped", targetType:"ingredient", targetId:"yogabar-date-minis-choco-dipped", label:"1 date mini (20 g)", grams:20, isDefault:true, errorBand:0 },
  { id:"p-yogabar-plant-protein-chocolate", targetType:"ingredient", targetId:"yogabar-plant-protein-chocolate", label:"1 scoop (38 g)", grams:38, isDefault:true, errorBand:0 },
  { id:"p-yogabar-plant-protein-coffee", targetType:"ingredient", targetId:"yogabar-plant-protein-coffee", label:"1 scoop (38 g)", grams:38, isDefault:true, errorBand:0 },
  { id:"p-yogabar-plant-protein-unflavoured", targetType:"ingredient", targetId:"yogabar-plant-protein-unflavoured", label:"1 scoop (35 g)", grams:35, isDefault:true, errorBand:0 },
  { id:"p-yogabar-protein-minis-choco-pb", targetType:"ingredient", targetId:"yogabar-protein-minis-choco-pb", label:"1 bar (20 g)", grams:20, isDefault:true, errorBand:0 },
  { id:"p-yogabar-proclean-whey-monk-fruit-chocolate", targetType:"ingredient", targetId:"yogabar-proclean-whey-monk-fruit-chocolate", label:"1 scoop (35 g)", grams:35, isDefault:true, errorBand:0 },
  { id:"p-yogabar-proclean-whey-zero-cal-chocolate", targetType:"ingredient", targetId:"yogabar-proclean-whey-zero-cal-chocolate", label:"1 scoop (35 g)", grams:35, isDefault:true, errorBand:0 },
  { id:"p-yogabar-hp-muesli-fruits-nuts-seeds", targetType:"ingredient", targetId:"yogabar-hp-muesli-fruits-nuts-seeds", label:"1 serving (50 g)", grams:50, isDefault:false, errorBand:0 },
  { id:"p-yogabar-hp-muesli-choco-almond", targetType:"ingredient", targetId:"yogabar-hp-muesli-choco-almond", label:"1 serving (50 g)", grams:50, isDefault:false, errorBand:0 },
  { id:"p-yogabar-super-muesli-dark-choc-cranberry", targetType:"ingredient", targetId:"yogabar-super-muesli-dark-choc-cranberry", label:"1 serving (40 g)", grams:40, isDefault:false, errorBand:0 },
  { id:"p-yogabar-muesli-no-added-sugar", targetType:"ingredient", targetId:"yogabar-muesli-no-added-sugar", label:"1 serving (40 g)", grams:40, isDefault:false, errorBand:0 },
  { id:"p-yogabar-super-muesli-fruits-nuts-seeds", targetType:"ingredient", targetId:"yogabar-super-muesli-fruits-nuts-seeds", label:"1 serving (40 g)", grams:40, isDefault:false, errorBand:0 },
  { id:"p-yogabar-energy-bar-chocolate-chunk-nut", targetType:"ingredient", targetId:"yogabar-energy-bar-chocolate-chunk-nut", label:"1 bar (35 g)", grams:35, isDefault:true, errorBand:0 },
  { id:"p-yogabar-energy-bar-nuts-seeds", targetType:"ingredient", targetId:"yogabar-energy-bar-nuts-seeds", label:"1 bar (35 g)", grams:35, isDefault:true, errorBand:0 },
  { id:"p-yogabar-energy-bar-orange-cashew", targetType:"ingredient", targetId:"yogabar-energy-bar-orange-cashew", label:"1 bar (35 g)", grams:35, isDefault:true, errorBand:0 },
  { id:"p-yogabar-energy-bar-vanilla-almond", targetType:"ingredient", targetId:"yogabar-energy-bar-vanilla-almond", label:"1 bar (35 g)", grams:35, isDefault:true, errorBand:0 },
  { id:"p-yogabar-10g-protein-bar-coffee-rush", targetType:"ingredient", targetId:"yogabar-10g-protein-bar-coffee-rush", label:"1 bar (50 g)", grams:50, isDefault:true, errorBand:0 },
  { id:"p-yogabar-10g-protein-bar-dark-choc-cranberry", targetType:"ingredient", targetId:"yogabar-10g-protein-bar-dark-choc-cranberry", label:"1 bar (50 g)", grams:50, isDefault:true, errorBand:0 },
  { id:"p-yogabar-10g-protein-bar-blueberry-blast", targetType:"ingredient", targetId:"yogabar-10g-protein-bar-blueberry-blast", label:"1 bar (50 g)", grams:50, isDefault:true, errorBand:0 },
  { id:"p-yogabar-breakfast-bar-apricot-fig", targetType:"ingredient", targetId:"yogabar-breakfast-bar-apricot-fig", label:"1 bar (45 g)", grams:45, isDefault:true, errorBand:0 },
  { id:"p-yogabar-breakfast-bar-dark-chocolate", targetType:"ingredient", targetId:"yogabar-breakfast-bar-dark-chocolate", label:"1 bar (50 g)", grams:50, isDefault:true, errorBand:0 },
  { id:"p-yogabar-breakfast-bar-blueberry-pie", targetType:"ingredient", targetId:"yogabar-breakfast-bar-blueberry-pie", label:"1 bar (45 g)", grams:45, isDefault:true, errorBand:0 },
  { id:"p-amul-kool-protein-vanilla", targetType:"ingredient", targetId:"amul-kool-protein-vanilla", label:"1 bottle (180 ml)", grams:187, isDefault:true, errorBand:0 },
  { id:"p-amul-kool-protein-chocolate", targetType:"ingredient", targetId:"amul-kool-protein-chocolate", label:"1 bottle (180 ml)", grams:187, isDefault:true, errorBand:0 },
  { id:"p-amul-kool-protein-coffee", targetType:"ingredient", targetId:"amul-kool-protein-coffee", label:"1 bottle (180 ml)", grams:187, isDefault:true, errorBand:0 },
  { id:"p-amul-kool-protein-kesar", targetType:"ingredient", targetId:"amul-kool-protein-kesar", label:"1 bottle (180 ml)", grams:187, isDefault:true, errorBand:0 },
  { id:"p-amul-protein-shake-blueberry", targetType:"ingredient", targetId:"amul-protein-shake-blueberry", label:"1 bottle (200 ml)", grams:208, isDefault:true, errorBand:0 },
  { id:"p-amul-protein-lassi", targetType:"ingredient", targetId:"amul-protein-lassi", label:"1 pack (200 ml)", grams:208, isDefault:true, errorBand:0 },
  { id:"p-amul-protein-lassi-rose", targetType:"ingredient", targetId:"amul-protein-lassi-rose", label:"1 pack (200 ml)", grams:208, isDefault:true, errorBand:0 },
  { id:"p-amul-protein-buttermilk", targetType:"ingredient", targetId:"amul-protein-buttermilk", label:"1 pack (200 ml)", grams:208, isDefault:true, errorBand:0 },
  /* pre-gym and 5 PM snacks (2027-01-01) */
  { id:"p-amul-high-protein-milk", targetType:"ingredient", targetId:"amul-high-protein-milk", label:"1 pack (250 ml)", grams:260, isDefault:true, errorBand:0 },
  { id:"p-epigamia-turbo-shake-chocolate", targetType:"ingredient", targetId:"epigamia-turbo-shake-chocolate", label:"1 bottle (250 ml)", grams:260, isDefault:true, errorBand:0 },
  { id:"p-epigamia-turbo-shake-vanilla-caramel", targetType:"ingredient", targetId:"epigamia-turbo-shake-vanilla-caramel", label:"1 bottle (250 ml)", grams:260, isDefault:true, errorBand:0 },
  { id:"p-epigamia-turbo-shake-cookies-cream", targetType:"ingredient", targetId:"epigamia-turbo-shake-cookies-cream", label:"1 bottle (250 ml)", grams:260, isDefault:true, errorBand:0 },
  { id:"p-epigamia-turbo-shake-coffee", targetType:"ingredient", targetId:"epigamia-turbo-shake-coffee", label:"1 bottle (250 ml)", grams:260, isDefault:true, errorBand:0 },
  { id:"p-pintola-rice-cake-salted-1", targetType:"ingredient", targetId:"pintola-rice-cake-salted", label:"1 cake (8 g)", grams:8, isDefault:true, errorBand:10 },
  { id:"p-pintola-rice-cake-salted-3", targetType:"ingredient", targetId:"pintola-rice-cake-salted", label:"3 cakes (24 g)", grams:24, isDefault:false, errorBand:10 },
  { id:"p-pintola-rice-cake-multigrain-1", targetType:"ingredient", targetId:"pintola-rice-cake-multigrain", label:"1 cake (8 g)", grams:8, isDefault:true, errorBand:10 },
  { id:"p-pintola-rice-cake-multigrain-3", targetType:"ingredient", targetId:"pintola-rice-cake-multigrain", label:"3 cakes (24 g)", grams:24, isDefault:false, errorBand:10 },
  { id:"p-makhana-plain-handful", targetType:"ingredient", targetId:"makhana-plain", label:"1 handful (10 g)", grams:10, isDefault:false, errorBand:25 },
  { id:"p-makhana-plain-bowl", targetType:"ingredient", targetId:"makhana-plain", label:"1 small bowl (20 g)", grams:20, isDefault:false, errorBand:25 },
  { id:"p-makhana-plain-30", targetType:"ingredient", targetId:"makhana-plain", label:"1 big bowl (30 g)", grams:30, isDefault:true, errorBand:25 },
  { id:"p-curd-katori",targetType:"ingredient", targetId:"curd",          label:"1 katori (150 ml)", grams:156, errorBand:25 },
  /* Aloo paratha sizes — medium is the recipe's own (p-paratha-aloo, 117 g).
     Same thickness, so weight follows the area: 15 / 18 / 22 cm across. */
  { id:"p-paratha-aloo-small", targetType:"recipe", targetId:"paratha-aloo", label:"1 small paratha",  grams:80,  errorBand:25 },
  { id:"p-paratha-aloo-large", targetType:"recipe", targetId:"paratha-aloo", label:"1 large paratha",  grams:175, errorBand:50 },
  { id:"p-bread",      targetType:"ingredient", targetId:"white-bread",   label:"1 slice",      grams:25,  isDefault:true, errorBand:13 },
  { id:"p-cheese-slice",targetType:"ingredient",targetId:"cheese-slice",  label:"1 slice",      grams:20,  isDefault:true, errorBand:4 },
  { id:"p-mayo",       targetType:"ingredient", targetId:"mayo-eggless",  label:"1 tbsp",       grams:15,  isDefault:true, errorBand:27 },
  { id:"p-bun",        targetType:"ingredient", targetId:"burger-bun",    label:"1 bun",        grams:50,  isDefault:true, errorBand:14 },
  { id:"p-pani-puri-plate", targetType:"recipe", targetId:"pani-puri",    label:"1 plate (6 puris)", grams:170, errorBand:30 },
  { id:"p-milk-cup",   targetType:"ingredient", targetId:"toned-milk",    label:"1 glass (200 ml)", grams:206, isDefault:true, errorBand:12 },

  /* household fallbacks — for when you can't weigh. Flagged `guess` at log time. */
  { id:"p-katori",     targetType:"ingredient", targetId:"__generic",     label:"1 katori",     grams:145, errorBand:40 },
  { id:"p-vati-rice",  targetType:"ingredient", targetId:"__generic",     label:"1 vati rice",  grams:120, errorBand:35 },
  ...FRUIT_PORTIONS,
];

/* Restaurant & outside food — `guess` recipes, deliberately over-estimated
 * by 15%. At once a week, ±30% on ~800 kcal is ~±34 kcal/day.
 * Log them anyway: a missing meal corrupts adaptive TDEE far worse than a
 * wrong one, because the app blames your metabolism instead of the biryani. */
export type SeedOutside = {
  id: string; name: string; grams: number;
  kcal: number; protein: number; carbs: number; fat: number;
  meals: ("breakfast"|"lunch"|"dinner"|"snack")[];
};

export const OUTSIDE: SeedOutside[] = [
  { id:"out-shawarma-salad", name:"King Shawarma — chicken grilled salad", grams:350, kcal:450, protein:38, carbs:22, fat:24, meals:["lunch","dinner"] },
  { id:"out-biryani-life",   name:"Biryani Life — chicken biryani, regular", grams:500, kcal:850, protein:35, carbs:95, fat:35, meals:["lunch","dinner"] },
  { id:"out-kfc",            name:"KFC — 2 pc Hot & Crispy",               grams:220, kcal:570, protein:32, carbs:30, fat:36, meals:["lunch","dinner","snack"] },
  { id:"out-pizza",          name:"Pizza — 3 slices, medium",              grams:270, kcal:750, protein:30, carbs:88, fat:30, meals:["lunch","dinner"] },
  { id:"out-burger",         name:"Burger",                                grams:200, kcal:500, protein:22, carbs:52, fat:23, meals:["lunch","dinner","snack"] },
  { id:"out-hotel-veg",      name:"Hotel meal — veg",                      grams:500, kcal:700, protein:20, carbs:90, fat:28, meals:["lunch","dinner"] },
  { id:"out-hotel-nonveg",   name:"Hotel meal — non-veg",                  grams:500, kcal:850, protein:38, carbs:80, fat:40, meals:["lunch","dinner"] },
  { id:"out-icecream",       name:"Ice cream",                             grams:100, kcal:210, protein:4,  carbs:24, fat:11, meals:["snack"] },
];
