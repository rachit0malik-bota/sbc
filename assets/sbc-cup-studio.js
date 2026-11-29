import { CoffeeCup } from './sbc-3d-cup/coffee-cup.js';

/**
 * Immersive Cap-Free 3D SBC Cup Integrated Directly into Page Scroll & Menu Flow
 */
function initImmersiveSbcCup() {
  const viewport = document.getElementById('sbcCup3DViewport');
  const flowSection = document.getElementById('sbcCupImmersiveFlow');
  if (!viewport) return;

  let cup;
  try {
    cup = new CoffeeCup(viewport, {
      initialDrink: 'biscoff',
      initialLid: 'none', // Always cap-free for open rim immersion
      zoom: 1.65,
      interactiveDrag: true,
      parallax: true,
      autoRotate: true,
      autoRotateSpeed: 0.35,
      paused: false,
    });
    // Ensure straw stays off and condensation/splash/beans enhance open rim depth
    cup.setLid('none');
    cup.setStraw('none');
    cup.setSplashVisible(true);
    cup.setBeansVisible(true);
    cup.setCondensationVisible(true);
  } catch (err) {
    console.warn('3D Cup fallback:', err);
    return;
  }

  window.sbcCupStudio = cup;

  function setActiveDrink(drinkKey) {
    if (!drinkKey || !cup) return;
    cup.setDrink(drinkKey);
    document.querySelectorAll('#cup3dDrinkBtns [data-3d-drink]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-3d-drink') === drinkKey);
    });
  }

  // Whisper flavor switcher pills
  document.querySelectorAll('#cup3dDrinkBtns [data-3d-drink]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveDrink(btn.getAttribute('data-3d-drink'));
    });
  });

  // External triggers on signature & menu explorer cards morph the floating cup smoothly
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-inspect-3d]');
    if (!trigger) return;
    const preset = trigger.getAttribute('data-inspect-3d');
    setActiveDrink(preset);
    if (flowSection) {
      flowSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });

  // Scroll-reactive spatial parallax & natural spin as user scrolls through #menu
  let lastScrollY = window.scrollY;
  window.addEventListener(
    'scroll',
    () => {
      if (!flowSection || !cup) return;
      const rect = flowSection.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const inWindow = rect.bottom > -120 && rect.top < vh + 120;
      if (!inWindow) {
        lastScrollY = window.scrollY;
        return;
      }

      const dy = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;

      // Subtle scroll torque + tilt without overriding user drag
      if (!cup.isDragging) {
        cup.targetRotationY += dy * 0.0042;
        const progress = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
        cup.targetTiltX = 0.24 - progress * 0.14; // tilts slightly down so viewer glimpses the top foam/art & splash
        viewport.style.transform = `translate3d(0, ${(0.5 - progress) * 26}px, 0)`;
      }
    },
    { passive: true }
  );

  // Pause WebGL render loop cleanly when offscreen or backgrounded
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          cup.setPaused(!entry.isIntersecting);
        });
      },
      { threshold: 0.05 }
    );
    observer.observe(flowSection || viewport);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cup.setPaused(true);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initImmersiveSbcCup);
} else {
  initImmersiveSbcCup();
}
