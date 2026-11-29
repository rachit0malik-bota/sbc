import * as THREE from './vendor/three.module.min.js';

/**
 * Section B Coffee (SBC) Standalone 3D Cup Component
 * Generates 100% procedural geometry, shaders, lighting, and physics in memory.
 * Features Anton Bold SBC decal (default) + custom image upload support,
 * selectable lids/caps (sipper, dome, flat, none), straws, high-detail fluid splash,
 * teddy bear latte art, ice cubes, condensation beads, and floating roasted beans.
 */
export class CoffeeCup {
  constructor(container, options = {}) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    if (!this.container) throw new Error('CoffeeCup container not found.');

    this.options = {
      initialDrink: 'biscoff',
      initialLid: 'sipper',
      interactiveDrag: true,
      parallax: true,
      autoRotate: true,
      autoRotateSpeed: 0.45,
      paused: false,
      ...options
    };

    this.currentDrink = this.options.initialDrink;
    this.currentLid = this.options.initialLid;
    this.iceMode = 'auto';
    this.isPaused = this.options.paused;
    this.width = this.container.clientWidth || window.innerWidth;
    this.height = this.container.clientHeight || window.innerHeight;

    this.pointerX = 0;
    this.pointerY = 0;
    this.targetRotationY = 0;
    this.currentRotationY = 0;
    this.targetTiltX = 0.12;
    this.currentTiltX = 0.12;
    this.targetTiltZ = 0;
    this.currentTiltZ = 0;
    this.isDragging = false;
    this.previousMousePosition = { x: 0, y: 0 };
    this.elapsed = 0;
    this.lastTime = performance.now();
    this.raf = null;

