/* ==========================================================================
   Rohan & Manasi — Mobile-First Wedding E-Invite Engine
   - One-stage-per-swipe 900ms cubic-bezier(0.7, 0, 0.2, 1) navigation
   - Live "Time till we meet" countdown to 2 Feb 2027 10:30 AM IST
   - 7 distinct Canvas 2D directors synced to each ceremony's typography:
       1. Opening: Sunlit doorway dust + golden calligraphy pen-nib trail
       2. Mameru: Wet kumkum ink bloom + 24k gold-leaf foil shimmer
       3. Haldi: Buoyant rising turmeric pollen & bougainvillea dust surge
       4. Sangeet: Fairy-light diamond starbursts + musical beat pulses
       5. Marathi Lagna: Sacred rising incense/dhoop light ribbons + samai flame
          aura + parting golden-emerald antarpat light veil (NO sparkles!)
       6. Hastmilap: Warm glowing havan embers floating across the ENTIRE page
       7. Closing: Floating diya & lantern embers + final candle-gold signature
   - Strict rule: NOTHING FALLS on any page.
   ========================================================================== */

(function () {
  'use strict';

  document.documentElement.classList.add('js-ready');

  const scroller = document.getElementById('inviteScroller');
  const stages = Array.from(document.querySelectorAll('.stage'));
  const dotButtons = Array.from(document.querySelectorAll('.dot-rail__btn'));
  const scrollPrompt = document.getElementById('scrollPrompt');
  const motionToggle = document.getElementById('motionToggle');
  const bgMusic = document.getElementById('bgMusic');
  const audioToggle = document.getElementById('audioToggle');

  const openingStage = document.getElementById('page-opening');
  const openingVideo = document.getElementById('openingVideo');
  const coverOverlay = document.getElementById('coverOverlay');

  const STAGE_NAMES = [
    'Blessing',
    'Rohan and Manasi',
    'Mameru',
    'Haldi',
    'Sangeet',
    'Shubh Vivah',
    'Hastmilap',
    'Closing',
  ];

  const TRANSITION_MS = 900;
  const SCROLL_PROMPT_DELAY_MS = 10000;
  const BG_MUSIC_VOLUME = 0.5;
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let openingState = openingStage ? (openingStage.dataset.openingState || 'cover') : 'revealed';
  let activeIndex = 0;
  let isTransitioning = false;
  let wheelLockUntil = 0;
  let userPausedMotion = false;
  let userMutedAudio = false;
  let hasStartedAudio = false;
  let scrollPromptTimer = null;
  let rafId = null;

  /* ------------------------------------------------------------------------
     Background Music Controller (50% volume, plays whenever tab is active)
     ------------------------------------------------------------------------ */
  function syncAudioButton() {
    if (!audioToggle) return;
    audioToggle.setAttribute('aria-pressed', String(userMutedAudio));
    audioToggle.setAttribute(
      'aria-label',
      userMutedAudio ? 'Unmute background music' : 'Mute background music'
    );
    audioToggle.setAttribute('title', userMutedAudio ? 'Unmute music' : 'Mute music');
  }

  function playBgMusic() {
    if (!bgMusic || userMutedAudio || document.hidden) return;
    bgMusic.volume = BG_MUSIC_VOLUME;
    bgMusic.muted = false;
    const p = bgMusic.play();
    if (p && typeof p.catch === 'function') {
      p.catch(function () {});
    }
  }

  function pauseBgMusic() {
    if (bgMusic && !bgMusic.paused) {
      bgMusic.pause();
    }
  }

  if (bgMusic) {
    bgMusic.volume = BG_MUSIC_VOLUME;
  }
  syncAudioButton();

  if (audioToggle) {
    audioToggle.addEventListener('click', function () {
      userMutedAudio = !userMutedAudio;
      if (userMutedAudio) {
        if (bgMusic) bgMusic.muted = true;
        pauseBgMusic();
      } else {
        if (bgMusic) bgMusic.muted = false;
        hasStartedAudio = true;
        playBgMusic();
      }
      syncAudioButton();
    });
  }

  /* ------------------------------------------------------------------------
     10-Second Idle Centered Graphic Scroll Prompt (Stages 0–6 only)
     ------------------------------------------------------------------------ */
  function hideScrollPrompt() {
    if (scrollPromptTimer !== null) {
      clearTimeout(scrollPromptTimer);
      scrollPromptTimer = null;
    }
    if (!scrollPrompt) return;
    scrollPrompt.classList.remove('is-visible');
    scrollPrompt.setAttribute('aria-hidden', 'true');
    scrollPrompt.tabIndex = -1;
  }

  function scheduleScrollPrompt() {
    hideScrollPrompt();
    if (!scrollPrompt || openingState !== 'revealed' || activeIndex >= stages.length - 1) return;

    const targetName = STAGE_NAMES[activeIndex + 1] || 'next page';
    scrollPrompt.setAttribute('aria-label', `Scroll to ${targetName}`);

    scrollPromptTimer = setTimeout(function () {
      scrollPromptTimer = null;
      if (
        openingState === 'revealed' &&
        !isTransitioning &&
        !document.hidden &&
        activeIndex < stages.length - 1
      ) {
        scrollPrompt.classList.add('is-visible');
        scrollPrompt.removeAttribute('aria-hidden');
        scrollPrompt.tabIndex = 0;
      }
    }, SCROLL_PROMPT_DELAY_MS);
  }

  /* ------------------------------------------------------------------------
     Opening Video Director:
     Cover (wax seal) -> Play MP4 (7s, muted) + Start 50% BG Music -> Stage 0 (1a)
     ------------------------------------------------------------------------ */
  function revealOpening() {
    if (openingState === 'revealed') return;
    openingState = 'revealed';
    if (openingStage) openingStage.dataset.openingState = 'revealed';
    if (openingVideo && !openingVideo.paused) {
      openingVideo.pause();
    }
    document.body.classList.remove('is-intro-locked', 'is-cover-active');
    setActiveStage(0);
  }

  function startOpeningVideo() {
    if (openingState !== 'cover') return;

    // Unlock and start 50% background music directly inside the user tap gesture
    document.body.classList.remove('is-cover-active');
    hasStartedAudio = true;
    playBgMusic();

    if (reducedMotionQuery.matches || !openingVideo) {
      revealOpening();
      return;
    }

    openingState = 'playing';
    if (openingStage) openingStage.dataset.openingState = 'playing';

    try {
      openingVideo.currentTime = 0;
    } catch (_) {}

    openingVideo.muted = true;
    const playPromise = openingVideo.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(function () {
        revealOpening();
      });
    }
  }

  if (openingStage && openingState === 'cover') {
    document.body.classList.add('is-intro-locked', 'is-cover-active');
  }

  if (coverOverlay) {
    coverOverlay.addEventListener('click', startOpeningVideo);
    coverOverlay.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        startOpeningVideo();
      }
    });
  }

  if (openingVideo) {
    openingVideo.addEventListener('ended', revealOpening);
    openingVideo.addEventListener('timeupdate', function () {
      if (
        openingState === 'playing' &&
        openingVideo.duration > 0 &&
        openingVideo.currentTime >= openingVideo.duration - 0.05
      ) {
        revealOpening();
      }
    });
    openingVideo.addEventListener('error', function () {
      if (openingState === 'playing') revealOpening();
    });
  }

  /* ------------------------------------------------------------------------
     Live Countdown: "Time till we meet" -> 2nd February 2027, 7:00 AM IST
     ------------------------------------------------------------------------ */
  const TARGET_EPOCH = new Date('2027-02-02T07:00:00+05:30').getTime();
  const cdDays = document.getElementById('cdDays');
  const cdHours = document.getElementById('cdHours');
  const cdMins = document.getElementById('cdMins');
  const cdSecs = document.getElementById('cdSecs');
  const countdownGrid = document.getElementById('countdownGrid');

  function updateCountdown() {
    if (!cdDays || !cdHours || !cdMins || !cdSecs) return;
    const diff = TARGET_EPOCH - Date.now();
    if (diff <= 0) {
      if (countdownGrid) {
        countdownGrid.innerHTML = '<span class="countdown-num" style="font-size:clamp(16px,4.4cqi,21px)">The celebrations have begun</span>';
      }
      return;
    }
    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;

    cdDays.textContent = String(days);
    cdHours.textContent = String(hours).padStart(2, '0');
    cdMins.textContent = String(mins).padStart(2, '0');
    cdSecs.textContent = String(secs).padStart(2, '0');
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* ------------------------------------------------------------------------
     Cubic-Bezier Easing Helpers
     ------------------------------------------------------------------------ */
  function cubicBezier(p1x, p1y, p2x, p2y) {
    function sampleX(t) {
      return ((1 - 3 * p2x + 3 * p1x) * t + (3 * p2x - 6 * p1x)) * t * t + 3 * p1x * t;
    }
    function sampleY(t) {
      return ((1 - 3 * p2y + 3 * p1y) * t + (3 * p2y - 6 * p1y)) * t * t + 3 * p1y * t;
    }
    function sampleSlopeX(t) {
      return (3 * (1 - 3 * p2x + 3 * p1x) * t + 2 * (3 * p2x - 6 * p1x)) * t + 3 * p1x;
    }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 6; i++) {
        const err = sampleX(t) - x;
        const d = sampleSlopeX(t);
        if (Math.abs(err) < 1e-5 || Math.abs(d) < 1e-6) break;
        t -= err / d;
      }
      return sampleY(Math.max(0, Math.min(1, t)));
    };
  }

  const easeStage = cubicBezier(0.7, 0, 0.2, 1);
  const easeCalligraphy = cubicBezier(0.28, 0.08, 0.22, 1);
  const easeOutExpo = cubicBezier(0.16, 1, 0.3, 1);

  /* ------------------------------------------------------------------------
     Stage Activation & Synchronization
     ------------------------------------------------------------------------ */
  function setActiveStage(index) {
    const clamped = Math.max(0, Math.min(stages.length - 1, index));
    activeIndex = clamped;
    document.body.dataset.activePage = String(clamped);

    stages.forEach((stage, i) => {
      const isNow = i === clamped;
      if (isNow) {
        stage.classList.remove('is-active');
        void stage.offsetWidth;
        stage.classList.add('is-active');
      } else {
        stage.classList.remove('is-active');
      }
    });

    dotButtons.forEach((btn, i) => {
      const current = i === clamped;
      btn.classList.toggle('is-current', current);
      if (current) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    });

    scheduleScrollPrompt();
    startCeremonyParticles(clamped);
  }

  function goToStage(targetIndex) {
    if (openingState !== 'revealed') return;
    const clamped = Math.max(0, Math.min(stages.length - 1, targetIndex));
    if (clamped === activeIndex && !isTransitioning) return;

    hideScrollPrompt();
    const targetTop = stages[clamped].offsetTop;

    if (reducedMotionQuery.matches) {
      scroller.scrollTop = targetTop;
      setActiveStage(clamped);
      return;
    }

    isTransitioning = true;
    wheelLockUntil = performance.now() + TRANSITION_MS + 80;
    scroller.style.scrollSnapType = 'none';

    const startTop = scroller.scrollTop;
    const distance = targetTop - startTop;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startTime) / TRANSITION_MS);
      scroller.scrollTop = startTop + distance * easeStage(progress);

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        scroller.scrollTop = targetTop;
        scroller.style.scrollSnapType = 'y mandatory';
        isTransitioning = false;
        setActiveStage(clamped);
      }
    }

    requestAnimationFrame(step);
  }

  /* ------------------------------------------------------------------------
     Navigation Inputs
     ------------------------------------------------------------------------ */
  scroller.addEventListener(
    'wheel',
    function (e) {
      if (e.ctrlKey || e.metaKey) return;
      if (openingState !== 'revealed') {
        e.preventDefault();
        return;
      }
      if (Math.abs(e.deltaY) < 6) return;
      e.preventDefault();
      const now = performance.now();
      if (isTransitioning || now < wheelLockUntil) return;
      goToStage(activeIndex + (e.deltaY > 0 ? 1 : -1));
    },
    { passive: false }
  );

  let scrollSettleTimer = null;

  function onScrollSettled() {
    scrollSettleTimer = null;
    if (isTransitioning || openingState !== 'revealed') return;

    // Sync activeIndex to the closest stage in case mobile touch momentum skipped an observer frame
    let nearest = activeIndex;
    let bestDist = Infinity;
    for (let i = 0; i < stages.length; i++) {
      const dist = Math.abs(scroller.scrollTop - stages[i].offsetTop);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = i;
      }
    }

    if (nearest !== activeIndex) {
      setActiveStage(nearest);
    } else {
      scheduleScrollPrompt();
    }
  }

  scroller.addEventListener(
    'scroll',
    function () {
      if (isTransitioning || openingState !== 'revealed') return;
      hideScrollPrompt();
      if (scrollSettleTimer !== null) clearTimeout(scrollSettleTimer);
      scrollSettleTimer = setTimeout(onScrollSettled, 200);
    },
    { passive: true }
  );

  scroller.addEventListener('scrollend', function () {
    if (isTransitioning || openingState !== 'revealed') return;
    if (scrollSettleTimer !== null) {
      clearTimeout(scrollSettleTimer);
      scrollSettleTimer = null;
    }
    onScrollSettled();
  });

  window.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (openingState !== 'revealed') return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) {
      e.preventDefault();
      if (!isTransitioning) goToStage(activeIndex + 1);
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) {
      e.preventDefault();
      if (!isTransitioning) goToStage(activeIndex - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      if (!isTransitioning) goToStage(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      if (!isTransitioning) goToStage(stages.length - 1);
    }
  });

  dotButtons.forEach((btn) => {
    btn.addEventListener('click', function () {
      const idx = Number(btn.dataset.target);
      if (!Number.isNaN(idx)) goToStage(idx);
    });
  });

  if (scrollPrompt) {
    scrollPrompt.addEventListener('click', function () {
      hideScrollPrompt();
      if (activeIndex < stages.length - 1) {
        goToStage(activeIndex + 1);
      }
    });
  }

  const stageObserver = new IntersectionObserver(
    (entries) => {
      if (isTransitioning) return;
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.62) {
          const idx = Number(entry.target.dataset.index);
          if (!Number.isNaN(idx) && idx !== activeIndex) {
            setActiveStage(idx);
          }
        }
      }
    },
    { root: scroller, threshold: [0.62] }
  );

  stages.forEach((stage) => stageObserver.observe(stage));

  /* ------------------------------------------------------------------------
     Canvas Primitives: Soft Orbs, Diamond Glints, Gold Foil, Glowing Embers,
     and Ethereal Incense / Zari Silk Ribbons
     ------------------------------------------------------------------------ */
  function drawSoftOrb(ctx, x, y, r, rgb, alpha) {
    if (alpha <= 0.01) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
    g.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
    g.addColorStop(0.45, `rgba(${rgb}, ${(alpha * 0.45).toFixed(3)})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGlowingEmber(ctx, x, y, r, alpha) {
    if (alpha <= 0.01) return;
    // Delicate warm flame aura
    const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 3.1);
    halo.addColorStop(0, `rgba(255, 232, 174, ${(alpha * 0.92).toFixed(3)})`);
    halo.addColorStop(0.32, `rgba(246, 152, 46, ${(alpha * 0.58).toFixed(3)})`);
    halo.addColorStop(0.68, `rgba(212, 82, 26, ${(alpha * 0.2).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(212, 82, 26, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.1, 0, Math.PI * 2);
    ctx.fill();

    // Subtle glowing ember core
    ctx.fillStyle = `rgba(255, 244, 212, ${(alpha * 0.9).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.65, r * 0.42), 0, Math.PI * 2);
    ctx.fill();
  }

  function drawDiamondStar(ctx, x, y, size, rgb, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.translate(x, y);
    drawSoftOrb(ctx, 0, 0, size * 0.75, rgb, alpha * 0.55);
    ctx.fillStyle = `rgba(${rgb}, ${Math.min(1, alpha * 1.15).toFixed(3)})`;
    ctx.beginPath();
    const inner = size * 0.18;
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(inner, -inner, size, 0);
    ctx.quadraticCurveTo(inner, inner, 0, size);
    ctx.quadraticCurveTo(-inner, inner, -size, 0);
    ctx.quadraticCurveTo(-inner, -inner, 0, -size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGoldFoilFleck(ctx, x, y, r, rot, rgb, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.2);
    ctx.lineTo(r * 0.9, -r * 0.2);
    ctx.lineTo(r * 0.3, r * 1.1);
    ctx.lineTo(-r * 0.9, r * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Flowing curling incense / morning mist ribbon for Marathi Lagna (no sparkles!)
  function drawIncenseRibbon(ctx, baseX, baseY, height, amp, freq, phase, width, rgb, alpha) {
    if (alpha <= 0.006) return;
    const steps = 28;
    const grad = ctx.createLinearGradient(baseX, baseY, baseX, baseY - height);
    grad.addColorStop(0, `rgba(${rgb}, 0)`);
    grad.addColorStop(0.18, `rgba(${rgb}, ${alpha.toFixed(3)})`);
    grad.addColorStop(0.68, `rgba(${rgb}, ${(alpha * 0.7).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);

    ctx.save();
    ctx.strokeStyle = grad;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const p = i / steps;
      const y = baseY - p * height;
      const sway = Math.sin(p * freq + phase) * amp * (0.35 + p * 0.85);
      const x = baseX + sway;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function getRelativeBox(stage, selector) {
    const el = stage.querySelector(selector);
    if (!el) return null;
    const s = stage.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (!s.width || !s.height || !r.width) return null;
    return {
      x: r.left - s.left,
      y: r.top - s.top,
      w: r.width,
      h: r.height,
      cx: r.left - s.left + r.width / 2,
      cy: r.top - s.top + r.height / 2,
    };
  }

  function stopParticles() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function clearCanvas(canvas) {
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  /* ------------------------------------------------------------------------
     7 Distinct Ceremony Particle Directors — Synced to Typography
     ------------------------------------------------------------------------ */
  function startCeremonyParticles(stageIndex) {
    stopParticles();

    stages.forEach((st, i) => {
      const c = st.querySelector('.stage__particles');
      if (c && i !== stageIndex) clearCanvas(c);
    });

    if (reducedMotionQuery.matches || userPausedMotion || document.hidden) {
      const activeCanvas = stages[stageIndex]?.querySelector('.stage__particles');
      if (activeCanvas) clearCanvas(activeCanvas);
      return;
    }

    const stage = stages[stageIndex];
    if (!stage) return;
    const canvas = stage.querySelector('.stage__particles');
    if (!canvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = stage.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const mode = stage.dataset.particles;
    const startTime = performance.now();

    const ambient = [];
    const trailSparks = [];
    const copyBox = getRelativeBox(stage, '.copy-zone');

    function capIfOverText(x, y, alpha, limit = 0.28) {
      if (!copyBox) return alpha;
      if (
        x >= copyBox.x &&
        x <= copyBox.x + copyBox.w &&
        y >= copyBox.y &&
        y <= copyBox.y + copyBox.h
      ) {
        return Math.min(alpha, limit);
      }
      return alpha;
    }

    if (mode === 'opening-blessing' || mode === 'opening-couple') {
      for (let i = 0; i < 42; i++) {
        ambient.push({
          x: Math.random() * w * 0.56,
          y: h * (0.2 + Math.random() * 0.74),
          r: 1.4 + Math.random() * 2.5,
          vy: 0.16 + Math.random() * 0.28,
          vx: 0.08 + Math.random() * 0.14,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.34 + Math.random() * 0.36,
          rgb: i % 3 === 0 ? '234, 182, 86' : '212, 152, 62',
        });
      }
    } else if (mode === 'mameru') {
      for (let i = 0; i < 40; i++) {
        const nearBottom = i < 28;
        ambient.push({
          x: nearBottom ? w * (0.34 + Math.random() * 0.62) : w * (0.12 + Math.random() * 0.78),
          y: nearBottom ? h * (0.50 + Math.random() * 0.44) : h * (0.14 + Math.random() * 0.38),
          r: 2.0 + Math.random() * 2.8,
          phase: Math.random() * Math.PI * 2,
          speed: 0.016 + Math.random() * 0.026,
          rot: Math.random() * Math.PI,
          isStar: i % 3 === 0,
          alpha: 0.42 + Math.random() * 0.4,
          rgb: i % 4 === 0 ? '186, 56, 72' : '212, 158, 52',
        });
      }
    } else if (mode === 'haldi') {
      for (let i = 0; i < 48; i++) {
        const isRose = i % 5 === 0;
        ambient.push({
          x: isRose ? w * (0.58 + Math.random() * 0.38) : w * (0.06 + Math.random() * 0.88),
          y: h * (0.28 + Math.random() * 0.72),
          r: 1.6 + Math.random() * 3.4,
          vy: 0.18 + Math.random() * 0.34,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.36 + Math.random() * 0.38,
          rgb: isRose ? '194, 52, 108' : i % 2 === 0 ? '224, 152, 16' : '242, 186, 48',
        });
      }
    } else if (mode === 'sangeet') {
      for (let i = 0; i < 52; i++) {
        const onPergola = i < 36;
        ambient.push({
          x: onPergola ? w * (0.56 + Math.random() * 0.42) : w * (0.06 + Math.random() * 0.88),
          y: onPergola ? h * (0.04 + Math.random() * 0.72) : h * (0.66 + Math.random() * 0.28),
          r: 2.2 + Math.random() * 4.2,
          phase: Math.random() * Math.PI * 2,
          speed: 0.022 + Math.random() * 0.036,
          isStar: i % 2 === 0,
          alpha: 0.48 + Math.random() * 0.48,
          rgb: i % 6 === 0 ? '242, 162, 198' : '252, 218, 136',
        });
      }
    } else if (mode === 'marathi') {
      // Sacred morning incense/dhoop wisps rising from the lit brass samai lamp & courtyard edges (ZERO sparkles!)
      ambient.push(
        // Main curling wisps rising straight from the lit 5-wick brass samai lamp (~x: 65%, y: 60%)
        { baseX: w * 0.65, baseY: h * 0.60, height: h * 0.46, amp: 16, freq: 5.2, speed: 0.85, phase: 0.0, width: 10, rgb: '246, 232, 194', alpha: 0.22 },
        { baseX: w * 0.67, baseY: h * 0.59, height: h * 0.42, amp: 20, freq: 4.5, speed: 0.72, phase: 1.8, width: 6,  rgb: '234, 194, 112', alpha: 0.18 },
        { baseX: w * 0.63, baseY: h * 0.61, height: h * 0.50, amp: 13, freq: 6.0, speed: 0.95, phase: 3.1, width: 14, rgb: '252, 248, 236', alpha: 0.16 },
        // Soft morning mist & zari light veils drifting gently near the twin teak pillars
        { baseX: w * 0.18, baseY: h * 0.70, height: h * 0.52, amp: 14, freq: 3.8, speed: 0.55, phase: 0.9, width: 18, rgb: '218, 236, 224', alpha: 0.18 },
        { baseX: w * 0.22, baseY: h * 0.68, height: h * 0.46, amp: 12, freq: 4.4, speed: 0.65, phase: 2.5, width: 8,  rgb: '218, 178, 92',  alpha: 0.12 },
        { baseX: w * 0.82, baseY: h * 0.68, height: h * 0.50, amp: 14, freq: 4.0, speed: 0.58, phase: 4.2, width: 18, rgb: '218, 236, 224', alpha: 0.18 },
        { baseX: w * 0.78, baseY: h * 0.66, height: h * 0.44, amp: 11, freq: 4.6, speed: 0.68, phase: 5.1, width: 7,  rgb: '218, 178, 92',  alpha: 0.12 }
      );
    } else if (mode === 'hastmilap') {
      // 30 delicate havan embers drifting gently across the whole page
      for (let i = 0; i < 30; i++) {
        ambient.push({
          x: w * (0.04 + Math.random() * 0.92),
          y: h * (0.04 + Math.random() * 0.94),
          r: 0.9 + Math.random() * 1.5,
          vy: 0.16 + Math.random() * 0.28,
          swayAmp: 0.16 + Math.random() * 0.32,
          swayFreq: 0.55 + Math.random() * 0.85,
          phase: Math.random() * Math.PI * 2,
          flickerSpeed: 1.4 + Math.random() * 2.0,
          alpha: 0.24 + Math.random() * 0.28,
        });
      }
    } else if (mode === 'closing') {
      for (let i = 0; i < 44; i++) {
        ambient.push({
          x: w * (0.12 + Math.random() * 0.78),
          y: h * (0.48 + Math.random() * 0.48),
          r: 1.6 + Math.random() * 2.8,
          vy: 0.16 + Math.random() * 0.28,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.44 + Math.random() * 0.42,
          rgb: i % 3 === 0 ? '252, 214, 128' : '238, 166, 68',
        });
      }
    }

    function emitPenSpark(x, y, rgb, vxBias = 0) {
      trailSparks.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 14,
        vx: vxBias + (Math.random() - 0.5) * 0.45,
        vy: -(0.28 + Math.random() * 0.55),
        r: 1.4 + Math.random() * 2.2,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.65,
        rgb,
        isStar: Math.random() < 0.35,
      });
    }

    let lastFrame = startTime;
    const beatFired = { b1: false, b2: false };

    function tick(now) {
      if (document.hidden || userPausedMotion || reducedMotionQuery.matches) {
        rafId = null;
        return;
      }

      const dt = Math.min(0.05, (now - lastFrame) / 1000);
      lastFrame = now;
      const elapsed = (now - startTime) / 1000;

      ctx.clearRect(0, 0, w, h);

      /* --------------------------------------------------------------------
         1. TYPOGRAPHY-SYNCHRONIZED EFFECTS
         -------------------------------------------------------------------- */
      if (mode === 'opening-couple') {
        if (elapsed >= 0.2 && elapsed <= 1.9) {
          const box = getRelativeBox(stage, '#nameRohan');
          if (box) {
            const p = easeCalligraphy((elapsed - 0.2) / 1.7);
            const nibX = box.x + box.w * p;
            const nibY = box.cy + Math.sin(p * Math.PI * 4) * (box.h * 0.16);
            drawDiamondStar(ctx, nibX, nibY, 6.5, '228, 174, 68', 0.72);
            if (Math.random() < 0.75) emitPenSpark(nibX, nibY, '226, 168, 62', 0.15);
          }
        }
        if (elapsed >= 1.6 && elapsed <= 3.3) {
          const box = getRelativeBox(stage, '#nameManasi');
          if (box) {
            const p = easeCalligraphy((elapsed - 1.6) / 1.7);
            const nibX = box.x + box.w * p;
            const nibY = box.cy + Math.cos(p * Math.PI * 4) * (box.h * 0.16);
            drawDiamondStar(ctx, nibX, nibY, 6.5, '228, 174, 68', 0.72);
            if (Math.random() < 0.75) emitPenSpark(nibX, nibY, '226, 168, 62', 0.15);
          }
        }
      } else if (mode === 'mameru') {
        if (elapsed >= 0.45 && elapsed <= 2.25) {
          const box = getRelativeBox(stage, '#heading-mameru');
          if (box) {
            const p = easeCalligraphy((elapsed - 0.45) / 1.8);
            const frontX = box.x + box.w * p;
            const frontY = box.cy + (Math.random() - 0.5) * (box.h * 0.42);
            drawDiamondStar(ctx, frontX, box.cy, 7, '218, 166, 56', 0.65);
            if (Math.random() < 0.85) {
              emitPenSpark(frontX, frontY, Math.random() < 0.35 ? '186, 46, 62' : '222, 168, 54', 0.1);
            }
          }
        }
      } else if (mode === 'haldi') {
        if (elapsed >= 0.45 && elapsed <= 2.45) {
          const box = getRelativeBox(stage, '#heading-haldi');
          if (box && Math.random() < 0.65) {
            const sx = box.x + Math.random() * box.w;
            const sy = box.y + box.h * (0.65 + Math.random() * 0.45);
            emitPenSpark(sx, sy, Math.random() < 0.25 ? '206, 56, 114' : '238, 174, 24', 0);
          }
        }
      } else if (mode === 'sangeet') {
        if (elapsed >= 0.45 && elapsed <= 2.15) {
          const box = getRelativeBox(stage, '#heading-sangeet');
          if (box) {
            const p = easeCalligraphy((elapsed - 0.45) / 1.7);
            const sx = box.x + box.w * p;
            drawDiamondStar(ctx, sx, box.cy, 9.5, '255, 232, 162', 0.85);
            if (Math.random() < 0.85) {
              emitPenSpark(sx, box.cy + (Math.random() - 0.5) * box.h * 0.45, '252, 222, 144', 0.2);
            }
          }
        }
        const triggerBeatBurst = (key, time, selector) => {
          if (!beatFired[key] && elapsed >= time) {
            beatFired[key] = true;
            const box = getRelativeBox(stage, selector);
            if (box) {
              for (let k = 0; k < 8; k++) {
                emitPenSpark(
                  box.x + (box.w * (k + 0.5)) / 8,
                  box.cy,
                  k % 2 === 0 ? '252, 222, 144' : '242, 172, 204',
                  0
                );
              }
            }
          }
        };
        triggerBeatBurst('b1', 2.15, '.anim-beat-1');
        triggerBeatBurst('b2', 2.75, '.anim-beat-2');
      } else if (mode === 'marathi') {
        // Synced soft translucent golden-emerald antarpat veil curtains parting outward (ZERO sparkles!)
        if (elapsed >= 0.45 && elapsed <= 2.45) {
          const box = getRelativeBox(stage, '#heading-marathi');
          if (box) {
            const p = easeOutExpo(Math.min(1, (elapsed - 0.45) / 1.9));
            const fade = Math.sin(p * Math.PI);
            const halfSpan = (box.w * 0.52) * p;
            const drawVeilEdge = (edgeX) => {
              const veil = ctx.createLinearGradient(edgeX - 24, box.y, edgeX + 24, box.y);
              veil.addColorStop(0, 'rgba(218, 178, 92, 0)');
              veil.addColorStop(0.5, `rgba(218, 178, 92, ${(fade * 0.24).toFixed(3)})`);
              veil.addColorStop(1, 'rgba(15, 71, 49, 0)');
              ctx.fillStyle = veil;
              ctx.fillRect(edgeX - 24, box.y - 16, 48, box.h + 32);
            };
            drawVeilEdge(box.cx - halfSpan);
            drawVeilEdge(box.cx + halfSpan);
          }
        }
      } else if (mode === 'hastmilap') {
        // Synced diagonal warm firelight sweep across Hastmilap (0.45s -> 2.30s)
        if (elapsed >= 0.45 && elapsed <= 2.30) {
          const box = getRelativeBox(stage, '#heading-hastmilap');
          if (box) {
            const p = easeCalligraphy((elapsed - 0.45) / 1.85);
            const sx = box.x + box.w * p;
            const beam = ctx.createLinearGradient(sx - 28, box.y - 20, sx + 28, box.y + box.h + 20);
            beam.addColorStop(0, 'rgba(255, 200, 108, 0)');
            beam.addColorStop(0.5, 'rgba(255, 200, 108, 0.26)');
            beam.addColorStop(1, 'rgba(255, 200, 108, 0)');
            ctx.fillStyle = beam;
            ctx.fillRect(sx - 30, box.y - 12, 60, box.h + 24);
          }
        }
      } else if (mode === 'closing') {
        if (elapsed >= 1.60 && elapsed <= 3.30) {
          const box = getRelativeBox(stage, '#heading-closing');
          if (box) {
            const p = easeCalligraphy((elapsed - 1.60) / 1.7);
            const nibX = box.x + box.w * p;
            const nibY = box.cy + Math.sin(p * Math.PI * 3) * (box.h * 0.14);
            drawDiamondStar(ctx, nibX, nibY, 7, '252, 212, 126', 0.78);
            if (Math.random() < 0.8) emitPenSpark(nibX, nibY, '248, 192, 92', 0.12);
          }
        }
      }

      /* --------------------------------------------------------------------
         2. EPHEMERAL SYNCED SPARKS (Strictly Rising)
         -------------------------------------------------------------------- */
      for (let i = trailSparks.length - 1; i >= 0; i--) {
        const s = trailSparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          trailSparks.splice(i, 1);
          continue;
        }
        s.x += s.vx;
        s.y += s.vy;
        const lifeNorm = 1 - s.life / s.maxLife;
        const alpha = Math.sin(lifeNorm * Math.PI) * 0.62;
        if (s.isStar) {
          drawDiamondStar(ctx, s.x, s.y, s.r * 2.1, s.rgb, alpha);
        } else {
          drawSoftOrb(ctx, s.x, s.y, s.r, s.rgb, alpha);
        }
      }

      /* --------------------------------------------------------------------
         3. PER-CEREMONY AMBIENT DIRECTORS
         -------------------------------------------------------------------- */
      if (mode === 'opening-blessing' || mode === 'opening-couple') {
        for (const p of ambient) {
          p.y -= p.vy;
          p.x += p.vx + Math.sin(elapsed * 0.9 + p.phase) * 0.14;
          if (p.y < h * 0.14 || p.x > w * 0.92) {
            p.x = Math.random() * w * 0.42;
            p.y = h * (0.72 + Math.random() * 0.24);
          }
          let a = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * 1.4 + p.phase))) * p.alpha;
          a = capIfOverText(p.x, p.y, a, 0.24);
          drawSoftOrb(ctx, p.x, p.y, p.r, p.rgb, a);
        }
      } else if (mode === 'mameru') {
        for (const p of ambient) {
          p.phase += p.speed;
          const dx = p.x + Math.cos(elapsed * 0.6 + p.phase) * 1.6;
          const dy = p.y + Math.sin(elapsed * 0.8 + p.phase) * 2.0;
          let a = (0.2 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(p.phase * 2.1), 2)) * p.alpha;
          a = capIfOverText(dx, dy, a, 0.24);
          if (p.isStar) drawDiamondStar(ctx, dx, dy, p.r * 1.65, p.rgb, a);
          else drawGoldFoilFleck(ctx, dx, dy, p.r, p.rot + elapsed * 0.3, p.rgb, a * 0.85);
        }
      } else if (mode === 'haldi') {
        const warmBoost = elapsed >= 0.45 && elapsed <= 2.45 ? 1.55 : 1.0;
        for (const p of ambient) {
          p.y -= p.vy * warmBoost;
          p.x += Math.sin(elapsed * 1.1 + p.phase) * 0.28;
          if (p.y < h * 0.1) {
            p.y = h * (0.86 + Math.random() * 0.12);
            p.x = w * (0.06 + Math.random() * 0.88);
          }
          let a = (0.38 + 0.62 * (0.5 + 0.5 * Math.sin(elapsed * 1.6 + p.phase))) * p.alpha;
          a = capIfOverText(p.x, p.y, a, 0.26);
          drawSoftOrb(ctx, p.x, p.y, p.r, p.rgb, a);
        }
      } else if (mode === 'sangeet') {
        const beatGlow =
          Math.exp(-Math.pow((elapsed - 2.15) * 3.5, 2)) +
          Math.exp(-Math.pow((elapsed - 2.75) * 3.5, 2));
        for (const p of ambient) {
          p.phase += p.speed;
          const dx = p.x + Math.cos(elapsed * 0.5 + p.phase) * 1.2;
          const dy = p.y + Math.sin(elapsed * 0.7 + p.phase) * 1.8;
          let a =
            (0.22 + 0.78 * Math.pow(0.5 + 0.5 * Math.sin(p.phase * 2.2), 2)) *
            p.alpha *
            (1 + beatGlow * 0.45);
          a = Math.min(0.95, capIfOverText(dx, dy, a, 0.26));
          if (p.isStar) drawDiamondStar(ctx, dx, dy, p.r * (1.25 + beatGlow * 0.3), p.rgb, a);
          else drawSoftOrb(ctx, dx, dy, p.r, p.rgb, a * 0.85);
        }
      } else if (mode === 'marathi') {
        // Warm breathing flame halo around the 5-wick brass samai lamp
        const flameBreath = 0.5 + 0.5 * Math.sin(elapsed * 3.1);
        drawSoftOrb(ctx, w * 0.65, h * 0.615, 22 + flameBreath * 7, '252, 212, 118', 0.24 + flameBreath * 0.1);
        drawSoftOrb(ctx, w * 0.65, h * 0.615, 10 + flameBreath * 3, '255, 240, 186', 0.32 + flameBreath * 0.1);

        // Ethereal curling sacred incense & morning mist ribbons (ZERO sparkles!)
        for (const rib of ambient) {
          const wavePhase = rib.phase - elapsed * rib.speed;
          const breathAlpha = rib.alpha * (0.72 + 0.28 * Math.sin(elapsed * 0.9 + rib.phase));
          drawIncenseRibbon(
            ctx,
            rib.baseX,
            rib.baseY,
            rib.height,
            rib.amp,
            rib.freq,
            wavePhase,
            rib.width,
            rib.rgb,
            breathAlpha
          );
        }
      } else if (mode === 'hastmilap') {
        // Gentle breathing firelight halo over the sacred havan kund fire
        const fireBreath = 0.5 + 0.5 * Math.sin(elapsed * 2.8);
        drawSoftOrb(ctx, w * 0.46, h * 0.77, 28 + fireBreath * 7, '255, 168, 52', 0.12 + fireBreath * 0.06);
        drawSoftOrb(ctx, w * 0.46, h * 0.77, 13 + fireBreath * 4, '255, 232, 152', 0.15 + fireBreath * 0.06);

        // Soft surge as Hastmilap illuminates (0.45s -> 2.30s)
        const surge = elapsed >= 0.45 && elapsed <= 2.30 ? 1.25 : 1.0;

        // Delicate havan embers drifting across the whole page
        for (const p of ambient) {
          p.y -= p.vy * surge;
          p.x += Math.sin(elapsed * p.swayFreq + p.phase) * p.swayAmp;

          if (p.y < -12) {
            p.y = h + 8 + Math.random() * 24;
            p.x = w * (0.04 + Math.random() * 0.92);
          }
          if (p.x < 4) p.x = w - 6;
          if (p.x > w - 4) p.x = 6;

          const flicker = 0.48 + 0.52 * (0.5 + 0.5 * Math.sin(elapsed * p.flickerSpeed + p.phase));
          let a = p.alpha * flicker;
          if (p.y < h * 0.08) a *= Math.max(0, p.y / (h * 0.08));
          a = capIfOverText(p.x, p.y, a, 0.16);

          drawGlowingEmber(ctx, p.x, p.y, p.r, a);
        }
      } else if (mode === 'closing') {
        const breath = 0.5 + 0.5 * Math.sin(elapsed * 2.4);
        drawSoftOrb(ctx, w * 0.34, h * 0.84, 24 + breath * 6, '252, 198, 96', 0.14 + breath * 0.06);
        drawSoftOrb(ctx, w * 0.66, h * 0.64, 22 + breath * 5, '252, 206, 114', 0.15 + breath * 0.07);
        drawSoftOrb(ctx, w * 0.73, h * 0.74, 18 + breath * 4, '252, 200, 102', 0.13 + breath * 0.06);

        for (const p of ambient) {
          p.y -= p.vy;
          p.x += Math.sin(elapsed * 0.85 + p.phase) * 0.22;
          if (p.y < h * 0.14) {
            p.y = h * (0.76 + Math.random() * 0.2);
            p.x = w * (0.14 + Math.random() * 0.72);
          }
          let a = (0.34 + 0.66 * (0.5 + 0.5 * Math.sin(elapsed * 1.6 + p.phase))) * p.alpha;
          a = capIfOverText(p.x, p.y, a, 0.25);
          drawSoftOrb(ctx, p.x, p.y, p.r, p.rgb, a);
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------
     Motion Toggle, Visibility & Resize Handling
     ------------------------------------------------------------------------ */
  if (motionToggle) {
    motionToggle.addEventListener('click', function () {
      userPausedMotion = !userPausedMotion;
      motionToggle.setAttribute('aria-pressed', String(userPausedMotion));
      motionToggle.setAttribute(
        'aria-label',
        userPausedMotion ? 'Resume ambient light particles' : 'Pause ambient light particles'
      );
      startCeremonyParticles(activeIndex);
    });
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      stopParticles();
      pauseBgMusic();
      hideScrollPrompt();
    } else {
      if (hasStartedAudio && !userMutedAudio) playBgMusic();
      if (openingState === 'revealed') {
        startCeremonyParticles(activeIndex);
        scheduleScrollPrompt();
      }
    }
  });

  window.addEventListener('pagehide', pauseBgMusic);
  window.addEventListener('pageshow', function () {
    if (!document.hidden && hasStartedAudio && !userMutedAudio) {
      playBgMusic();
    }
  });

  window.addEventListener('resize', function () {
    if (!isTransitioning && stages[activeIndex]) {
      scroller.scrollTop = stages[activeIndex].offsetTop;
    }
    if (openingState === 'revealed') startCeremonyParticles(activeIndex);
  });

  reducedMotionQuery.addEventListener('change', () => {
    if (openingState === 'revealed') startCeremonyParticles(activeIndex);
  });

  // Start on cover screen if present; otherwise reveal Stage 0 directly
  if (openingState === 'revealed') {
    setActiveStage(0);
  }
})();
