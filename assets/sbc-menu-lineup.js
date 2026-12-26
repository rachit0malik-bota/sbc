/**
 * Section-B Coffee (SBC) — 29-Drink Studio Arc & Espresso Lineup Engine
 * - Default Mode: Espresso Lineup (Dark Roasted #2D150D Espresso Depth Stage)
 * - Strictly Drinks Only: 29 real transparent SBC beverage cutouts (zero mismatched labels)
 *   spanning Signature Cold Coffee, Iced Espresso, Hot Slow Bar, Matcha, Ice Tea, Shakes & Coolers
 * - Single-source-of-truth: exposes window.SBC_LINEUP_DRINKS for /tv Cafe Display showcase
 */

const SBC_LINEUP_DRINKS = [
  {
    id: 'biscoff',
    category: 'Signatures',
    chapter: 'CHAPTER 01 · COLD BREW TOPPERS',
    name: 'Biscoff Cold Coffee',
    subtitle: 'Slow-dripped Western Ghats Arabica crowned with crushed Lotus speculoos & caramel drizzle.',
    origin: 'Baba Budangiri · 1,350M Shade',
    process: '18-Hr Slow Cold Immersion',
    roast: '204°C Medium · Speculoos Caramel',
    pairing: 'Pair with Speculoos Crumb Notes',
    deskNote: '"Desk 14 #1 signature: Lotus crumble & caramelized ribbons hugging chilled glass."',
    notes: ['Caramel Toffee', 'Lotus Speculoos', 'Velvet Cream'],
    backRows: [
      { title: '01 · SINGLE ORIGIN', detail: 'Baba Budangiri shade-grown Arabica, washed & slow-cured' },
      { title: '02 · 18-HR STEEP', detail: 'Cold-filtered extraction with zero bitter phenolic bite' },
      { title: '03 · REAL SPECULOOS', detail: 'Crushed Belgian Lotus crumble & caramel ribbon' },
    ],
    cutout: 'assets/sbc-cup-cutout.png',
    accentColor: '#C87D32',
    glowTint: 'rgba(200, 125, 50, 0.34)',
  },
  {
    id: 'spanish_hot',
    category: 'Hot Slow Bar',
    chapter: 'CHAPTER 02 · SIGNATURE SPANISH LATTE',
    name: 'Spanish Velvet Latte',
    subtitle: 'Twin tight ristretto shots folded cleanly into glossy Spanish condensed milk microfoam.',
    origin: 'Chikmagalur Blend · Double Ristretto',
    process: '9.2-Bar Velvet Steam @ 60°C',
    roast: '204°C Espresso · Dulce de Leche',
    pairing: 'Slow Bar Espresso Spec',
    deskNote: '"Poured sweet & satin-smooth in our custom Section-B emerald stoneware cup."',
    notes: ['Dulce de Leche', 'Velvet Microfoam', 'Emerald Stoneware'],
    backRows: [
      { title: '01 · DOUBLE RISTRETTO', detail: 'Twin 19g pulls dialled sweet & syrupy at 9.2 bars' },
      { title: '02 · SPANISH SILK', detail: 'Slow-reduced milk sweetness folded with 60°C microfoam' },
      { title: '03 · STONEWARE POUR', detail: 'Poured fresh per order at Indirapuram & Rajendra Nagar' },
    ],
    cutout: 'assets/menu-cutouts/hot-spanish-latte.png',
    accentColor: '#D08C4A',
    glowTint: 'rgba(208, 140, 74, 0.32)',
  },
  {
    id: 'cranberry',
    category: 'Iced Espresso',
    chapter: 'CHAPTER 03 · ICED ESPRESSO FRUIT',
    name: 'Cranberry Espresso',
    subtitle: 'Chilled crimson berry reduction layered cleanly beneath citrus-washed high-grown espresso.',
    origin: 'Kudremukh Estate · High Washed',
    process: 'Flash-Chilled Over Ruby Ice',
    roast: 'Light-Medium · Bright Berry Lift',
    pairing: 'Sparkling Berry Finish',
    deskNote: '"Vibrant crimson fruit reduction waking up crisp floral espresso over clear ice."',
    notes: ['Crimson Berry', 'Bergamot Peel', 'Translucent Chill'],
    backRows: [
      { title: '01 · HIGH-GROWN LOT', detail: 'Kudremukh mountain Arabica washed for jasmine clarity' },
      { title: '02 · RUBY REDUCTION', detail: 'Pressed tart berry layer cold-suspended beneath coffee' },
      { title: '03 · ZERO ARTIFICIAL', detail: 'Pure fruit tartness & bright citrus-espresso balance' },
    ],
    cutout: 'assets/menu-cutouts/berry-espresso.png',
    accentColor: '#C93A5C',
    glowTint: 'rgba(201, 58, 92, 0.32)',
  },
  {
    id: 'iced_spanish',
    category: 'Signatures',
    chapter: 'CHAPTER 04 · LAYERED ICED LATTE',
    name: 'Iced Spanish Latte',
    subtitle: 'Silky condensed milk layered cold over crystal ice beneath fresh double house espresso.',
    origin: 'Chikmagalur & Coorg Reserve',
    process: 'Two-Tone Espresso Float',
    roast: '204°C Medium · Sweet Crema',
    pairing: 'All-Day Sanctuary Staple',
    deskNote: '"Crisp chilled milk & golden crema cascading softly in every clear glass."',
    notes: ['Condensed Milk', 'Layered Espresso', 'Silk Crema'],
    backRows: [
      { title: '01 · ESTATE RESERVE', detail: 'Chikmagalur & Coorg house blend roasted daily to 204°C' },
      { title: '02 · TWO-TONE POUR', detail: 'Fresh double shot floating over cold sweetened milk' },
      { title: '03 · VELVET BALANCE', detail: 'Bold espresso softened naturally without heavy syrup' },
    ],
    cutout: 'assets/menu-cutouts/iced-latte.png',
    accentColor: '#C98952',
    glowTint: 'rgba(201, 137, 82, 0.34)',
  },
  {
    id: 'caramel',
    category: 'Cold Coffee',
    chapter: 'CHAPTER 05 · SPECIALITY COLD COFFEE',
    name: 'Salted Caramel Cold Coffee',
    subtitle: 'House salted caramel ribbons swirling smoothly through creamy chilled espresso blend.',
    origin: 'Chikmagalur & Coorg Reserve',
    process: 'Twin Extraction Swirl Over Ice',
    roast: 'Medium-Dark · Molasses Caramel',
    pairing: 'All-Day Sanctuary Staple',
    deskNote: '"Thick golden caramel ribbons coat clear chilled SBC glass from rim to base."',
    notes: ['Salted Caramel', 'Thick Swirl', 'Ice Cold'],
    backRows: [
      { title: '01 · ESTATE RESERVE', detail: 'Chikmagalur & Coorg house blend roasted daily to 204°C' },
      { title: '02 · CARAMEL RIBBONS', detail: 'Hand-spun salted caramel tracing every chilled cup wall' },
      { title: '03 · VELVET BALANCE', detail: 'Bold espresso balanced with buttery toasted caramel' },
    ],
    cutout: 'assets/menu-cutouts/caramel-cold-coffee.png',
    accentColor: '#C68041',
    glowTint: 'rgba(198, 128, 65, 0.34)',
  },
  {
    id: 'vietnamese',
    category: 'Iced Espresso',
    chapter: 'CHAPTER 06 · ICED PHIN & BREW',
    name: 'Vietnamese Cold Brew',
    subtitle: 'Deep bittersweet cacao-roast coffee layered dramatically over chilled condensed milk.',
    origin: 'Dark Italian-Roast Micro-Lot',
    process: 'Slow Gravity Drip Over Ice',
    roast: 'Deep Dark · Bittersweet Cacao',
    pairing: 'Late-Evening Focus Brew',
    deskNote: '"Rich bittersweet cacao meeting silky sweet condensed milk over crystal ice."',
    notes: ['Phin Concentrate', 'Dark Cacao', 'Sweetened Layer'],
    backRows: [
      { title: '01 · DARK MICRO-LOT', detail: 'Slow-roasted cacao-forward beans calibrated for ice' },
      { title: '02 · GRAVITY DRIP', detail: 'Slow concentrated brew preserving intense syrupy body' },
      { title: '03 · LAYERED POUR', detail: 'Condensed base swirling up through dark roasted coffee' },
    ],
    cutout: 'assets/menu-cutouts/vietnamese-cold-brew.png',
    accentColor: '#8B4920',
    glowTint: 'rgba(155, 86, 40, 0.34)',
  },
  {
    id: 'matcha',
    category: 'Matcha Bar',
    chapter: 'CHAPTER 07 · CEREMONIAL UJI WHISK',
    name: 'Uji Matcha Cloud Latte',
    subtitle: 'Stone-ground emerald Kyoto tea hand-whisked cold into sweet cloud milk over ice.',
    origin: 'Uji Kyoto Cultivar · Shade Grown',
    process: 'Bamboo Chasen Cold Whisk',
    roast: 'Ceremonial Leaf · Botanical Umami',
    pairing: 'Calm Natural L-Theanine',
    deskNote: '"Vibrant Uji green tea whisked silky cold — sweet umami with zero grassy bitterness."',
    notes: ['Uji Shade Leaf', 'Botanical Umami', 'Cold Whip'],
    backRows: [
      { title: '01 · KYOTO SHADE LEAF', detail: 'First-harvest Uji tencha stone-milled to emerald silk' },
      { title: '02 · CHASEN WHISKED', detail: 'Bamboo-whisked cold suspension locking in sweet aroma' },
      { title: '03 · VANILLA CLOUD', detail: 'Velvety cold milk balance with clean green tea finish' },
    ],
    cutout: 'assets/menu-cutouts/classic-matcha.png',
    accentColor: '#2E7D4F',
    glowTint: 'rgba(46, 125, 79, 0.34)',
  },
  {
    id: 'espresso_tonic',
    category: 'Iced Espresso',
    chapter: 'CHAPTER 08 · ESPRESSO TONIC BAR',
    name: 'Espresso Tonic',
    subtitle: 'Sparkling chilled botanical quinine tonic crowned cleanly with floating dark crema espresso.',
    origin: 'Ratnagiri Estate · High Washed',
    process: 'Sparkling Precision Pour Over Ice',
    roast: 'Light Nordic · Bergamot & Tonic',
    pairing: 'Afternoon Citrus Refresh',
    deskNote: '"Golden effervescent bubbles cascading right beneath crisp washed single-origin espresso."',
    notes: ['Sparkling Tonic', 'Floral Clarity', 'Effervescent'],
    backRows: [
      { title: '01 · RATNAGIRI LOT', detail: 'High-grown light roast bursting with bergamot aroma' },
      { title: '02 · SPARKLING POUR', detail: 'Poured gently over effervescent tonic & crystal ice' },
      { title: '03 · CLEAN FINISH', detail: 'Crisp botanical lift with bright sparkling crema' },
    ],
    cutout: 'assets/menu-cutouts/tonic-americano.png',
    accentColor: '#B5471C',
    glowTint: 'rgba(181, 71, 28, 0.30)',
  },
  {
    id: 'v60_pourover',
    category: 'Hot Slow Bar',
    chapter: 'CHAPTER 09 · MANUAL SLOW BAR',
    name: 'V60 Estate Pour-Over',
    subtitle: 'Precision gooseneck extraction bloomed to order for luminous tea-like estate clarity.',
    origin: 'Ratnagiri Single Estate · 1,450M',
    process: '3-Stage Hario V60 Bloom @ 93°C',
    roast: 'Light Nordic · Jasmine & Stonefruit',
    pairing: 'Pure Black Filter Craft',
    deskNote: '"Weighed to the gram and poured in slow concentric spirals right at the bar."',
    notes: ['Hario V60', 'Floral Clarity', 'Zero Milk'],
    backRows: [
      { title: '01 · SINGLE ESTATE', detail: 'High-elevation micro-lot roasted light for crisp aroma' },
      { title: '02 · 3-STAGE BLOOM', detail: 'Precision gooseneck pour unlocking bright stonefruit notes' },
      { title: '03 · LIVE SCALE', detail: 'Brewed fresh to exact ratio at our slow bar counter' },
    ],
    cutout: 'assets/menu-cutouts/v60-pourover.png',
    accentColor: '#C48A47',
    glowTint: 'rgba(196, 138, 71, 0.32)',
  },
  {
    id: 'flatwhite',
    category: 'Hot Slow Bar',
    chapter: 'CHAPTER 10 · HOT SLOW BAR',
    name: 'Classic Velvet Flat White',
    subtitle: 'Twin tight ristretto shots folded cleanly into glossy 60°C microfoam in emerald stoneware.',
    origin: 'Baba Budangiri Single Origin',
    process: 'Twin Naked Portafilter Shots',
    roast: '204°C Omni · Dark Cacao & Macadamia',
    pairing: 'Roaster Benchmarks',
    deskNote: '"Pure liquid satin poured cleanly with fine rosetta silk in Section-B stoneware."',
    notes: ['Dark Cacao', 'Toasted Macadamia', 'Rosetta Silk'],
    backRows: [
      { title: '01 · BABA BUDANGIRI', detail: 'Omni-roasted single origin via naked portafilter' },
      { title: '02 · 60°C MICROFOAM', detail: 'Silky wet gloss milk integrated evenly through crema' },
      { title: '03 · STONEWARE VESSEL', detail: 'Crafted hot to order in signature dark ceramic cup' },
    ],
    cutout: 'assets/menu-cutouts/flat-white.png',
    accentColor: '#9C5C32',
    glowTint: 'rgba(156, 92, 50, 0.30)',
  },
  {
    id: 'hotmocha',
    category: 'Hot Slow Bar',
    chapter: 'CHAPTER 11 · HOT SLOW BAR',
    name: 'Belgian Dark Hot Mocha',
    subtitle: 'Single-origin espresso melted into bittersweet dark cocoa & silky steamed stoneware foam.',
    origin: 'Chikmagalur & Belgian Cocoa',
    process: 'Emulsified Espresso Ganache',
    roast: 'Medium-Dark · Velvet Cocoa',
    pairing: 'Winter Evening Classic',
    deskNote: '"Steaming emerald stoneware dusted generously with rich bittersweet cacao."',
    notes: ['Belgian Cocoa', 'Steamed Silk', 'Winter Warmth'],
    backRows: [
      { title: '01 · DARK GANACHE', detail: 'Real melted bittersweet cocoa — never instant powder' },
      { title: '02 · DOUBLE SHOT', detail: 'Balanced roasted coffee anchoring deep chocolate body' },
      { title: '03 · DUSTED CROWN', detail: 'Finished with fine cocoa over glossy tulip microfoam' },
    ],
    cutout: 'assets/menu-cutouts/hot-mocha.png',
    accentColor: '#7A3E24',
    glowTint: 'rgba(122, 62, 36, 0.34)',
  },
  {
    id: 'nutellacold',
    chapter: 'CHAPTER 07 / 25 · SPECIALITY COLD COFFEE',
    name: 'Nutella Cold Coffee',
    subtitle: 'Rich toasted hazelnut-cocoa spread blended ice-cold into bold house espresso.',
    origin: 'Chikmagalur Roast Reserve',
    process: 'High-Shear Creamy Emulsion',
    roast: '204°C Medium · Roasted Hazelnut',
    pairing: 'Chocolate Drizzle Glass',
    deskNote: '"Swirled generously inside frosted crystal cups with authentic chocolate-hazelnut warmth."',
    notes: ['Chocolate Hazelnut', 'Thick Swirl', 'Ice Cold'],
    backRows: [
      { title: '01 · ESTATE BASE', detail: 'Double espresso calibrated to cut rich hazelnut cocoa' },
      { title: '02 · NUTELLA RIBBON', detail: 'Thick chocolate-hazelnut glaze folded onto the glass' },
      { title: '03 · VELVET FINISH', detail: 'Zero powdery residue — pure creamy dessert coffee' },
    ],
    cutout: 'assets/menu-cutouts/nutella-cold-coffee.png',
    accentColor: '#783C1E',
    glowTint: 'rgba(152, 82, 42, 0.34)',
  },
  {
    id: 'tiramisu',
    chapter: 'CHAPTER 07 / 25 · SPECIALITY COLD COFFEE',
    name: 'Tiramisu Cold Brew',
    subtitle: 'Velvety mascarpone notes & dark cocoa dusted cleanly over signature blended espresso.',
    origin: 'Chikmagalur & Coorg Blend',
    process: 'Chilled Dessert Emulsion',
    roast: 'Medium-Dark · Savoiardi Cacao',
    pairing: 'Dessert In A Glass',
    deskNote: '"Like chilled Italian tiramisu topped fresh with bittersweet chocolate crema."',
    notes: ['Mascarpone Silk', 'Dark Cocoa', 'Creamy Espresso'],
    backRows: [
      { title: '01 · ITALIAN PROFILE', detail: 'Rich cocoa-forward roast tailored for sweet cream' },
      { title: '02 · MASCARPONE VELVET', detail: 'Smooth dessert emulsion without overwhelming the shot' },
      { title: '03 · COCOA RIBBONS', detail: 'Dusted dark cacao swirling down chilled SBC walls' },
    ],
    cutout: 'assets/menu-cutouts/tiramisu-cold-coffee.png',
    accentColor: '#8E4E27',
    glowTint: 'rgba(162, 92, 48, 0.32)',
  },
  {
    id: 'hazelnut',
    chapter: 'CHAPTER 07 / 25 · SPECIALITY COLD COFFEE',
    name: 'Roasted Hazelnut Cold',
    subtitle: 'Warm nutty toasted hazelnut aromatics blended silky cold with dark house espresso.',
    origin: 'Western Ghats Arabica',
    process: '18-Bar Chilled Blend',
    roast: '204°C Medium · Nutty Praline',
    pairing: 'All-Day Crowd Favorite',
    deskNote: '"Balanced toasted praline warmth with lingering nutty aroma in every icy sip."',
    notes: ['Toasted Hazelnut', 'Praline Velvet', 'House Espresso'],
    backRows: [
      { title: '01 · CHIKMAGALUR BASE', detail: 'Smooth chocolate-nutty single origin extraction' },
      { title: '02 · NUTTY AROMA', detail: 'Golden hazelnut infusion balanced against espresso crema' },
      { title: '03 · CLEAN CHILL', detail: 'Silky light body topped cold with micro-bubbles' },
    ],
    cutout: 'assets/menu-cutouts/hazelnut-cold-coffee.png',
    accentColor: '#B8743B',
    glowTint: 'rgba(184, 116, 59, 0.32)',
  },
  {
    id: 'irishcold',
    chapter: 'CHAPTER 07 / 25 · SPECIALITY COLD COFFEE',
    name: 'Irish Cream Cold Coffee',
    subtitle: 'Non-alcoholic velvet vanilla-oak creaminess layered into dark chilled SBC espresso.',
    origin: 'Coorg High-Grown Lot',
    process: 'Chilled Velvety Blend',
    roast: 'Medium-Dark · Caramel Oak',
    pairing: 'Zero-Proof Irish Classic',
    deskNote: '"Deep aromatic warmth without alcohol — smooth caramel & roasted coffee harmony."',
    notes: ['Irish Velvet', 'Warm Caramel', 'Zero Proof'],
    backRows: [
      { title: '01 · DARK BLEND', detail: 'Full-bodied estate shot holding strong through cold milk' },
      { title: '02 · IRISH VELVET', detail: 'Signature non-alcoholic caramel-cream aromatic fold' },
      { title: '03 · FROSTED FINISH', detail: 'Smooth chilled texture crafted fresh per cup' },
    ],
    cutout: 'assets/menu-cutouts/irish-cold-coffee.png',
    accentColor: '#9E6133',
    glowTint: 'rgba(158, 97, 51, 0.32)',
  },
  {
    id: 'chocochip',
    chapter: 'CHAPTER 07 / 25 · SPECIALITY COLD COFFEE',
    name: 'Choco-Chip Cold Coffee',
    subtitle: 'Dark Belgian chocolate drizzle & crisp cocoa bits folded into frosted house coffee.',
    origin: 'Chikmagalur Estate',
    process: 'Textured Ice Blend',
    roast: 'Dark Cacao · Roasted Bean',
    pairing: 'Texture & Crunch',
    deskNote: '"Rich cocoa crunch & chocolate drizzle lining clear SBC walls."',
    notes: ['Cocoa Crunch', 'Dark Chocolate', 'Frosted Cold'],
    backRows: [
      { title: '01 · ROASTED BEAN', detail: 'Rich bold coffee base preserving natural cacao bite' },
      { title: '02 · CHOCO BITS', detail: 'Dark chocolate texture folded through velvety chilled cream' },
      { title: '03 · GLAZE SWIRL', detail: 'Hand-drizzled dark ganache inside transparent cup' },
    ],
    cutout: 'assets/menu-cutouts/choco-chip-cold-coffee.png',
    accentColor: '#693418',
    glowTint: 'rgba(130, 68, 34, 0.32)',
  },
  {
    id: 'sunrise',
    chapter: 'CHAPTER 05 / 25 · ICED ESPRESSO FRUIT',
    name: 'Citrus Sunrise Americano',
    subtitle: 'Fresh-pressed bright orange citrus gradient floating cleanly beneath fresh double espresso.',
    origin: 'Kudremukh Light Washed',
    process: 'Two-Tone Density Pour',
    roast: 'Light Roast · Valencia Citrus',
    pairing: 'Zero Milk Sunshine',
    deskNote: '"Crisp sunny orange juice topped with rich dark crema — zero added sugar."',
    notes: ['Valencia Zest', 'Zero Milk', 'Bright Layered'],
    backRows: [
      { title: '01 · LIGHT WASHED', detail: 'Floral light roast selected to complement sweet citrus' },
      { title: '02 · CITRUS GRADIENT', detail: 'Two distinct amber & orange layers over mountain ice' },
      { title: '03 · ZERO ADDED', detail: 'Naturally sweet bright orange topped with crisp crema' },
    ],
    cutout: 'assets/menu-cutouts/sunrise-americano.png',
    accentColor: '#DF642B',
    glowTint: 'rgba(223, 100, 43, 0.34)',
  },
  {
    id: 'coconut',
    chapter: 'CHAPTER 05 / 25 · ICED ESPRESSO',
    name: 'Coconut Water Americano',
    subtitle: 'Pure chilled tender coconut water layered crystal-clear beneath double washed espresso.',
    origin: 'Ratnagiri Single Origin',
    process: 'Slow Ice Float',
    roast: 'Medium-Light · Tropical Clean',
    pairing: 'Hydrating Coffee Tonic',
    deskNote: '"Naturally electrolytes-rich chilled coconut water lifted with crisp golden crema."',
    notes: ['Tender Coconut', 'Zero Syrup', 'Ultra Hydrating'],
    backRows: [
      { title: '01 · CLEAN SINGLE ORIGIN', detail: 'Washed floral espresso floating gracefully atop clear chill' },
      { title: '02 · TENDER COCONUT', detail: 'Crisp natural tropical sweetness — never artificial syrups' },
      { title: '03 · TWO-TONE CLARITY', detail: 'crystal translucent refreshment topped with rich crema' },
    ],
    cutout: 'assets/menu-cutouts/coconut-americano.png',
    accentColor: '#D6995C',
    glowTint: 'rgba(214, 153, 92, 0.30)',
  },
  {
    id: 'blueberrylatte',
    chapter: 'CHAPTER 05 / 25 · ICED FRUIT LATTES',
    name: 'Blueberry Iced Latte',
    subtitle: 'Wild blueberry compote swirled beneath creamy chilled milk & double pulled espresso.',
    origin: 'Chikmagalur Reserve',
    process: 'Layered Berry Milk Pull',
    roast: 'Medium Roast · Compote & Cream',
    pairing: 'Fruit-Forward Iced Pour',
    deskNote: '"Rich indigo blueberry reduction blooming cleanly through cold sweet milk & espresso."',
    notes: ['Wild Blueberry', 'Velvet Milk', 'Layered Shot'],
    backRows: [
      { title: '01 · SMOOTH ESPRESSO', detail: 'Balanced roast calibrated to amplify ripe berry notes' },
      { title: '02 · BERRY COMPOTE', detail: 'Real violet-indigo fruit swirl settled at crystal base' },
      { title: '03 · CREAMY LIFT', detail: 'Chilled poured milk binding tart berry & warm coffee' },
    ],
    cutout: 'assets/menu-cutouts/blueberry-iced-latte.png',
    accentColor: '#7A428D',
    glowTint: 'rgba(138, 76, 158, 0.32)',
  },
  {
    id: 'mangolatte',
    chapter: 'CHAPTER 05 / 25 · ICED FRUIT LATTES',
    name: 'Mango Iced Latte',
    subtitle: 'Alphonso-style tropical mango nectar layered cleanly below cold milk & espresso.',
    origin: 'Baba Budangiri Reserve',
    process: 'Tropical Tri-Layer Pour',
    roast: 'Medium Roast · Juicy Mango',
    pairing: 'Summer Signature Cup',
    deskNote: '"Lush golden mango puree crowned with silky milk & aromatic dark espresso over ice."',
    notes: ['Golden Mango', 'Tri-Layer Pour', 'Tropical'],
    backRows: [
      { title: '01 · HOUSE ESPRESSO', detail: 'Clean medium pull gliding gently over creamy cold milk' },
      { title: '02 · GOLDEN NECTAR', detail: 'Rich sun-ripened mango puree glowing at the glass base' },
      { title: '03 · SILKY BLEND', detail: 'Tropical brightness balanced cleanly against roasted coffee' },
    ],
    cutout: 'assets/menu-cutouts/mango-iced-latte.png',
    accentColor: '#E59A2B',
    glowTint: 'rgba(229, 154, 43, 0.34)',
  },
  {
    id: 'strawmatcha',
    chapter: 'CHAPTER 11 / 25 · CEREMONIAL UJI WHISK',
    name: 'Strawberry Matcha',
    subtitle: 'Sweet ruby strawberry puree beneath chilled oat-milk clouds & whisked Kyoto matcha.',
    origin: 'Uji Kyoto Tencha',
    process: 'Bamboo Whisk Over Berry Base',
    roast: 'First Harvest Emerald + Ruby',
    pairing: 'No-Coffee Craft Favorite',
    deskNote: '"Two iconic vibrant layers — crushed ruby berries & velvety whisked emerald green tea."',
    notes: ['Crushed Strawberry', 'Uji Emerald', 'Zero Coffee'],
    backRows: [
      { title: '01 · KYOTO EMERALD', detail: 'Stone-milled Japanese matcha hand-whisked fresh to order' },
      { title: '02 · STRAWBERRY BASE', detail: 'Real bright crimson fruit compote sweetening gently' },
      { title: '03 · CRYSTAL ICE', detail: 'Layered visually for clean sips from straw or rim' },
    ],
    cutout: 'assets/menu-cutouts/strawberry-matcha.png',
    accentColor: '#C84862',
    glowTint: 'rgba(200, 72, 98, 0.32)',
  },
  {
    id: 'bluematcha',
    chapter: 'CHAPTER 11 / 25 · CEREMONIAL UJI WHISK',
    name: 'Blueberry Matcha',
    subtitle: 'Delicate stone-milled Uji green tea suspended above chilled wild blueberry cream.',
    origin: 'Uji Kyoto Cultivar',
    process: 'Cold Chasen Whisk Layer',
    roast: 'Botanical Umami & Berry',
    pairing: 'Clean Botanical Lift',
    deskNote: '"Deep indigo blueberry fruit notes meeting earthy ceremonial Kyoto green tea."',
    notes: ['Wild Blueberry', 'Stone-Milled Tea', 'Silky Cold'],
    backRows: [
      { title: '01 · CEREMONIAL LEAF', detail: 'Shade-grown Uji tencha whisked cold with silky cream' },
      { title: '02 · BLUEBERRY LAYER', detail: 'Velvety purple compote anchoring botanical tea sweetness' },
      { title: '03 · ANTIOXIDANT LIFT', detail: 'Calm steady energy cleanly layered over clear cubes' },
    ],
    cutout: 'assets/menu-cutouts/blueberry-matcha.png',
    accentColor: '#5B6E3E',
    glowTint: 'rgba(91, 140, 82, 0.32)',
  },
  {
    id: 'peachtea',
    chapter: 'CHAPTER 12 / 25 · BOTANICAL ICE TEAS',
    name: 'Peach Ice Tea',
    subtitle: 'Sun-ripened orchard peach essence steeped cleanly into brisk cold amber brew.',
    origin: 'Cold-Steeped Highland Tea',
    process: 'Cold Botanical Infusion',
    roast: 'Crisp Amber & Orchard Peach',
    pairing: 'Refreshing Sun-Drenched Sip',
    deskNote: '"Sparkling condensation beads outside crisp golden orchard peach ice tea."',
    notes: ['Orchard Peach', 'Cold Steeped', 'Ultra Crisp'],
    backRows: [
      { title: '01 · COLD-STEEPED LEAF', detail: 'Never boiled bitter — slow cold-steeped amber tea' },
      { title: '02 · RIPE PEACH', detail: 'Fragrant orchard peach warmth balanced on crystal ice' },
      { title: '03 · LIGHT FINISH', detail: 'Crisp thirsty afternoon refresher crafted fresh' },
    ],
    cutout: 'assets/menu-cutouts/peach-ice-tea.png',
    accentColor: '#DB793A',
    glowTint: 'rgba(219, 121, 58, 0.32)',
  },
  {
    id: 'lemontea',
    chapter: 'CHAPTER 12 / 25 · BOTANICAL ICE TEAS',
    name: 'Classic Lemon Ice Tea',
    subtitle: 'Zesty cold-pressed lime & amber brewed tea served bright and crystal clear over ice.',
    origin: 'Single-Estate Whole Leaf',
    process: 'Chilled Citrus Infusion',
    roast: 'Bright Citrus & Crisp Tannin',
    pairing: 'All-Day Thirst Quencher',
    deskNote: '"Sharp bright lemon oils shimmering inside frosted chilled glassware."',
    notes: ['Fresh Lime Zest', 'Zero Bitterness', 'Crystal Chill'],
    backRows: [
      { title: '01 · WHOLE LEAF BREW', detail: 'Delicately steeped amber tea preserving bright clarity' },
      { title: '02 · FRESH PRESSED', detail: 'Real lemon juice & zest brightening every cold sip' },
      { title: '03 · PURE REFRESHMENT', detail: 'Clean crisp finish on deep mountain ice cubes' },
    ],
    cutout: 'assets/menu-cutouts/lemon-ice-tea.png',
    accentColor: '#D49E2A',
    glowTint: 'rgba(212, 158, 42, 0.32)',
  },
  {
    id: 'kunafa',
    category: 'Artisan Shakes',
    chapter: 'CHAPTER 25 · ARTISAN SHAKES',
    name: 'Dubai Kunafa Shake',
    subtitle: 'Roasted pistachio cream, crisp golden kataifi pastry crunch & caramel ribbon blend.',
    origin: 'Roasted Pistachio & Kataifi',
    process: 'Luxury Chilled Thick Shake',
    roast: 'Nutty Pistachio · Golden Crunch',
    pairing: 'House Dessert Cup',
    deskNote: '"Crown-topped with toasted crispy kunafa shreds & creamy pistachio velvet."',
    notes: ['Pistachio Cream', 'Toasted Kataifi', 'Caramel Drizzle'],
    backRows: [
      { title: '01 · PISTACHIO PASTE', detail: 'Rich roasted pistachio cream folded through thick milk' },
      { title: '02 · KATAIFI CRUNCH', detail: 'Crisp butter-toasted golden kunafa strands on top' },
      { title: '03 · INDULGENT POUR', detail: 'Served cold in signature frosted SBC crystal glass' },
    ],
    cutout: 'assets/menu-cutouts/dubai-kunafa-shake.png',
    accentColor: '#B5893C',
    glowTint: 'rgba(181, 137, 60, 0.32)',
  },
  {
    id: 'biscoffshake',
    category: 'Artisan Shakes',
    chapter: 'CHAPTER 26 · ARTISAN SHAKES',
    name: 'Lotus Biscoff Shake',
    subtitle: 'Thick whipped caramel biscuit shake swirled deep with speculoos crumble & cream.',
    origin: 'Belgian Speculoos Blend',
    process: 'Chilled Dessert Emulsion',
    roast: 'Caramel Biscuit · Velvet Thick',
    pairing: 'Indulgent Sweet Pour',
    deskNote: '"Crowned high with crushed caramelized Lotus biscuit ribbons."',
    notes: ['Lotus Crumble', 'Thick Velvet', 'Caramel Swirl'],
    backRows: [
      { title: '01 · REAL SPECULOOS', detail: 'Authentic caramelized biscuit butter blended thick & cold' },
      { title: '02 · CARAMEL GLAZE', detail: 'Hand-spun caramel walls wrapping frosty cream' },
      { title: '03 · CRUMB CROWN', detail: 'Topped generously with crisp toasted biscuit crumble' },
    ],
    cutout: 'assets/menu-cutouts/biscoff-shake.png',
    accentColor: '#C4793A',
    glowTint: 'rgba(196, 121, 58, 0.34)',
  },
  {
    id: 'mojito',
    category: 'Sparkling Coolers',
    chapter: 'CHAPTER 27 · SPARKLING MOCKTAILS',
    name: 'Fresh Mint Virgin Mojito',
    subtitle: 'Hand-muddled garden mint leaves, fresh lime wedges & crisp sparkling fizz on crushed ice.',
    origin: 'Garden Mint & Key Lime',
    process: 'Muddled Highball Sparkle',
    roast: 'Crisp Citrus · Zero Proof',
    pairing: 'Ultra Cooling Sip',
    deskNote: '"Crystal-clear fizz alive with fragrant bruised mint & bright lime wheels."',
    notes: ['Fresh Mint', 'Key Lime', 'Crisp Fizz'],
    backRows: [
      { title: '01 · FRESH MUDDLED', detail: 'Garden mint leaves bruised gently for bright aromatic oils' },
      { title: '02 · CITRUS LIME', detail: 'Fresh-cut lime wedges pressed directly over crystal ice' },
      { title: '03 · FINE SPARKLE', detail: 'Effervescent sparkling pour finishing clean & cool' },
    ],
    cutout: 'assets/menu-cutouts/virgin-mojito.png',
    accentColor: '#5DA646',
    glowTint: 'rgba(93, 166, 70, 0.34)',
  },
  {
    id: 'yuzu',
    category: 'Sparkling Coolers',
    chapter: 'CHAPTER 28 · SPARKLING MOCKTAILS',
    name: 'Yuzu Sparkling Cooler',
    subtitle: 'Aromatic Japanese yuzu citrus muddled crisp with fresh mint leaves & sparkling fizz.',
    origin: 'Yuzu Citrus & Garden Mint',
    process: 'Sparkling Highball Fizz',
    roast: 'Bright Citrus · Garden Fresh',
    pairing: 'Zero-Proof Sparkler',
    deskNote: '"Effervescent golden fizz studded with muddled mint leaves & sparkling yuzu tang."',
    notes: ['Japanese Yuzu', 'Fresh Mint', 'Fine Sparkle'],
    backRows: [
      { title: '01 · YUZU CITRUS', detail: 'Bright aromatic yuzu peel & tart juice base' },
      { title: '02 · FINE SPARKLE', detail: 'Crisp sparkling effervescence dancing over crushed ice' },
      { title: '03 · GARDEN MINT', detail: 'Fresh bruised mint leaves infusing every cool sip' },
    ],
    cutout: 'assets/menu-cutouts/yuzu-cooler.png',
    accentColor: '#D6A428',
    glowTint: 'rgba(214, 164, 40, 0.32)',
  },
  {
    id: 'guava',
    category: 'Sparkling Coolers',
    chapter: 'CHAPTER 29 · SPARKLING MOCKTAILS',
    name: 'Chilli Guava Cooler',
    subtitle: 'Pink Himalayan-spiced ruby guava juice chilled crisp over sparkling soda & lime.',
    origin: 'Pink Orchard Guava',
    process: 'Spiced Sparkling Mix',
    roast: 'Tangy Sweet & Bird-Eye Kick',
    pairing: 'Bold Street Craft Drink',
    deskNote: '"Sweet pink guava nectar kicked awake with mild chilli rim warmth & crisp chill."',
    notes: ['Pink Guava', 'Warm Spice', 'Sparkling Chill'],
    backRows: [
      { title: '01 · PINK GUAVA', detail: 'Luscious ripe pink guava puree poured cold over ice' },
      { title: '02 · SPICE TANG', detail: 'Delicate spiced masala & crisp lime zing per sip' },
      { title: '03 · SPARKLING FINISH', detail: 'Light clean carbonation refreshing every palate' },
    ],
    cutout: 'assets/menu-cutouts/chilli-guava.png',
    accentColor: '#D95459',
    glowTint: 'rgba(217, 84, 89, 0.32)',
  },
];

