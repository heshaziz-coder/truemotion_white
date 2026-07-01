// ── CONSTANTS ────────────────────────────────────────
const TOTAL_FRAMES = 290;
const FRAME_SPEED  = 1.8;

// ── STATE ────────────────────────────────────────────
const frames = new Array(TOTAL_FRAMES);
let loadedCount  = 0;
let currentFrame = 0;
let countersPlayed = false;

// ── ELEMENTS ─────────────────────────────────────────
const loaderEl        = document.getElementById('loader');
const loaderBar       = document.getElementById('loader-bar');
const loaderPct       = document.getElementById('loader-percent');
const canvasWrap      = document.getElementById('canvas-wrap');
const canvas          = document.getElementById('canvas');
const ctx             = canvas.getContext('2d');
const scrollContainer = document.getElementById('scroll-container');
const heroSection     = document.querySelector('.hero-standalone');
const marqueeEl       = document.getElementById('marquee');
const marqueeText     = marqueeEl.querySelector('.marquee-text');
const overlayEl       = document.getElementById('dark-overlay');

// ── LENIS ────────────────────────────────────────────
gsap.registerPlugin(ScrollTrigger);

const lenis = new Lenis({
  duration: 1.2,
  easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true
});
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(time => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

// ── CANVAS ───────────────────────────────────────────
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width  = window.innerWidth  * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.style.width  = window.innerWidth  + 'px';
  canvas.style.height = window.innerHeight + 'px';
  ctx.scale(dpr, dpr);
}
resizeCanvas();
window.addEventListener('resize', () => {
  resizeCanvas();
  if (frames[currentFrame]?.complete) drawFrame(currentFrame);
});

function drawFrame(index) {
  const img = frames[index];
  if (!img?.complete || !img.naturalWidth) return;

  const cw = window.innerWidth;
  const ch = window.innerHeight;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const isMob   = cw < 768;
  const scale   = isMob
    ? Math.max(cw / iw, ch / ih) * 0.52
    : Math.min(cw / iw, ch / ih) * 0.92;
  const dw = iw * scale;
  const dh = ih * scale;
  const xOffset = isMob ? 0 : cw * 0.13;
  const dx = (cw - dw) / 2 + xOffset;
  const dy = (ch - dh) / 2;

  ctx.fillStyle = '#F9F9F9';
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, dx, dy, dw, dh);
}

// ── FRAME LOADING ────────────────────────────────────
function updateProgress(n) {
  const pct = Math.round((n / TOTAL_FRAMES) * 100);
  loaderBar.style.width   = pct + '%';
  loaderPct.textContent   = pct + '%';
}

function loadFrame(i) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = img.onerror = () => {
      frames[i] = img;
      loadedCount++;
      updateProgress(loadedCount);
      resolve();
    };
    img.src = `frames/frame_${String(i + 1).padStart(4, '0')}.webp`;
  });
}

async function loadFrames() {
  // Phase 1 — first 12 frames in parallel for fast first paint
  const phase1 = Math.min(12, TOTAL_FRAMES);
  await Promise.all(Array.from({ length: phase1 }, (_, i) => loadFrame(i)));
  drawFrame(0);

  // Phase 2 — rest in parallel
  await Promise.all(Array.from({ length: TOTAL_FRAMES - phase1 }, (_, i) => loadFrame(i + phase1)));

  hideLoader();
}

function hideLoader() {
  loaderEl.classList.add('hidden');
  setTimeout(() => {
    loaderEl.style.display = 'none';
    initAnimations();
  }, 680);
}

// ── SECTION SETUP ────────────────────────────────────
function positionSections() {
  document.querySelectorAll('.scroll-section').forEach(section => {
    const enter = parseFloat(section.dataset.enter);
    const leave = parseFloat(section.dataset.leave);
    section.style.top = `${(enter + leave) / 2}%`;
  });
}

// ── COUNTER ANIMATIONS ───────────────────────────────
function playCounters() {
  if (countersPlayed) return;
  countersPlayed = true;

  document.querySelectorAll('.stat-number').forEach(el => {
    const from     = parseFloat(el.dataset.from  ?? '0');
    const target   = parseFloat(el.dataset.value);
    const decimals = parseInt(el.dataset.decimals || '0');

    gsap.fromTo(el,
      { textContent: from },
      {
        textContent: target,
        duration: 2,
        ease: 'power1.out',
        snap: { textContent: decimals === 0 ? 1 : 0.01 }
      }
    );
  });
}