    this.init();
  }

  async init() {
    try {
      this.renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
    } catch (e) {
      console.warn('WebGL not supported:', e);
      return;
    }

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.width, this.height);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
    this.camera.position.set(0, 0, 15);
    this.updateCameraProjection();

    // Lighting setup
    this.scene.add(new THREE.HemisphereLight(0xfff9eb, 0x6b4932, 1.4));
    this.keyLight = new THREE.DirectionalLight(0xffeed8, 2.8);
    this.keyLight.position.set(-4, 6, 8);
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(0xffffff, 2.0);
    this.fillLight.position.set(5, 2, -3);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(0xffffff, 1.3);
    this.rimLight.position.set(-3, -1, 4);
    this.scene.add(this.rimLight);

    // Studio Reflection Environment
    this.setupStudioEnvironment();

    // Assembly Groups
    this.root = new THREE.Group();
    this.cup = new THREE.Group();
    this.accents = new THREE.Group();
    this.root.add(this.cup, this.accents);
    this.scene.add(this.root);

    // Build Cup Elements
    await this.buildElements();

    // Events & Drag Controls
    this.bindEvents();

    // Initial Presets
    this.setDrink(this.currentDrink);
    this.setLid(this.currentLid);

    // Start Animation Loop
    this.animate(performance.now());
  }

  setupStudioEnvironment() {
    const studio = new THREE.Scene();
    studio.background = new THREE.Color('#a49a84');
    const panels = [
      [-4, 2, 3, 3, 8, 0xffffff, 4],
      [4, 3, 1, 2, 7, 0xffe3ba, 3],
      [0, 6, 0, 8, 4, 0xffffff, 4],
      [0, 0, -5, 6, 7, 0x123e2c, 0.6]
    ];
    for (const [x, y, z, w, h, color, intensity] of panels) {
      const p = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
      );
      p.material.color.multiplyScalar(intensity);
      p.position.set(x, y, z);
      p.lookAt(0, 0, 0);
      studio.add(p);
    }
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(studio, 0.04).texture;
    pmrem.dispose();
  }

  async buildElements() {
    let seed = 19;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    this.rand = rand;

    // 1. Procedural Liquid Body (LatheGeometry with rounded U-shaped bottom heel)
    this.coffeeCanvas = document.createElement('canvas');
    this.coffeeCanvas.width = 1024;
    this.coffeeCanvas.height = 1024;
    this.coffeeCtx = this.coffeeCanvas.getContext('2d');
    this.paintCoffeeLiquid(this.currentDrink);

    this.coffeeTexture = new THREE.CanvasTexture(this.coffeeCanvas);
    this.coffeeTexture.colorSpace = THREE.SRGBColorSpace;
    this.coffeeTexture.anisotropy = 4;

    const liquidMat = new THREE.MeshPhysicalMaterial({
      map: this.coffeeTexture,
      roughness: 0.32,
      metalness: 0.035,
      clearcoat: 1,
      clearcoatRoughness: 0.14,
      envMapIntensity: 0.6
    });
    const liquidPoints = [
      new THREE.Vector2(0.0, -1.36),
      new THREE.Vector2(0.56, -1.35),
      new THREE.Vector2(0.63, -1.29),
      new THREE.Vector2(0.67, -1.16),
      new THREE.Vector2(0.87, 0.98),
      new THREE.Vector2(0.0, 0.98)
    ];
    this.liquid = new THREE.Mesh(new THREE.LatheGeometry(liquidPoints, 80), liquidMat);
    this.cup.add(this.liquid);

    // 2. Foam Top (CircleGeometry with Teddy Bear Mascot Art support)
    this.foamCanvas = document.createElement('canvas');
    this.foamCanvas.width = 512;
    this.foamCanvas.height = 512;
    this.foamCtx = this.foamCanvas.getContext('2d');
    this.paintFoam(this.currentDrink);

    this.foamTexture = new THREE.CanvasTexture(this.foamCanvas);
    this.foamTexture.colorSpace = THREE.SRGBColorSpace;
    this.coffeeTop = new THREE.Mesh(
      new THREE.CircleGeometry(0.87, 80),
      new THREE.MeshPhysicalMaterial({ map: this.foamTexture, roughness: 0.22, clearcoat: 1, envMapIntensity: 0.85 })
    );
    this.coffeeTop.rotation.x = -Math.PI / 2;
    this.coffeeTop.position.y = 0.985;
    this.cup.add(this.coffeeTop);

    // 3. Procedural Lathe Cup (Clear iced cup with rounded U-shaped bottom heel & rolled rim)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xfffaf0,
      transparent: true,
      opacity: 0.16,
      roughness: 0.1,
      metalness: 0.06,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      side: THREE.DoubleSide,
      depthWrite: false,
      envMapIntensity: 1.75
    });
    const points = [
      new THREE.Vector2(0.0, -1.42),
      new THREE.Vector2(0.52, -1.42),
      new THREE.Vector2(0.60, -1.39),
      new THREE.Vector2(0.66, -1.31),
      new THREE.Vector2(0.70, -1.16),
      new THREE.Vector2(0.90, 1.12),
      new THREE.Vector2(0.95, 1.15),
      new THREE.Vector2(0.96, 1.19),
      new THREE.Vector2(0.92, 1.21),
      new THREE.Vector2(0.89, 1.15),
      new THREE.Vector2(0.685, -1.16),
      new THREE.Vector2(0.645, -1.29),
      new THREE.Vector2(0.57, -1.36),
      new THREE.Vector2(0.0, -1.38)
    ];
    this.glass = new THREE.Mesh(new THREE.LatheGeometry(points, 96), glassMat);
    this.glass.renderOrder = 2;
    this.cup.add(this.glass);

    // 4. Selectable Lids / Caps (Sipper, Dome, Flat, None)
    this.buildLids();

    // 5. Optional Straws
    this.buildStraws();

    // 6. Curved Glass Decal with ANTON BOLD Font (default) + Custom Image Support
    await this.buildDecal();

    // 7. Extruded Ice Cubes
    this.buildIceCubes();

    // 8. Glass Condensation Beads
    this.buildCondensationBeads();

    // 9. High-Quality Sculpted Fluid Splash & Teardrop Droplets
    this.buildSplashRibbon();

    // 10. Floating Roasted Coffee Beans
    this.buildCoffeeBeans();

    // 11. Soft Base Radial Shadow Sprite
    this.buildShadowSprite();
  }

  buildLids() {
    this.lidGroups = {
      sipper: new THREE.Group(),
      dome: new THREE.Group(),
      flat: new THREE.Group()
    };

    const lidMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.28,
      roughness: 0.12,
      metalness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false,
      envMapIntensity: 1.9
    });

    const edgeMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.52,
      roughness: 0.12,
      metalness: 0.2,
      clearcoat: 1,
      depthWrite: false
    });

    // A) Stepped Flat-Top Sipper Lid + Hinged Stopper Loop (Default)
    const sipperPoints = [
      new THREE.Vector2(0.96, 1.12),
      new THREE.Vector2(0.985, 1.16),
      new THREE.Vector2(0.985, 1.22),
      new THREE.Vector2(0.94, 1.25),
      new THREE.Vector2(0.82, 1.52),
      new THREE.Vector2(0.835, 1.55),
      new THREE.Vector2(0.795, 1.555),
      new THREE.Vector2(0.775, 1.515),
      new THREE.Vector2(0.0, 1.515)
    ];
    const sipperMesh = new THREE.Mesh(new THREE.LatheGeometry(sipperPoints, 96), lidMat);
    sipperMesh.renderOrder = 3;
    this.lidGroups.sipper.add(sipperMesh);

    const loopCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.12, 1.535, 0.08),
      new THREE.Vector3(-0.55, 1.565, 0.08),
      new THREE.Vector3(-0.98, 1.48, 0.08),
      new THREE.Vector3(-1.14, 1.32, 0.08),
      new THREE.Vector3(-1.02, 1.20, 0.08),
      new THREE.Vector3(-0.92, 1.19, 0.08)
    ]);
    const lVerts = [];
    const lIdx = [];
    for (let i = 0; i <= 36; i++) {
      const p = loopCurve.getPoint(i / 36);
      const halfW = 0.055;
      lVerts.push(p.x, p.y, p.z - halfW, p.x, p.y, p.z + halfW);
      if (i < 36) {
        const a = i * 2;
        lIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const loopGeom = new THREE.BufferGeometry();
    loopGeom.setAttribute('position', new THREE.Float32BufferAttribute(lVerts, 3));
    loopGeom.setIndex(lIdx);
    loopGeom.computeVertexNormals();
    const stopperLoop = new THREE.Mesh(loopGeom, lidMat);
    stopperLoop.renderOrder = 4;
    this.lidGroups.sipper.add(stopperLoop);

    for (const [y, r, t] of [[1.22, 0.96, 0.022], [1.54, 0.815, 0.015]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 96), edgeMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      ring.renderOrder = 3;
      this.lidGroups.sipper.add(ring);
    }

    // B) Classic Iced Dome Lid
    const domePoints = [
      new THREE.Vector2(0.96, 1.12),
      new THREE.Vector2(0.985, 1.18),
      new THREE.Vector2(0.96, 1.23),
      new THREE.Vector2(0.90, 1.42),
      new THREE.Vector2(0.75, 1.68),
      new THREE.Vector2(0.50, 1.88),
      new THREE.Vector2(0.24, 1.97),
      new THREE.Vector2(0.20, 1.98)
    ];
    const domeMesh = new THREE.Mesh(new THREE.LatheGeometry(domePoints, 96), lidMat);
    domeMesh.renderOrder = 3;
    this.lidGroups.dome.add(domeMesh);
    const domeCollar = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.02, 12, 96), edgeMat);
    domeCollar.rotation.x = Math.PI / 2;
    domeCollar.position.y = 1.2;
    this.lidGroups.dome.add(domeCollar);
    const domeTopRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 12, 64), edgeMat);
    domeTopRing.rotation.x = Math.PI / 2;
    domeTopRing.position.y = 1.98;
    this.lidGroups.dome.add(domeTopRing);

    // C) Sleek Flat Lid
    const flatPoints = [
      new THREE.Vector2(0.96, 1.12),
      new THREE.Vector2(0.985, 1.18),
      new THREE.Vector2(0.96, 1.24),
      new THREE.Vector2(0.88, 1.25),
      new THREE.Vector2(0.86, 1.21),
      new THREE.Vector2(0.0, 1.21)
    ];
    const flatMesh = new THREE.Mesh(new THREE.LatheGeometry(flatPoints, 96), lidMat);
    flatMesh.renderOrder = 3;
    this.lidGroups.flat.add(flatMesh);
    const flatRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.02, 12, 96), edgeMat);
    flatRing.rotation.x = Math.PI / 2;
    flatRing.position.y = 1.23;
    this.lidGroups.flat.add(flatRing);

    Object.values(this.lidGroups).forEach(g => this.cup.add(g));
  }

  buildStraws() {
    this.strawGroup = new THREE.Group();
    const strawGeom = new THREE.CylinderGeometry(0.048, 0.048, 3.25, 24);
    this.strawMat = new THREE.MeshPhysicalMaterial({
      color: 0x123e2c,
      roughness: 0.45,
      metalness: 0.05,
      clearcoat: 0.3
    });
    this.strawMesh = new THREE.Mesh(strawGeom, this.strawMat);
    this.strawMesh.position.set(0.18, 0.72, 0.05);
    this.strawMesh.rotation.z = -0.14;
    this.strawMesh.renderOrder = 3;
    this.strawGroup.add(this.strawMesh);
    this.strawGroup.visible = false;
    this.cup.add(this.strawGroup);
  }

  setLid(type = 'sipper') {
    this.currentLid = type;
    if (!this.lidGroups) return;
    Object.entries(this.lidGroups).forEach(([key, group]) => {
      group.visible = key === type;
    });
  }

  setStraw(type = 'none') {
    if (!this.strawGroup) return;
    if (type === 'none') {
      this.strawGroup.visible = false;
      return;
    }
    this.strawGroup.visible = true;
    if (type === 'green') {
      this.strawMat.color.set(0x123e2c);
      this.strawMat.transparent = false;
      this.strawMat.opacity = 1;
      this.strawMat.roughness = 0.55;
    } else if (type === 'clear') {
      this.strawMat.color.set(0xffffff);
      this.strawMat.transparent = true;
      this.strawMat.opacity = 0.42;
      this.strawMat.roughness = 0.1;
    } else if (type === 'gold') {
      this.strawMat.color.set(0xc87d32);
      this.strawMat.transparent = false;
      this.strawMat.opacity = 1;
      this.strawMat.roughness = 0.22;
      this.strawMat.metalness = 0.7;
    }
  }

  async buildDecal() {
    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = 1024;
    labelCanvas.height = 640;
    const lc = labelCanvas.getContext('2d');

    try {
      await Promise.race([
        document.fonts.load('bold 430px "Anton"'),
        new Promise(r => setTimeout(r, 1200))
      ]);
    } catch (e) {}
    await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]);

    lc.textAlign = 'center';
    lc.fillStyle = '#ffffff';
    lc.font = 'bold 430px "Anton", Impact, sans-serif';
    lc.fillText('SBC', 512, 415);

    lc.font = '700 44px "Plus Jakarta Sans", Arial, sans-serif';
    lc.fillText('SECTION-B COFFEE', 512, 488);

    this.defaultLabelTexture = new THREE.CanvasTexture(labelCanvas);
    this.defaultLabelTexture.colorSpace = THREE.SRGBColorSpace;
    this.defaultLabelTexture.anisotropy = 8;

    this.labelMaterial = new THREE.MeshStandardMaterial({
      map: this.defaultLabelTexture,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: this.defaultLabelTexture,
      emissiveIntensity: 0.35,
      transparent: true,
      roughness: 0.45,
      depthWrite: false,
      alphaTest: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1
    });

    this.label = new THREE.Mesh(
      new THREE.CylinderGeometry(0.842, 0.735, 1.32, 72, 1, true, -1.25, 2.5),
      this.labelMaterial
    );
    this.label.position.y = -0.18;
    this.label.renderOrder = 4;
    this.cup.add(this.label);
  }

  /**
   * Allows applying any custom image (URL, DataURL, or File) onto the cup front.
   * Passing null/empty resets back to the main SBC Anton Bold decal.
   */
  setCustomLogo(imageSrc) {
    if (!this.labelMaterial) return;
    if (!imageSrc) {
      this.resetLogo();
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 640;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Fit image inside safe decal bounds while preserving aspect ratio
      const maxW = 820;
      const maxH = 540;
      const scale = Math.min(maxW / img.width, maxH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = (canvas.width - drawW) / 2;
      const dy = (canvas.height - drawH) / 2;
      ctx.drawImage(img, dx, dy, drawW, drawH);

      const customTex = new THREE.CanvasTexture(canvas);
      customTex.colorSpace = THREE.SRGBColorSpace;
      customTex.anisotropy = 8;

      this.labelMaterial.map = customTex;
      this.labelMaterial.emissiveMap = customTex;
      this.labelMaterial.emissiveIntensity = 0.14;
      this.labelMaterial.needsUpdate = true;
    };
    img.src = imageSrc;
  }

  resetLogo() {
    if (!this.labelMaterial || !this.defaultLabelTexture) return;
    this.labelMaterial.map = this.defaultLabelTexture;
    this.labelMaterial.emissiveMap = this.defaultLabelTexture;
    this.labelMaterial.emissiveIntensity = 0.35;
    this.labelMaterial.needsUpdate = true;
  }

  buildIceCubes() {
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: 0xe9d2aa,
      transparent: true,
      opacity: 0.43,
      roughness: 0.085,
      metalness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0,
      envMapIntensity: 1.4,
      depthWrite: false
    });
    const shape = new THREE.Shape();
    shape.moveTo(-0.22, -0.22);
    shape.lineTo(0.22, -0.22);
    shape.lineTo(0.22, 0.22);
    shape.lineTo(-0.22, 0.22);
    shape.closePath();

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: 0.4,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.055,
      bevelThickness: 0.055
    });
    geom.center();

    this.ice = [];
    for (let i = 0; i < 8; i++) {
      const cube = new THREE.Mesh(geom, iceMat);
      const angle = i * 2.4;
      const r = i === 0 ? 0 : 0.44;
      cube.position.set(Math.sin(angle) * r, 0.78 + (i % 3) * 0.1, Math.cos(angle) * r);
      cube.rotation.set(this.rand() * 0.65, this.rand() * 2, this.rand() * 0.65);
      cube.scale.setScalar(0.75 + this.rand() * 0.22);
      cube.renderOrder = 3;

      const lines = new THREE.LineSegments(
        new THREE.EdgesGeometry(geom, 35),
        new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18 })
      );
      cube.add(lines);
      this.cup.add(cube);
      this.ice.push(cube);
    }
  }

  buildCondensationBeads() {
    this.condensationGroup = new THREE.Group();
    const dropGeom = new THREE.SphereGeometry(1, 8, 6);
    const dropMat = new THREE.MeshPhysicalMaterial({
      color: 0xffedcf,
      transparent: true,
      opacity: 0.38,
      roughness: 0.1,
      metalness: 0.12,
      depthWrite: false
    });
    for (let i = 0; i < 90; i++) {
      const y = this.rand() * 2.2 - 1.12;
      const a = this.rand() * Math.PI * 2;
      const r = 0.705 + ((y + 1.16) / 2.28) * 0.20;
      const drop = new THREE.Mesh(dropGeom, dropMat);
      drop.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      const s = 0.008 + this.rand() * 0.017;
      drop.scale.set(s, s * (1 + this.rand()), s * 0.65);
      drop.renderOrder = 3;
      this.condensationGroup.add(drop);
    }
    this.cup.add(this.condensationGroup);
  }

  /**
   * Builds a sculpted, variable-radius fluid tendril along a CatmullRomCurve3
   * so splash arcs look like real glossy liquid instead of flat ribbons.
   */
  createFluidTendrilGeometry(curve, segments = 64, radialSegments = 14, maxRadius = 0.095) {
    const frames = curve.computeFrenetFrames(segments, false);
    const positions = [];
    const normals = [];
    const indices = [];

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const center = curve.getPointAt(t);
      const N = frames.normals[i];
      const B = frames.binormals[i];

      // Smooth organic taper: thick base, narrow neck, bulbous tip droplet
      const tipBulb = Math.exp(-Math.pow((t - 0.92) / 0.08, 2)) * 0.42;
      const arcProfile = Math.sin(Math.pow(t, 0.7) * Math.PI);
      const radius = Math.max(0.004, maxRadius * (arcProfile * 0.85 + tipBulb) * (1 - t * 0.45));

      for (let j = 0; j <= radialSegments; j++) {
        const theta = (j / radialSegments) * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        // Slight organic wave modulation along cross-section
        const wobble = 1 + Math.sin(theta * 2 + t * 10) * 0.14;
        const nx = cosT * N.x + sinT * B.x;
        const ny = cosT * N.y + sinT * B.y;
        const nz = cosT * N.z + sinT * B.z;

        positions.push(
          center.x + nx * radius * wobble,
          center.y + ny * radius * wobble,
          center.z + nz * radius * wobble
        );
        normals.push(nx, ny, nz);
      }
    }

    for (let i = 0; i < segments; i++) {
      for (let j = 0; j < radialSegments; j++) {
        const a = i * (radialSegments + 1) + j;
        const b = (i + 1) * (radialSegments + 1) + j;
        const c = (i + 1) * (radialSegments + 1) + (j + 1);
        const d = i * (radialSegments + 1) + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }

  buildSplashRibbon() {
    this.splash = new THREE.Group();
    this.cup.add(this.splash);

    // High-gloss translucent espresso/caramel liquid material
    this.splashMat = new THREE.MeshPhysicalMaterial({
      color: 0x9c4614,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      ior: 1.36,
      reflectivity: 0.9,
      transparent: true,
      opacity: 0.92,
      envMapIntensity: 1.9
    });

    // Primary graceful splash arc sweeping up from right-front side
    const arc1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.45, 0.96, -0.15),
      new THREE.Vector3(0.88, 1.38, -0.05),
      new THREE.Vector3(1.18, 1.82, 0.14),
      new THREE.Vector3(1.36, 2.25, 0.12),
      new THREE.Vector3(1.25, 2.58, 0.02)
    ]);
    this.splash.add(new THREE.Mesh(this.createFluidTendrilGeometry(arc1, 68, 16, 0.115), this.splashMat));

    // Secondary opposing fluid curl on right-back
    const arc2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.62, 0.96, 0.18),
      new THREE.Vector3(1.02, 1.28, 0.34),
      new THREE.Vector3(1.24, 1.62, 0.25),
      new THREE.Vector3(1.12, 1.88, 0.10)
    ]);
    this.splash.add(new THREE.Mesh(this.createFluidTendrilGeometry(arc2, 52, 14, 0.072), this.splashMat));

    // Tertiary delicate tendril
    const arc3 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.25, 0.96, -0.45),
      new THREE.Vector3(0.55, 1.32, -0.55),
      new THREE.Vector3(0.82, 1.68, -0.35),
      new THREE.Vector3(0.95, 1.95, -0.18)
    ]);
    this.splash.add(new THREE.Mesh(this.createFluidTendrilGeometry(arc3, 44, 12, 0.055), this.splashMat));

    // Sculpted teardrop-shaped airborne droplets
    const teardropPoints = [
      new THREE.Vector2(0.0, -0.08),
      new THREE.Vector2(0.052, -0.06),
      new THREE.Vector2(0.062, -0.015),
      new THREE.Vector2(0.042, 0.045),
      new THREE.Vector2(0.015, 0.10),
      new THREE.Vector2(0.0, 0.13)
    ];
    const teardropGeom = new THREE.LatheGeometry(teardropPoints, 16);

    this.droplets = [];
    const dropPositions = [
      [1.38, 2.68, 0.04, 1.15, 0.25],
      [1.52, 2.38, 0.16, 0.85, -0.3],
      [1.18, 2.75, -0.08, 0.72, 0.4],
      [1.34, 1.98, 0.32, 0.95, -0.15],
      [0.98, 2.15, -0.25, 0.65, 0.2],
      [1.46, 1.55, 0.22, 0.78, -0.4],
      [0.75, 2.32, 0.18, 0.58, 0.35],
      [1.08, 1.48, -0.42, 0.68, 0.18],
      [1.58, 2.02, -0.05, 0.55, -0.22],
      [0.88, 2.52, 0.05, 0.48, 0.1],
      [1.26, 2.86, 0.12, 0.45, -0.1],
      [1.62, 1.78, 0.08, 0.52, 0.3]
    ];

    for (const [x, y, z, scale, tilt] of dropPositions) {
      const drop = new THREE.Mesh(teardropGeom, this.splashMat);
      drop.position.set(x, y, z);
      drop.scale.setScalar(scale);
      drop.rotation.set(tilt, this.rand() * Math.PI, -0.35 + tilt);
      drop.userData.base = drop.position.clone();
      this.splash.add(drop);
      this.droplets.push(drop);
    }
  }

  buildCoffeeBeans() {
    const beanMat = new THREE.MeshStandardMaterial({ color: 0x673a22, roughness: 0.52, metalness: 0.03 });
    const seamMat = new THREE.MeshStandardMaterial({ color: 0x2c160f, roughness: 0.8 });
    this.beans = [];

    for (let i = 0; i < 7; i++) {
      const bean = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), beanMat);
      body.scale.set(0.17, 0.25, 0.12);
      bean.add(body);

      const seam = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.01, -0.215, 0.07),
        new THREE.Vector3(0.035, -0.08, 0.119),
        new THREE.Vector3(-0.026, 0.07, 0.119),
        new THREE.Vector3(0.01, 0.215, 0.07)
      ]);
      bean.add(new THREE.Mesh(new THREE.TubeGeometry(seam, 16, 0.013, 5, false), seamMat));

      const angle = (i / 7) * Math.PI * 2;
      bean.position.set(Math.cos(angle) * (1.35 + this.rand() * 0.35), Math.sin(angle) * 1.85 + 0.1, (this.rand() - 0.5) * 1.3);
      bean.rotation.set(this.rand(), this.rand() * 2, this.rand() * 3);
      bean.userData.base = bean.position.clone();
      this.accents.add(bean);
      this.beans.push(bean);
    }
  }

  buildShadowSprite() {
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 128;
    const sc = shadowCanvas.getContext('2d');
    const sg = sc.createRadialGradient(128, 64, 0, 128, 64, 100);
    sg.addColorStop(0, 'rgba(46,30,12,.32)');
    sg.addColorStop(0.5, 'rgba(46,30,12,.15)');
    sg.addColorStop(1, 'rgba(46,30,12,0)');
    sc.fillStyle = sg;
    sc.fillRect(0, 0, 256, 128);

    this.shadow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false, opacity: 0.6 })
    );
    this.shadow.position.set(0, -1.8, 0);
    this.shadow.scale.set(2.6, 0.55, 1);
    this.scene.add(this.shadow);
  }

  paintCoffeeLiquid(mode = 'biscoff') {
    const ctx = this.coffeeCtx;
    let seed = 14;
    const r = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const palette =
      mode === 'v60'
        ? ['#321b10', '#522914', '#78451f', '#9d6534']
        : mode === 'flatwhite'
        ? ['#ac6f3e', '#c5915d', '#e1bb8d', '#f0d9b4']
        : mode === 'spanish'
        ? ['#754022', '#a66837', '#e1bc87', '#f4dfb7']
        : mode === 'teddylate'
        ? ['#b37a4a', '#cb9e6e', '#e5c69c', '#f3e3cc']
        : ['#6d381d', '#a86c37', '#d4a871', '#eed8b0'];

    const grad = ctx.createLinearGradient(0, 0, 0, 1024);
    palette.forEach((c, i) => grad.addColorStop(i / (palette.length - 1), c));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    for (let i = 0; i < 34; i++) {
      const x = r() * 1100 - 40, y = r() * 350, w = 9 + r() * 49;
      ctx.beginPath();
      ctx.moveTo(x, -30);
      ctx.bezierCurveTo(x - 150, y + 180, x + 100, y + 340, x - 30 + r() * 60, 850 + r() * 250);
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,236,195,.3)' : `rgba(106,53,22,${0.05 + r() * 0.14})`;
      ctx.stroke();
    }
    for (let i = 0; i < 7000; i++) {
      const a = r() * 0.045;
      ctx.fillStyle = `rgba(71,37,15,${a})`;
      ctx.fillRect(r() * 1024, r() * 1024, 1 + r() * 3, 1 + r() * 3);
    }
  }

  paintFoam(mode = 'biscoff') {
    const ctx = this.foamCtx;
    ctx.clearRect(0, 0, 512, 512);
    const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 256);
    if (mode === 'v60') {
      grad.addColorStop(0, '#3a2013');
      grad.addColorStop(1, '#24130a');
    } else if (mode === 'teddylate' || mode === 'flatwhite') {
      grad.addColorStop(0, '#f9edd8');
      grad.addColorStop(0.7, '#e4c497');
      grad.addColorStop(1, '#9d5f30');
    } else {
      grad.addColorStop(0, '#eedbbd');
      grad.addColorStop(0.65, '#cb9b65');
      grad.addColorStop(1, '#65371c');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(256, 256, 256, 0, Math.PI * 2);
    ctx.fill();

    if (mode === 'teddylate') {
      ctx.fillStyle = 'rgba(70, 32, 14, 0.88)';
      ctx.strokeStyle = 'rgba(70, 32, 14, 0.88)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.arc(190, 160, 42, 0, Math.PI * 2);
      ctx.arc(322, 160, 42, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(256, 260, 100, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(247, 235, 214, 0.9)';
      ctx.beginPath();
      ctx.ellipse(256, 280, 48, 38, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(50, 22, 10, 0.95)';
      ctx.beginPath();
      ctx.arc(220, 240, 10, 0, Math.PI * 2);
      ctx.arc(292, 240, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(256, 272, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(256, 282);
      ctx.lineTo(256, 298);
      ctx.moveTo(244, 292);
      ctx.quadraticCurveTo(256, 304, 268, 292);
      ctx.stroke();
    }
  }

  setDrink(name) {
    this.currentDrink = name;
    this.paintCoffeeLiquid(name);
    this.paintFoam(name);
    if (this.coffeeTexture) this.coffeeTexture.needsUpdate = true;
    if (this.foamTexture) this.foamTexture.needsUpdate = true;

    this.updateIceVisibility();

    if (this.coffeeTop) {
      this.coffeeTop.material.color.set(
        name === 'v60' ? 0x3a2013 : name === 'teddylate' || name === 'flatwhite' ? 0xecd8b8 : 0x92582e
      );
    }
    if (this.splashMat) {
      this.splashMat.color.set(
        name === 'v60' ? 0x622b11 : name === 'teddylate' ? 0xb57843 : name === 'flatwhite' ? 0xbd814c : 0x9c4614
      );
    }
  }

  setIceMode(mode = 'auto') {
    this.iceMode = mode;
    this.updateIceVisibility();
  }

  updateIceVisibility() {
    if (!this.ice) return;
    const show =
      this.iceMode === 'on'
        ? true
        : this.iceMode === 'off'
        ? false
        : this.currentDrink === 'biscoff' || this.currentDrink === 'spanish';
    this.ice.forEach(c => (c.visible = show));
  }

  setSplashVisible(visible) {
    if (this.splash) this.splash.visible = visible;
  }

  setBeansVisible(visible) {
    if (this.accents) this.accents.visible = visible;
  }

  setCondensationVisible(visible) {
    if (this.condensationGroup) this.condensationGroup.visible = visible;
  }

  bindEvents() {
    window.addEventListener('pointermove', e => {
      this.pointerX = e.clientX / window.innerWidth - 0.5;
      this.pointerY = e.clientY / window.innerHeight - 0.5;
    }, { passive: true });

    if (this.options.interactiveDrag) {
      this.container.addEventListener('pointerdown', e => {
        this.isDragging = true;
        this.previousMousePosition = { x: e.clientX, y: e.clientY };
      });
      window.addEventListener('pointermove', e => {
        if (!this.isDragging) return;
        const deltaX = e.clientX - this.previousMousePosition.x;
        const deltaY = e.clientY - this.previousMousePosition.y;
        this.targetRotationY += deltaX * 0.01;
        this.targetTiltX = THREE.MathUtils.clamp(this.targetTiltX + deltaY * 0.005, -0.4, 0.4);
        this.previousMousePosition = { x: e.clientX, y: e.clientY };
      });
      window.addEventListener('pointerup', () => {
        this.isDragging = false;
      });
    }

    window.addEventListener('resize', () => this.resize(), { passive: true });
  }

  resize() {
    this.width = this.container.clientWidth || window.innerWidth;
    this.height = this.container.clientHeight || window.innerHeight;
    this.updateCameraProjection();
    this.renderer.setSize(this.width, this.height);
  }

  updateCameraProjection() {
    const aspect = this.width / this.height;
    this.camera.left = -5 * aspect;
    this.camera.right = 5 * aspect;
    this.camera.top = 5;
    this.camera.bottom = -5;
    this.camera.zoom = this.options.zoom || 1;
    this.camera.updateProjectionMatrix();
  }

  animate(time) {
    const delta = Math.min((time - this.lastTime) / 1000 || 0.016, 0.05);
    this.lastTime = time;

    if (!this.isPaused) {
      this.elapsed += delta;
      if (this.options.autoRotate && !this.isDragging) {
        this.targetRotationY += delta * this.options.autoRotateSpeed;
      }
    }

    this.currentRotationY = THREE.MathUtils.lerp(this.currentRotationY, this.targetRotationY, 0.1);
    this.currentTiltX = THREE.MathUtils.lerp(this.currentTiltX, this.targetTiltX, 0.1);

    const floatY = this.isPaused ? 0 : Math.sin(this.elapsed * 1.35) * 0.045;
    this.root.position.set(0, floatY, 0);

    this.cup.rotation.set(
      this.currentTiltX + (this.isPaused ? 0 : this.pointerY * 0.06),
      this.currentRotationY + (this.isPaused ? 0 : this.pointerX * 0.12),
      this.currentTiltZ + (this.isPaused ? 0 : Math.sin(this.elapsed * 0.7) * 0.015)
    );

    if (this.beans) {
      this.beans.forEach((b, i) => {
        b.position.y = b.userData.base.y + (this.isPaused ? 0 : Math.sin(this.elapsed * 0.7 + i) * 0.1);
        b.rotation.z += this.isPaused ? 0 : delta * 0.08 * (i % 2 ? 1 : -1);
      });
    }

    if (this.droplets) {
      this.droplets.forEach((d, i) => {
        d.position.y = d.userData.base.y + (this.isPaused ? 0 : Math.sin(this.elapsed * 1.5 + i) * 0.035);
      });
    }

    this.renderer.render(this.scene, this.camera);
    this.raf = requestAnimationFrame(t => this.animate(t));
  }

  setPaused(value) {
    this.isPaused = value;
  }

  destroy() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }
}