window.SBC_LINEUP_DRINKS = SBC_LINEUP_DRINKS;

const INSTANCE_TILTS = [4.5, -5.5, 3.8, -4.8, 5.2, -3.8, 4.4, -5.0, 4.0, -4.6, 5.2, -3.5, 4.8, -5.2, 3.8, -4.5, 4.2, -4.9, 5.0, -3.9, 4.5, -5.1, 3.6, -4.4, 4.7, -4.1, 3.9, -5.3, 4.2];

class SbcDepthShowcase25D {
  constructor() {
    this.stage = document.getElementById('sbcMenuStage');
    this.canvas = document.getElementById('sbcLineupCanvas');
    this.cupsLayer = document.getElementById('sbcDepthCupsLayer');
    if (!this.stage || !this.canvas || !this.cupsLayer) return;

    this.drinks = SBC_LINEUP_DRINKS;
    this.totalDrinks = this.drinks.length; // 29 unique beverages — drinks only!

    // Set Espresso Lineup as DEFAULT landing showcase
    this.mode = 'lineup';
    this.heroIdx = 0;
    this.activeCraftRow = 0;

    // Critically-damped spring shared across Carousel & Lineup focus index!
    this.carPos = 0;
    this.carTarget = 0;
    this.carVel = 0;

    this.wCraft = 0;
    this.wLineup = 1;

    // Pointer parallax targets (-1..+1)
    this.pxTarget = 0;
    this.pyTarget = 0;
    this.pxCurr = 0;
    this.pyCurr = 0;

    // Drag & Throw inertia
    this.isDragging = false;
    this.dragMoved = false;
    this.dragStartX = 0;
    this.dragLastX = 0;
    this.dragLastTime = 0;
    this.throwVel = 0;

    this.isPaused = false;
    this.elapsed = 0;
    this.lastIdleRender = 0;
    this.stageWidth = this.canvas.clientWidth || window.innerWidth;
    this.stageRect = this.canvas.getBoundingClientRect();
    this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const refreshStageMetrics = () => {
      this.stageWidth = this.canvas.clientWidth || window.innerWidth;
      this.stageRect = this.canvas.getBoundingClientRect();
    };
    window.addEventListener('resize', refreshStageMetrics, { passive: true });
    if ('ResizeObserver' in window) {
      this.resizeObserver = new ResizeObserver(refreshStageMetrics);
      this.resizeObserver.observe(this.canvas);
    }

    this.buildCupNodes();
    this.bindUIControls();
    this.applyDrinkUI(0, 1, true);

    if ('IntersectionObserver' in window) {
      this.observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            this.isPaused = !entry.isIntersecting || document.hidden;
            window._sbcMenuStageActive = !this.isPaused;
          });
        },
        { rootMargin: '120px 0px', threshold: 0.01 }
      );
      this.observer.observe(this.stage);
    }

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.tick(t));
  }

  buildCupNodes() {
    this.cupsLayer.innerHTML = '';
    this.items = [];

    for (let i = 0; i < this.totalDrinks; i++) {
      const d = this.drinks[i];
      const node = document.createElement('div');
      node.className = 'sbc-25d-cup';
      node.setAttribute('data-pool-idx', String(i));
      node.innerHTML = `
        <div class="sbc-25d-card">
          <div class="sbc-25d-face">
            <img src="${d.cutout}" alt="${d.name}" loading="${i < 4 ? 'eager' : 'lazy'}" decoding="async" draggable="false">
            <div class="sbc-25d-contact-shadow"></div>
            <div class="sbc-25d-glare"></div>
          </div>
          <div class="sbc-25d-back">
            <div>
              <div class="sbc-back-header">
                <div class="sbc-back-brand">SBC · SECTION-B</div>
                <div class="sbc-back-sub">${d.name}</div>
              </div>
              <div class="sbc-back-rows">
                ${d.backRows
                  .map(
                    (row, rIdx) => `
                  <div class="sbc-back-row ${rIdx === 0 ? 'active' : ''}" data-back-row="${rIdx}">
                    <strong>${row.title}</strong>
                    <small>${row.detail}</small>
                  </div>`
                  )
                  .join('')}
              </div>
            </div>
            <div class="sbc-back-foot">ZERO ARTIFICIAL SYRUPS · INDIRAPURAM &amp; RAJENDRA NAGAR</div>
          </div>
        </div>
      `;

      node.addEventListener('click', () => {
        if (this.dragMoved) return;
        this.selectDrink(i, 1);
      });

      this.cupsLayer.appendChild(node);
      this.items.push({
        poolIdx: i,
        fIdx: i,
        drink: d,
        el: node,
        tilt: INSTANCE_TILTS[i % INSTANCE_TILTS.length],
        prev: {},
      });
    }
  }

  setMode(nextMode) {
    if (!['carousel', 'craft', 'lineup'].includes(nextMode)) return;
    if (this.mode === nextMode) return;
    this.mode = nextMode;
    this.stage.setAttribute('data-stage-mode', nextMode);

    document.querySelectorAll('[data-stage-mode-btn]').forEach((btn) => {
      const active = btn.getAttribute('data-stage-mode-btn') === nextMode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    const cue = document.getElementById('stageDragCue');
    if (cue) {
      if (nextMode === 'lineup') cue.textContent = 'Drag to sweep all 24 SBC drinks · Click any drink to bring forward';
      else if (nextMode === 'craft') cue.textContent = '180° Craft Seal · Click 01 / 02 / 03 above to highlight';
      else cue.textContent = 'Drag or flick any glass · Click to focus';
    }

    this.syncFlipStates();
  }

  syncFlipStates() {
    const centerFlavor = ((Math.round(this.carTarget) % this.totalDrinks) + this.totalDrinks) % this.totalDrinks;
    this.items.forEach((it) => {
      const shouldFlip = this.mode === 'craft' && it.poolIdx === centerFlavor;
      it.el.classList.toggle('flipped', shouldFlip);
      if (shouldFlip) {
        it.el.querySelectorAll('.sbc-back-row').forEach((rEl, rIdx) => {
          rEl.classList.toggle('active', rIdx === this.activeCraftRow);
        });
      }
    });
  }

  selectCraftStep(stepIdx) {
    this.activeCraftRow = Math.max(0, Math.min(2, stepIdx));
    document.querySelectorAll('[data-craft-step]').forEach((btn) => {
      btn.classList.toggle('active', parseInt(btn.getAttribute('data-craft-step'), 10) === this.activeCraftRow);
    });
    if (this.mode !== 'craft') {
      this.setMode('craft');
    } else {
      this.syncFlipStates();
    }
  }

  selectDrink(nextIdx, dir = 1) {
    const clean = ((nextIdx % this.totalDrinks) + this.totalDrinks) % this.totalDrinks;
    const currentMod = ((Math.round(this.carTarget) % this.totalDrinks) + this.totalDrinks) % this.totalDrinks;
    let delta = clean - currentMod;
    if (delta > this.totalDrinks / 2) delta -= this.totalDrinks;
    if (delta < -this.totalDrinks / 2) delta += this.totalDrinks;
    if (delta === 0 && clean === this.heroIdx) return;

    this.carTarget += delta;
    this.heroIdx = clean;
    this.applyDrinkUI(clean, dir, false);
    this.syncFlipStates();
  }

  step(delta) {
    this.carTarget = Math.round(this.carTarget) + delta;
    const clean = ((Math.round(this.carTarget) % this.totalDrinks) + this.totalDrinks) % this.totalDrinks;
    this.heroIdx = clean;
    this.applyDrinkUI(clean, delta, false);
    this.syncFlipStates();
  }

  focusDrink(idOrKey) {
    const found = this.drinks.findIndex((d) => d.id === idOrKey);
    if (found >= 0) {
      this.selectDrink(found, 1);
    }
  }

  applyDrinkUI(idx, dir = 1, immediate = false) {
    const d = this.drinks[idx];
    if (!d) return;

    this.stage.style.setProperty('--stage-glow', d.glowTint);
    this.stage.style.setProperty('--sc', d.accentColor);
    this.stage.style.setProperty('--sg', d.glowTint);

    const setEl = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    setEl('lineupEyebrow', d.chapter);

    const titleEl = document.getElementById('lineupTitleText');
    if (titleEl) {
      if (immediate || this.reducedMotion) {
        titleEl.textContent = d.name;
      } else {
        titleEl.style.transition = 'none';
        titleEl.style.opacity = '0.35';
        titleEl.style.transform = `translateY(${dir >= 0 ? '28%' : '-28%'})`;
        titleEl.textContent = d.name;
        void titleEl.offsetWidth;
        titleEl.style.transition = 'transform 0.34s cubic-bezier(.22,1,.36,1), opacity 0.24s ease';
        titleEl.style.opacity = '1';
        titleEl.style.transform = 'translateY(0)';
      }
    }

    setEl('lineupSubtitle', d.subtitle);
    setEl('dossierOrigin', d.origin);
    setEl('dossierMethod', d.process);
    setEl('dossierProfile', d.roast);
    setEl('dossierPairing', d.pairing);
    setEl('dossierNote', d.deskNote);

    const notesEl = document.getElementById('lineupNotes');
    if (notesEl) {
      notesEl.innerHTML = d.notes.map((n) => `<span class="lineup-note-pill">${n}</span>`).join('');
    }

    const track = document.getElementById('lineupDotTrack');
    if (track) {
      if (!track.children.length) {
        track.innerHTML = this.drinks
          .map(
            (dr, di) =>
              `<button type="button" class="studio-drink-pill" data-lineup-idx="${di}" aria-label="${dr.name}">${dr.name}</button>`
          )
          .join('');
      }
      const pills = track.querySelectorAll('.studio-drink-pill');
      pills.forEach((btn, di) => {
        btn.classList.toggle('active', di === idx);
      });
      // Center active pill smoothly inside horizontal strip without scrolling window
      const activeBtn = pills[idx];
      if (activeBtn && !immediate) {
        const targetLeft = activeBtn.offsetLeft - track.clientWidth / 2 + activeBtn.clientWidth / 2;
        track.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      }
    }
  }

  bindUIControls() {
    const getX = (e) => (e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX);
    const getY = (e) => (e.touches && e.touches[0] ? e.touches[0].clientY : e.clientY);

    this.stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a, input, aside, .sbc-stage-mode-bar')) return;
      this.isDragging = true;
      this.dragMoved = false;
      this.dragStartX = getX(e);
      this.dragLastX = this.dragStartX;
      this.dragLastTime = performance.now();
      this.throwVel = 0;
    });

    window.addEventListener(
      'pointermove',
      (e) => {
        if (this.isPaused && !this.isDragging) return;
        const rect = this.stageRect;
        if (rect && rect.width > 0 && rect.height > 0) {
          const nx = ((getX(e) - rect.left) / rect.width) * 2 - 1;
          const ny = ((getY(e) - rect.top) / rect.height) * 2 - 1;
          this.pxTarget = Math.max(-1, Math.min(1, nx));
          this.pyTarget = Math.max(-1, Math.min(1, ny));
        }

        if (!this.isDragging) return;
        const x = getX(e);
        const now = performance.now();
        const dt = Math.max(0.004, (now - this.dragLastTime) / 1000);
        const dx = x - this.dragLastX;
        if (Math.abs(x - this.dragStartX) > 6) this.dragMoved = true;

        const w = this.stageWidth || window.innerWidth;
        const stepPx = Math.max(120, w * (w <= 900 ? 0.30 : 0.14));
        const dSlots = -dx / stepPx;

        this.carTarget += dSlots;
        this.carPos += dSlots * 0.85;
        const instantVel = Math.max(-14, Math.min(14, dSlots / dt));
        this.throwVel = this.throwVel * 0.65 + instantVel * 0.35;

        this.dragLastX = x;
        this.dragLastTime = now;
      },
      { passive: true }
    );

    window.addEventListener('pointerup', () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      setTimeout(() => { this.dragMoved = false; }, 20);

      const sinceMove = performance.now() - this.dragLastTime;
      const v = sinceMove > 90 ? 0 : this.throwVel;
      this.carTarget = Math.round(this.carPos + v * 0.24);
      const landed = ((this.carTarget % this.totalDrinks) + this.totalDrinks) % this.totalDrinks;
      if (landed !== this.heroIdx) {
        this.heroIdx = landed;
        this.applyDrinkUI(landed, v >= 0 ? 1 : -1, false);
      }
      this.syncFlipStates();
    });

    // Two-finger MacBook touchpad horizontal swipe & Shift+Wheel (adds deltaX / 220, snaps 130ms after last event)
    this.wheelSnapTimer = null;
    this.stage.addEventListener(
      'wheel',
      (e) => {
        const absX = Math.abs(e.deltaX);
        const absY = Math.abs(e.deltaY);
        const isHoriz = absX > absY * 1.05 && absX > 1.5;
        const isShiftWheel = e.shiftKey && absY > 1.5;
        if (!isHoriz && !isShiftWheel) return;

        // Allow native horizontal scrolling inside the pill bar itself
        if (e.target.closest('#lineupDotTrack')) return;

        e.preventDefault();
        e.stopPropagation();

        const raw = isHoriz ? e.deltaX : e.deltaY;
        const dSlot = raw / 220;
        this.carTarget += dSlot;
        this.carPos += dSlot * 0.45;

        const roundedMid = ((Math.round(this.carTarget) % this.totalDrinks) + this.totalDrinks) % this.totalDrinks;
        if (roundedMid !== this.heroIdx) {
          this.heroIdx = roundedMid;
          this.applyDrinkUI(roundedMid, raw >= 0 ? 1 : -1, false);
        }

        if (this.wheelSnapTimer) clearTimeout(this.wheelSnapTimer);
        this.wheelSnapTimer = setTimeout(() => {
          this.carTarget = Math.round(this.carTarget);
          const landed = ((this.carTarget % this.totalDrinks) + this.totalDrinks) % this.totalDrinks;
          this.heroIdx = landed;
          this.applyDrinkUI(landed, raw >= 0 ? 1 : -1, false);
          this.syncFlipStates();
        }, 130);
      },
      { passive: false }
    );

    // Keyboard ArrowLeft / ArrowRight when showcase is active on screen
    window.addEventListener('keydown', (e) => {
      if (this.isPaused) return;
      if (e.target && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.step(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.step(-1);
      }
    });

    document.getElementById('lineupPrevBtn')?.addEventListener('click', () => this.step(-1));
    document.getElementById('lineupNextBtn')?.addEventListener('click', () => this.step(1));

    document.getElementById('lineupDotTrack')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-lineup-idx]');
      if (!btn) return;
      const idx = parseInt(btn.getAttribute('data-lineup-idx'), 10);
      this.selectDrink(idx, idx > this.heroIdx ? 1 : -1);
    });

    document.querySelectorAll('[data-stage-mode-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setMode(btn.getAttribute('data-stage-mode-btn'));
      });
    });

    document.querySelectorAll('[data-craft-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectCraftStep(parseInt(btn.getAttribute('data-craft-step'), 10));
      });
    });

    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-inspect-3d]');
      if (!trigger) return;
      this.focusDrink(trigger.getAttribute('data-inspect-3d'));
      this.stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    document.addEventListener('visibilitychange', () => {
      this.isPaused = document.hidden;
    });
  }

  tick(now) {
    requestAnimationFrame((t) => this.tick(t));
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    if (this.isPaused || document.body.style.overflow === 'hidden') return;

    const springSettled =
      !this.isDragging &&
      Math.abs(this.carTarget - this.carPos) < 0.002 &&
      Math.abs(this.carVel) < 0.002;
    const parallaxSettled =
      Math.abs(this.pxTarget - this.pxCurr) < 0.002 &&
      Math.abs(this.pyTarget - this.pyCurr) < 0.002;
    const modeSettled =
      Math.abs((this.mode === 'craft' ? 1 : 0) - this.wCraft) < 0.005 &&
      Math.abs((this.mode === 'lineup' ? 1 : 0) - this.wLineup) < 0.005;

    // During active page scroll, yield GPU frame time completely when stage is idle
    if (window._sbcIsScrolling && springSettled && modeSettled) {
      return;
    }

    // Throttle subtle idle float to ~25fps when nothing is dragging/moving
    if (springSettled && parallaxSettled && modeSettled) {
      if (now - this.lastIdleRender < 40) return;
      this.lastIdleRender = now;
    }

    this.elapsed += dt;

    // Smooth 4-plane parallax coordinates
    const pEase = this.reducedMotion ? 1 : 1 - Math.exp(-7 * dt);
    this.pxCurr += (this.pxTarget - this.pxCurr) * pEase;
    this.pyCurr += (this.pyTarget - this.pyCurr) * pEase;
    if (!this.reducedMotion && !parallaxSettled) {
      this.canvas.style.setProperty('--px', this.pxCurr.toFixed(3));
      this.canvas.style.setProperty('--py', this.pyCurr.toFixed(3));
    }

    // Spring-driven carousel/lineup index throw physics (k = 46)
    if (!this.isDragging) {
      const springK = this.reducedMotion ? 180 : 46;
      const accel = (this.carTarget - this.carPos) * springK - this.carVel * 2 * Math.sqrt(springK);
      this.carVel += accel * dt;
      this.carPos += this.carVel * dt;

      const roundedFlavor = ((Math.round(this.carPos) % this.totalDrinks) + this.totalDrinks) % this.totalDrinks;
      if (roundedFlavor !== this.heroIdx) {
        this.heroIdx = roundedFlavor;
        this.applyDrinkUI(roundedFlavor, this.carVel >= 0 ? 1 : -1, false);
      }
    }

    const wEase = 1 - Math.exp(-6.5 * dt);
    this.wCraft += ((this.mode === 'craft' ? 1 : 0) - this.wCraft) * wEase;
    this.wLineup += ((this.mode === 'lineup' ? 1 : 0) - this.wLineup) * wEase;

    const w = this.stageWidth || window.innerWidth;
    const isDesktop = w > 900;
    const centerShiftX = isDesktop ? w * 0.155 : 0;
    const stepX = isDesktop ? w * 0.20 : w * 0.44;

    for (let i = 0; i < this.totalDrinks; i++) {
      const it = this.items[i];
      const prev = it.prev;

      if (this.wLineup > 0.5) {
        // Espresso Lineup: ALL 24 Drinks cleanly receding along deep diagonal Z perspective!
        let u = (i - this.carPos) % this.totalDrinks;
        if (u < -1.2) u += this.totalDrinks;
        if (u > this.totalDrinks - 1.2) u -= this.totalDrinks;

        const visible = u >= -0.45 && u <= 11.5;
        if (!visible) {
          if (prev.vis !== 'hidden') {
            it.el.style.visibility = 'hidden';
            it.el.style.opacity = '0';
            it.el.style.pointerEvents = 'none';
            prev.vis = 'hidden';
            prev.op = '0';
            prev.pe = 'none';
          }
          if (prev.c) {
            it.el.classList.remove('is-center');
            prev.c = false;
          }
          continue;
        }

        const isLead = Math.abs(u) < 0.45;
        if (prev.c !== isLead) {
          it.el.classList.toggle('is-center', isLead);
          prev.c = isLead;
        }

        const luX =
          (isDesktop ? -w * 0.01 : -w * 0.22) +
          u * (isDesktop ? w * 0.105 : w * 0.175) +
          Math.min(0, u) * 95 +
          (isLead ? this.pxCurr * 10 : 0);
        const luY = -u * (isDesktop ? 13 : 8) + (this.reducedMotion ? 0 : Math.sin(this.elapsed * 1.05 + i * 0.65) * 3.5);
        const luZ = 180 - u * 235;
        const luScale = Math.max(0.24, (isDesktop ? 1.12 : 0.86) * Math.pow(0.895, Math.max(0, u)));
        const luRotY = isLead ? this.pxCurr * 7 : -16 + (this.reducedMotion ? 0 : Math.sin(u * 0.65 + this.elapsed * 0.75) * 5);

        const opNum = u < 0 ? Math.max(0, 1 + u * 2.4) : u > 8.5 ? Math.max(0.18, 1 - (u - 8.5) * 0.26) : 1;
        const zStr = String(Math.round(140 - u * 6));
        const opStr = opNum.toFixed(2);
        const tfStr = `translate(-50%, -50%) translate3d(${luX.toFixed(1)}px, ${luY.toFixed(1)}px, ${luZ.toFixed(1)}px) scale(${luScale.toFixed(3)}) rotateY(${luRotY.toFixed(1)}deg)`;

        if (prev.vis !== 'visible') {
          it.el.style.visibility = 'visible';
          prev.vis = 'visible';
        }
        if (prev.z !== zStr) {
          it.el.style.zIndex = zStr;
          prev.z = zStr;
        }
        if (prev.op !== opStr) {
          it.el.style.opacity = opStr;
          prev.op = opStr;
        }
        if (prev.pe !== 'auto') {
          it.el.style.pointerEvents = 'auto';
          prev.pe = 'auto';
        }
        if (prev.flt !== '') {
          it.el.style.filter = '';
          prev.flt = '';
        }
        if (prev.tf !== tfStr) {
          it.el.style.transform = tfStr;
          prev.tf = tfStr;
        }
      } else {
        // 02 Studio Arc Carousel / 03 180° Craft Card Flip
        let d = (i - this.carPos) % this.totalDrinks;
        if (d > this.totalDrinks / 2) d -= this.totalDrinks;
        if (d < -this.totalDrinks / 2) d += this.totalDrinks;

        const absD = Math.abs(d);
        const isCenter = absD < 0.45;
        if (prev.c !== isCenter) {
          it.el.classList.toggle('is-center', isCenter);
          prev.c = isCenter;
        }

        const hideFar = absD > 4.2 || (this.wCraft > 0.35 && !isCenter);
        if (hideFar) {
          if (prev.vis !== 'hidden') {
            it.el.style.visibility = 'hidden';
            it.el.style.opacity = '0';
            it.el.style.pointerEvents = 'none';
            prev.vis = 'hidden';
            prev.op = '0';
            prev.pe = 'none';
          }
          continue;
        }

        const x = centerShiftX + d * stepX + (isCenter ? this.pxCurr * 12 : 0);
        const y = (isCenter ? 0 : -22) + (this.reducedMotion ? 0 : Math.sin(this.elapsed * 1.1 + i * 1.5) * 4);
        const z = -absD * 195;
        const sc = isCenter ? (this.wCraft > 0.4 ? 1.16 : 1.10) : Math.max(0.46, 0.78 - absD * 0.11);
        const rotZ = isCenter ? 0 : it.tilt;
        const rotY = isCenter ? this.pxCurr * 8 : -d * 11;

        const zStr = String(Math.round(70 - absD * 10));
        const opStr = Math.max(0.20, 1 - absD * 0.18).toFixed(2);
        const tfStr = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) scale(${sc.toFixed(3)}) rotateZ(${rotZ.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg)`;

        if (prev.vis !== 'visible') {
          it.el.style.visibility = 'visible';
          prev.vis = 'visible';
        }
        if (prev.z !== zStr) {
          it.el.style.zIndex = zStr;
          prev.z = zStr;
        }
        if (prev.op !== opStr) {
          it.el.style.opacity = opStr;
          prev.op = opStr;
        }
        if (prev.pe !== 'auto') {
          it.el.style.pointerEvents = 'auto';
          prev.pe = 'auto';
        }
        if (prev.flt !== '') {
          it.el.style.filter = '';
          prev.flt = '';
        }
        if (prev.tf !== tfStr) {
          it.el.style.transform = tfStr;
          prev.tf = tfStr;
        }
      }
    }
  }
}

async function initSbcShowcase() {
  try {
    const res = await fetch('/api/cms/content');
    if (res.ok) {
      const cms = await res.json();
      if (Array.isArray(cms?.customLineupItems) && cms.customLineupItems.length) {
        const existingIds = new Set(SBC_LINEUP_DRINKS.map((d) => d.id));
        cms.customLineupItems.forEach((item) => {
          if (item && item.id && !existingIds.has(item.id)) {
            SBC_LINEUP_DRINKS.push(item);
            existingIds.add(item.id);
          }
        });
        window.SBC_LINEUP_DRINKS = SBC_LINEUP_DRINKS;
      }
    }
  } catch (_) {}
  window.sbcMenuLineup = new SbcDepthShowcase25D();
}

window.sbcReloadLineup = function (extraItem) {
  if (extraItem && extraItem.id && !SBC_LINEUP_DRINKS.some((d) => d.id === extraItem.id)) {
    SBC_LINEUP_DRINKS.push(extraItem);
    window.SBC_LINEUP_DRINKS = SBC_LINEUP_DRINKS;
  }
  window.sbcMenuLineup = new SbcDepthShowcase25D();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSbcShowcase);
} else {
  initSbcShowcase();
}