// ── INIT ANIMATIONS (after load) ─────────────────────
function initAnimations() {
  positionSections();

  const childSel = '.section-label, .section-heading, .section-body, .section-note, ' +
                   '.cta-heading, .cta-sub, .cta-button, .stat';

  // ─ Build section data (progress-based, stay visible) ─
  const sectionData = [];
  document.querySelectorAll('.scroll-section').forEach(section => {
    const children = [...section.querySelectorAll(childSel)];
    if (children.length) gsap.set(children, { y: 50, opacity: 0 });
    sectionData.push({
      enter:   parseFloat(section.dataset.enter) / 100,
      children,
      played:  false
    });
  });

  // ─ Hero entrance animation ─────────────────────────
  gsap.timeline({ delay: 0.15 })
    .from('.hero-standalone .section-label', { y: 15, opacity: 0, duration: 0.6, ease: 'power2.out' })
    .from('.hero-heading .word',             { y: 30, opacity: 0, stagger: 0.1, duration: 0.8, ease: 'power3.out' }, '-=0.3')
    .from('.hero-tagline',                   { y: 15, opacity: 0, duration: 0.6, ease: 'power2.out' }, '-=0.35')
    .from('.scroll-indicator',               { opacity: 0, duration: 0.6 }, '-=0.2');

  // ─ Hero fades on scroll ────────────────────────────
  ScrollTrigger.create({
    trigger: heroSection,
    start:   'top top',
    end:     'bottom top',
    scrub:   true,
    onUpdate: self => {
      heroSection.style.opacity = Math.max(0, 1 - self.progress * 2.5);
    }
  });

  // ─ Main scroll trigger ─────────────────────────────
  ScrollTrigger.create({
    trigger: scrollContainer,
    start:   'top top',
    end:     'bottom bottom',
    scrub:   true,
    onUpdate: self => {
      const p = self.progress;

      // Frame binding
      const acc = Math.min(p * FRAME_SPEED, 1);
      const idx = Math.min(Math.floor(acc * TOTAL_FRAMES), TOTAL_FRAMES - 1);
      if (idx !== currentFrame) {
        currentFrame = idx;
        requestAnimationFrame(() => drawFrame(currentFrame));
      }

      // Light overlay for stats section
      const OE = 0.50, OL = 0.63, OF = 0.04;
      let ov = 0;
      if      (p >= OE - OF && p < OE)  ov = (p - (OE - OF)) / OF;
      else if (p >= OE && p <= OL)       ov = 0.88;
      else if (p > OL && p <= OL + OF)   ov = 0.88 * (1 - (p - OL) / OF);
      overlayEl.style.opacity = ov;

      // Marquee opacity
      const ME = 0.20, ML = 0.80, MF = 0.04;
      let mo = 0;
      if      (p >= ME - MF && p < ME)  mo = (p - (ME - MF)) / MF;
      else if (p >= ME && p <= ML)       mo = 1;
      else if (p > ML && p <= ML + MF)   mo = 1 - (p - ML) / MF;
      marqueeEl.style.opacity = mo;

      // Counters
      if (p >= 0.50) playCounters();
      else           countersPlayed = false;

      // Section text — once triggered, stays visible
      sectionData.forEach(sd => {
        if (!sd.played && p >= sd.enter && sd.children.length) {
          sd.played = true;
          gsap.to(sd.children, {
            y: 0, opacity: 1,
            stagger: 0.10, duration: 0.85, ease: 'power3.out'
          });
        }
      });
    }
  });

  // ─ Marquee horizontal scroll ───────────────────────
  gsap.fromTo(marqueeText,
    { xPercent: 14 },
    {
      xPercent: -22,
      ease: 'none',
      scrollTrigger: {
        trigger: scrollContainer,
        start:   'top top',
        end:     'bottom bottom',
        scrub:   true
      }
    }
  );

  drawFrame(0);
}

// ── START ─────────────────────────────────────────────
loadFrames();
