# Section B Coffee (SBC) — Procedural 3D Cup Component (Anton Bold Edition)

A 100% self-contained, zero-external-model procedural 3D coffee cup rendered in WebGL via Three.js.

## ✨ Features Included
- **Zero 3D Model Downloads:** 100% of the geometry, liquid textures, reflections, and animations are generated procedurally in memory (no 20MB `.glb`/`.gltf` files).
- **ANTON Bold Glass Decal:** The signature **SBC** emblem on the tapered glass is rendered with Google's **Anton Bold** font.
- **Procedural Glass Lathe:** Double-sided physical glass with realistic refraction, beveled lips, and ring accents.
- **Dynamic Liquid Shaders:** Canvas-based liquid shader simulating crema gradients, swirls, and micro-bubbles.
- **Teddy Bear Latte Foam Art:** Procedural cocoa-dusted teddy bear face drawn directly onto the milk foam for the `teddylate` preset.
- **Extruded 3D Ice Cubes:** Beveled geometry with subtle edge lines (toggles automatically on cold/hot drinks).
- **76 Condensation Beads:** Procedural water droplets catching rim highlights on the glass exterior.
- **Kinetic Ribbon Splash & Droplets:** Dynamic sculpted fluid ribbon with airborne droplets.
- **Floating Roasted Coffee Beans:** Organic curved spheres with winding center seams.
- **Interactive Controls:** Mouse drag rotation, cursor parallax tilt, bobbing floating physics, and instant drink switching.

---

## 🚀 Quick Start (HTML / Vanilla JS)

```html
<!-- 1. Include Anton font -->
<link rel="stylesheet" href="./vendor/fonts.css">

<!-- 2. Container element -->
<div id="coffee-container" style="width: 100vw; height: 100vh;"></div>

<!-- 3. Import and initialize -->
<script type="module">
  import { CoffeeCup } from './coffee-cup.js';

  const cup = new CoffeeCup('#coffee-container', {
    initialDrink: 'biscoff', // 'biscoff' | 'teddylate' | 'spanish' | 'flatwhite' | 'v60'
    interactiveDrag: true,   // Allow user to click & drag to rotate
    parallax: true,          // Subtle mouse tilt
    autoRotate: true,        // Smooth continuous rotation
    autoRotateSpeed: 0.4     // Rotation speed
  });

  // Switch drinks dynamically:
  // cup.setDrink('teddylate');
</script>
```

---

## ☕ Drink Presets & Customizer API

| Preset Key | Drink Name | Temperature | Visual Elements |
| :--- | :--- | :--- | :--- |
| `'biscoff'` | Biscoff Cold Brew | Chilled | Floating ice cubes, spiced caramel liquid gradient, crema top |
| `'teddylate'` | Sculpted Teddy Bear Latte | Hot | Silky white microfoam with **Dusted Cocoa Teddy Bear Face**, golden amber liquid |
| `'spanish'` | Spanish Velvet Latte | Chilled | Floating ice cubes, dulce condensed milk gradient |
| `'flatwhite'` | Classic Velvet Flat White | Hot | Glossy folded microfoam, rich espresso crema ring |
| `'v60'` | Single-Origin V60 | Hot | Sparkling clear amber-red percolation liquid, dark drip surface |

### API Methods:
- `cup.setDrink(name)`: Updates liquid shader, foam art, and ice cube visibility.
- `cup.setPaused(boolean)`: Pauses or resumes animation loop (great for reducing battery consumption when tab is blurred).
- `cup.resize()`: Forces viewport re-measurement.
- `cup.destroy()`: Cleans up WebGL context, animation frames, and DOM elements.

---

## 📂 Directory Structure
```
sbc-3d-cup-standalone/
├── index.html        # Interactive viewer & test playground
├── coffee-cup.js     # Reusable CoffeeCup class (pure ES module)
├── vendor/
│   ├── three.module.min.js  # Bundled Three.js (0.180.0)
│   ├── anton.ttf            # Local Anton Bold font file
│   └── fonts.css            # Anton @font-face definition
└── README.md         # Component documentation
```
