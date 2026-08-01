/* =====================================================================
   DHARNA SINGH — cinematic interactions
   Pure vanilla JS. No dependencies.
   ===================================================================== */
(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFinePointer = window.matchMedia('(pointer: fine)').matches;
  const delay = (ms) => new Promise((res) => setTimeout(res, ms));

  /* ------------------------------------------------------------------
     0. Lock scroll until intro finishes
     ------------------------------------------------------------------ */
  document.body.classList.add('lock-scroll');

  /* ------------------------------------------------------------------
     1. Cursor glow (desktop only)
     ------------------------------------------------------------------ */
  const cursorGlow = document.getElementById('cursor-glow');
  if (isFinePointer && cursorGlow) {
    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    let gx = mx, gy = my;
    window.addEventListener('mousemove', (e) => {
      mx = e.clientX; my = e.clientY;
      cursorGlow.classList.add('active');
    }, { passive: true });

    function glowLoop() {
      gx += (mx - gx) * 0.14;
      gy += (my - gy) * 0.14;
      cursorGlow.style.transform = `translate(${gx}px, ${gy}px) translate(-50%,-50%)`;
      requestAnimationFrame(glowLoop);
    }
    glowLoop();
  } else if (cursorGlow) {
    cursorGlow.style.display = 'none';
  }

  /* ------------------------------------------------------------------
     2. Ambient floating particles (whole-page background)
     ------------------------------------------------------------------ */
  function makeParticleField(canvas, opts = {}) {
    const ctx = canvas.getContext('2d');
    const density = opts.density || 0.00009;
    const colors = opts.colors || ['#8a5cff', '#4fd8ff', '#f0cf82'];
    let particles = [];
    let w, h, dpr;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.width = canvas.offsetWidth * dpr;
      h = canvas.height = canvas.offsetHeight * dpr;
      const count = Math.min(140, Math.floor(w * h * density / (dpr * dpr)));
      particles = Array.from({ length: count }, () => spawn());
    }

    function spawn() {
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        r: (Math.random() * 1.4 + 0.4) * dpr,
        vy: -(Math.random() * 0.18 + 0.04) * dpr,
        vx: (Math.random() - 0.5) * 0.06 * dpr,
        a: Math.random() * 0.5 + 0.15,
        tw: Math.random() * Math.PI * 2,
        color: colors[(Math.random() * colors.length) | 0],
      };
    }

    let running = true;
    function frame() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      particles.forEach((p) => {
        p.y += p.vy; p.x += p.vx; p.tw += 0.02;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        const alpha = p.a * (0.6 + 0.4 * Math.sin(p.tw));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(p.color, alpha);
        ctx.shadowBlur = 6 * dpr;
        ctx.shadowColor = p.color;
        ctx.fill();
      });
      requestAnimationFrame(frame);
    }

    window.addEventListener('resize', resize, { passive: true });
    resize();
    if (!reduceMotion) frame(); else { ctx.clearRect(0,0,w,h); }
    return { stop: () => running = false };
  }

  function hexToRgba(hex, a) {
    const v = hex.replace('#', '');
    const num = parseInt(v, 16);
    const r = (num >> 16) & 255, g = (num >> 8) & 255, b = num & 255;
    return `rgba(${r},${g},${b},${a})`;
  }

  const ambientCanvas = document.getElementById('ambient-canvas');
  if (ambientCanvas) makeParticleField(ambientCanvas, { density: 0.00006 });

  /* ------------------------------------------------------------------
     3. Mouse parallax on aurora layers + hero
     ------------------------------------------------------------------ */
  if (isFinePointer && !reduceMotion) {
    let px = 0, py = 0, tx = 0, ty = 0;
    window.addEventListener('mousemove', (e) => {
      px = (e.clientX / window.innerWidth - 0.5) * 2;
      py = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    function parallaxLoop() {
      tx += (px - tx) * 0.05;
      ty += (py - ty) * 0.05;
      document.querySelectorAll('.aurora').forEach((el) => {
        el.style.transform = `translate3d(${tx * 14}px, ${ty * 14}px, 0)`;
      });
      const heroContent = document.getElementById('hero-content');
      if (heroContent) {
        heroContent.style.transform = `translate3d(${tx * -6}px, ${ty * -6}px, 0)`;
      }
      requestAnimationFrame(parallaxLoop);
    }
    parallaxLoop();
  }

  /* ------------------------------------------------------------------
     4. INTRO CINEMATIC SEQUENCE
     ------------------------------------------------------------------ */
  async function runIntro() {
    const overlay = document.getElementById('intro-overlay');
    const introCanvas = document.getElementById('intro-particles');
    const pulse = document.querySelector('.heartbeat-pulse');
    const heartSvg = document.getElementById('heart-svg');
    const heartPath = document.getElementById('heart-path');
    const burstContainer = document.getElementById('burst-container');
    const heroContent = document.getElementById('hero-content');

    if (!overlay) { document.body.classList.remove('lock-scroll'); return; }

    // start faint intro particles immediately
    let field = null;
    if (introCanvas) field = makeParticleField(introCanvas, { density: 0.00012 });

    if (reduceMotion) {
      overlay.classList.add('fade-out');
      await delay(50);
      overlay.remove();
      document.body.classList.remove('lock-scroll');
      if (heroContent) heroContent.classList.add('visible');
      return;
    }

    // Step 1: pure black hold ~2s
    await delay(2000);

    // Step 2: heartbeat pulse begins
    if (pulse) { pulse.style.opacity = 1; pulse.classList.add('beating'); }
    await delay(1600);

    // Step 3: heart appears and draws itself with neon glow
    if (pulse) pulse.classList.remove('beating');
    if (pulse) pulse.style.opacity = 0;

    if (heartSvg) heartSvg.classList.add('appear');
    await delay(120);
    if (heartPath) {
      const len = heartPath.getTotalLength ? heartPath.getTotalLength() : 100;
      heartPath.style.strokeDasharray = len;
      heartPath.style.strokeDashoffset = len;
      // force reflow then animate
      heartPath.getBoundingClientRect();
      heartPath.classList.add('draw');
      heartPath.style.strokeDashoffset = 0;
    }
    await delay(2300);

    // Step 4: heart beats smoothly for a few seconds
    if (heartSvg) heartSvg.classList.add('beat');
    await delay(3300);

    // Step 5: heart opens into thousands of glowing particles
    if (heartSvg) heartSvg.classList.remove('beat');
    spawnHeartBurst(heartPath, burstContainer, heartSvg);
    await delay(80);
    if (heartSvg) heartSvg.classList.add('dissolve');
    await delay(700);

    // Step 6: overlay fades, name + subtitle + button reveal
    overlay.classList.add('fade-out');
    if (heroContent) heroContent.classList.add('visible');
    await delay(1400);

    if (field) field.stop();
    overlay.remove();
    document.body.classList.remove('lock-scroll');
  }

  function spawnHeartBurst(pathEl, container, heartSvg) {
    if (!pathEl || !container) return;
    const colors = ['#7dd8ff', '#9a5cff', '#f0cf82', '#c9a6ff'];
    const heartRect = heartSvg.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    const count = 90;
    const len = pathEl.getTotalLength ? pathEl.getTotalLength() : 0;

    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'burst-particle';

      let originX = heartRect.left - containerRect.left + heartRect.width / 2;
      let originY = heartRect.top - containerRect.top + heartRect.height / 2;
      if (len) {
        const pt = pathEl.getPointAtLength((i / count) * len);
        // map svg viewBox (32 x 29) coords onto the rendered box
        originX = heartRect.left - containerRect.left + (pt.x / 32) * heartRect.width;
        originY = heartRect.top - containerRect.top + (pt.y / 29) * heartRect.height;
      }
      const angle = Math.random() * Math.PI * 2;
      const dist = 120 + Math.random() * 260;
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist - 40;
      const size = (Math.random() * 3 + 1.5).toFixed(1) + 'px';
      const color = colors[(Math.random() * colors.length) | 0];

      p.style.setProperty('--s', size);
      p.style.setProperty('--pc', color);
      p.style.setProperty('--tx', tx + 'px');
      p.style.setProperty('--ty', ty + 'px');
      p.style.left = originX + 'px';
      p.style.top = originY + 'px';
      p.style.transitionDelay = (Math.random() * 0.15) + 's';

      container.appendChild(p);
      requestAnimationFrame(() => p.classList.add('fly'));
      setTimeout(() => p.remove(), 2000);
    }
  }

  runIntro();

  /* ------------------------------------------------------------------
     5. Explore button -> smooth scroll
     ------------------------------------------------------------------ */
  const exploreBtn = document.getElementById('explore-btn');
  if (exploreBtn) {
    exploreBtn.addEventListener('click', () => {
      const about = document.getElementById('about');
      if (about) about.scrollIntoView({ behavior: 'smooth' });
    });
  }

  /* ------------------------------------------------------------------
     6. Scroll reveal via IntersectionObserver
     ------------------------------------------------------------------ */
  const revealEls = document.querySelectorAll('.reveal-up');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        io.unobserve(entry.target);
        if (entry.target.id === 'about') startTyping();
        if (entry.target.closest && entry.target.closest('#skills')) animateSkills();
      }
    });
  }, { threshold: 0.3 });
  revealEls.forEach((el) => io.observe(el));

  // memory wall polaroids stagger-in
  const memWall = document.querySelector('.polaroid-wall');
  if (memWall) {
    const io2 = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io2.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    io2.observe(memWall);
  }

  /* ------------------------------------------------------------------
     7. Typing effect — About Me
     ------------------------------------------------------------------ */
  let typingStarted = false;
  function startTyping() {
    if (typingStarted) return;
    typingStarted = true;
    const target = document.getElementById('typing-text');
    const cursor = document.getElementById('typing-cursor');
    if (!target) return;
    const text = 'A dreamer, a creator, someone who believes actions speak louder than words.';
    if (reduceMotion) {
      target.textContent = text;
      return;
    }
    let i = 0;
    (function type() {
      if (i <= text.length) {
        target.textContent = text.slice(0, i);
        target.appendChild(cursor);
        i++;
        setTimeout(type, 32 + Math.random() * 28);
      }
    })();
  }

  /* ------------------------------------------------------------------
     8. Skills — animated circular progress
     ------------------------------------------------------------------ */
  let skillsAnimated = false;
  function animateSkills() {
    if (skillsAnimated) return;
    skillsAnimated = true;
    const items = document.querySelectorAll('.skill-item');
    const circumference = 2 * Math.PI * 52;
    items.forEach((item, idx) => {
      const percent = parseFloat(item.dataset.percent) || 0;
      const ring = item.querySelector('.ring-fg');
      const valueEl = item.querySelector('.skill-value');
      setTimeout(() => {
        if (ring) {
          const offset = circumference - (percent / 100) * circumference;
          ring.style.strokeDashoffset = offset;
        }
        if (valueEl) {
          let cur = 0;
          const step = () => {
            cur += Math.max(1, percent / 40);
            if (cur >= percent) cur = percent;
            valueEl.firstChild.textContent = Math.round(cur);
            if (cur < percent) requestAnimationFrame(step);
          };
          step();
        }
      }, idx * 140);
    });
  }

  /* ------------------------------------------------------------------
     9. Interactive Galaxy — stars + constellations + cursor trail
     ------------------------------------------------------------------ */
  const galaxyCanvas = document.getElementById('galaxy-canvas');
  if (galaxyCanvas) {
    const ctx = galaxyCanvas.getContext('2d');
    let w, h, dpr;
    let stars = [];
    let mouseStars = [];
    let mouse = { x: -9999, y: -9999, active: false };
    const STAR_COUNT = 130;
    const LINK_DIST = 120;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = galaxyCanvas.width = galaxyCanvas.offsetWidth * dpr;
      h = galaxyCanvas.height = galaxyCanvas.offsetHeight * dpr;
      stars = Array.from({ length: STAR_COUNT }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: (Math.random() * 1.3 + 0.4) * dpr,
        vx: (Math.random() - 0.5) * 0.12 * dpr,
        vy: (Math.random() - 0.5) * 0.12 * dpr,
        tw: Math.random() * Math.PI * 2,
      }));
    }

    galaxyCanvas.addEventListener('mousemove', (e) => {
      const rect = galaxyCanvas.getBoundingClientRect();
      mouse.x = (e.clientX - rect.left) * dpr;
      mouse.y = (e.clientY - rect.top) * dpr;
      mouse.active = true;
      if (!reduceMotion) {
        mouseStars.push({
          x: mouse.x, y: mouse.y,
          r: (Math.random() * 1.8 + 1) * dpr,
          life: 1,
        });
        if (mouseStars.length > 160) mouseStars.shift();
      }
    }, { passive: true });
    galaxyCanvas.addEventListener('mouseleave', () => { mouse.active = false; mouse.x = -9999; mouse.y = -9999; });
    galaxyCanvas.addEventListener('touchmove', (e) => {
      const t = e.touches[0]; if (!t) return;
      const rect = galaxyCanvas.getBoundingClientRect();
      mouse.x = (t.clientX - rect.left) * dpr;
      mouse.y = (t.clientY - rect.top) * dpr;
      mouse.active = true;
    }, { passive: true });

    function draw() {
      ctx.clearRect(0, 0, w, h);

      // move + draw stars
      stars.forEach((s) => {
        s.x += s.vx; s.y += s.vy; s.tw += 0.02;
        if (s.x < 0) s.x = w; if (s.x > w) s.x = 0;
        if (s.y < 0) s.y = h; if (s.y > h) s.y = 0;
        const alpha = 0.4 + 0.5 * Math.sin(s.tw);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(210,225,255,${alpha})`;
        ctx.shadowBlur = 5 * dpr;
        ctx.shadowColor = '#9ad8ff';
        ctx.fill();
      });

      // constellation lines between nearby stars
      ctx.lineWidth = 0.6 * dpr;
      for (let i = 0; i < stars.length; i++) {
        for (let j = i + 1; j < stars.length; j++) {
          const dx = stars[i].x - stars[j].x, dy = stars[i].y - stars[j].y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < LINK_DIST * dpr) {
            ctx.strokeStyle = `rgba(154,92,255,${(1 - d / (LINK_DIST * dpr)) * 0.25})`;
            ctx.beginPath();
            ctx.moveTo(stars[i].x, stars[i].y);
            ctx.lineTo(stars[j].x, stars[j].y);
            ctx.stroke();
          }
        }
      }

      // cursor-born glowing stars, fading
      for (let i = mouseStars.length - 1; i >= 0; i--) {
        const m = mouseStars[i];
        m.life -= 0.012;
        if (m.life <= 0) { mouseStars.splice(i, 1); continue; }
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * m.life, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(240,207,130,${m.life})`;
        ctx.shadowBlur = 10 * dpr;
        ctx.shadowColor = '#f0cf82';
        ctx.fill();
      }

      // connect cursor stars to nearby ambient stars for a "you are creating a constellation" feel
      if (mouse.active) {
        stars.forEach((s) => {
          const dx = s.x - mouse.x, dy = s.y - mouse.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < LINK_DIST * 1.4 * dpr) {
            ctx.strokeStyle = `rgba(79,216,255,${(1 - d / (LINK_DIST * 1.4 * dpr)) * 0.35})`;
            ctx.beginPath();
            ctx.moveTo(mouse.x, mouse.y);
            ctx.lineTo(s.x, s.y);
            ctx.stroke();
          }
        });
      }

      requestAnimationFrame(draw);
    }

    function drawStatic() {
      ctx.clearRect(0, 0, w, h);
      stars.forEach((s) => {
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(210,225,255,.7)'; ctx.fill();
      });
    }

    window.addEventListener('resize', resize, { passive: true });
    resize();
    if (!reduceMotion) draw(); else drawStatic();
  }

})();
