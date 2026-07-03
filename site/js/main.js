/* I'm Here for You — motion & interaction
   GSAP + ScrollTrigger + SplitText + Lenis + Web Audio ambient pad.
   All non-essential motion is gated behind prefers-reduced-motion. */

gsap.registerPlugin(ScrollTrigger, SplitText);

/* ---------- smooth scroll (Lenis) ---------- */
var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!reduceMotion && typeof Lenis !== "undefined") {
  var lenis = new Lenis({ duration: 1.25, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
  gsap.ticker.lagSmoothing(0);

  // anchor links route through Lenis so in-page jumps stay smooth
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var target = document.querySelector(a.getAttribute("href"));
      if (target) { e.preventDefault(); lenis.scrollTo(target, { offset: -70 }); }
    });
  });
}

/* ---------- floating WhatsApp appears after the hero ---------- */
var fab = document.querySelector(".fab");
gsap.set(fab, { autoAlpha: 0, y: 16 });
ScrollTrigger.create({
  trigger: "#hero",
  start: "bottom 70%",
  onEnter: function () { gsap.to(fab, { autoAlpha: 1, y: 0, duration: 0.5, ease: "power3.out" }); },
  onLeaveBack: function () { gsap.to(fab, { autoAlpha: 0, y: 16, duration: 0.4, ease: "power2.in" }); }
});

/* ---------- nav border on scroll ---------- */
var nav = document.getElementById("nav");
ScrollTrigger.create({
  start: 60,
  onEnter: function () { nav.classList.add("is-scrolled"); },
  onLeaveBack: function () { nav.classList.remove("is-scrolled"); }
});

/* ---------- motion ---------- */
var mm = gsap.matchMedia();

mm.add("(prefers-reduced-motion: no-preference)", function () {

  /* hero — one choreographed timeline at breathing pace */
  var heroTl = gsap.timeline({ defaults: { ease: "power3.out", duration: 1.1 } });
  heroTl
    .from(".nav", { y: -24, autoAlpha: 0, duration: 0.8 })
    .from(".hero__eyebrow", { y: 18, autoAlpha: 0, duration: 0.7 }, "-=0.4")
    .from(".hero__im", { y: 28, autoAlpha: 0, rotate: -8 }, "-=0.35")
    .from(".hero__line", { yPercent: 60, autoAlpha: 0, stagger: 0.22, duration: 1.2 }, "-=0.7")
    .from(".hero__sub", { y: 24, autoAlpha: 0 }, "-=0.75")
    .from(".hero__ctas .btn", { y: 18, autoAlpha: 0, scale: 0.96, stagger: 0.12, duration: 0.8 }, "-=0.7")
    .from(".hero__pillars span, .hero__pillars i", { y: 12, autoAlpha: 0, stagger: 0.06, duration: 0.5 }, "-=0.5")
    .from(".hero__scrollcue", { autoAlpha: 0, duration: 0.8 }, "-=0.2");

  /* masked line reveals for section titles */
  document.fonts.ready.then(function () {
    document.querySelectorAll(".split-lines").forEach(function (el) {
      var split = SplitText.create(el, { type: "lines", mask: "lines" });
      gsap.from(split.lines, {
        yPercent: 110,
        duration: 1,
        ease: "power4.out",
        stagger: 0.12,
        scrollTrigger: { trigger: el, start: "top 82%", once: true }
      });
    });

  });

  /* "whatever you're carrying" — pinned story deck: each thought arrives
     as a card, settles at its own slight angle, and rests on the last */
  var pinEl = document.querySelector(".stories__pin");
  var cards = gsap.utils.toArray(".story-card");
  if (pinEl && cards.length) {
    pinEl.classList.add("is-stacked");
    var tilts = [-2.2, 1.8, -1.4, 2.4, -1.8, 1.2, 0];

    cards.forEach(function (card, i) {
      gsap.set(card, {
        xPercent: -50,
        yPercent: -50,
        rotation: tilts[i % tilts.length],
        y: i === 0 ? 0 : window.innerHeight
      });
    });

    var deckTl = gsap.timeline({
      scrollTrigger: {
        trigger: pinEl,
        start: "top top",
        end: function () { return "+=" + (cards.length - 1) * window.innerHeight * 0.62; },
        pin: true,
        scrub: 0.9,
        invalidateOnRefresh: true
      }
    });

    // fade the lead + hint slightly as the story deepens
    deckTl.to(".stories__hint", { autoAlpha: 0, duration: 0.6 }, 0.4);

    cards.forEach(function (card, i) {
      if (i === 0) return;
      deckTl.fromTo(card,
        { y: function () { return window.innerHeight; }, rotation: tilts[i % tilts.length] * 3 },
        { y: 0, rotation: tilts[i % tilts.length], duration: 1, ease: "power2.out" }
      );
      // card surface stays opaque (no ghosting through the stack); only its text dims
      deckTl.to(cards[i - 1], { scale: 0.94, y: -14, duration: 1 }, "<");
      deckTl.to(cards[i - 1].children, { opacity: 0.35, duration: 1 }, "<");
    });

    // hold on the closing card for a beat before the pin releases
    deckTl.to({}, { duration: 0.5 });
  }

  /* generic reveals, batched for performance */
  gsap.set(".reveal", { y: 36, autoAlpha: 0 });
  ScrollTrigger.batch(".reveal", {
    start: "top 86%",
    once: true,
    onEnter: function (els) {
      gsap.to(els, { y: 0, autoAlpha: 1, duration: 0.9, ease: "power3.out", stagger: 0.09, overwrite: true });
    }
  });

  /* values row — rise from centre outward */
  gsap.from(".values__item", {
    y: 34, autoAlpha: 0, duration: 0.8, ease: "power3.out",
    stagger: { each: 0.08, from: "center" },
    scrollTrigger: { trigger: ".values__row", start: "top 84%", once: true }
  });

  /* portrait — slow push-in as it enters */
  gsap.from(".about__arch img", {
    scale: 1.18, duration: 1.6, ease: "power3.out",
    scrollTrigger: { trigger: ".about__arch", start: "top 80%", once: true }
  });

  /* music notes — perpetual slow drift, unique per note */
  gsap.utils.toArray(".note").forEach(function (note, i) {
    gsap.to(note, {
      y: gsap.utils.random(-36, -70),
      x: gsap.utils.random(-18, 18),
      rotation: gsap.utils.random(-14, 14),
      duration: gsap.utils.random(7, 12),
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
      delay: i * 0.9
    });
  });

  /* languages — each script fades up in sequence */
  gsap.from(".languages__script", {
    y: 26, autoAlpha: 0, duration: 0.9, ease: "power3.out", stagger: 0.15,
    scrollTrigger: { trigger: ".languages__scripts", start: "top 84%", once: true }
  });

  /* contact glow section — content floats up */
  gsap.from(".contact__actions", {
    y: 36, autoAlpha: 0, duration: 1, ease: "power3.out",
    scrollTrigger: { trigger: ".contact__actions", start: "top 88%", once: true }
  });
});

/* reduced motion: everything simply visible */
mm.add("(prefers-reduced-motion: reduce)", function () {
  gsap.set(".reveal, .story-card, .values__item, .languages__script, .contact__actions", { clearProps: "all", autoAlpha: 1 });
});

/* ---------- ambient sound — generated live, off by default ----------
   A soft three-note pad (C major, low register) with a slow breathing
   swell. No audio file, no licensing, nothing loads until asked. */
(function () {
  var btn = document.getElementById("audio-toggle");
  if (!btn) return;

  var ctx = null, master = null, lfo = null, nodes = [];
  var playing = false;

  function buildPad() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    var lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 720;
    master.connect(lowpass).connect(ctx.destination);

    // slow breathing swell on the master gain (~10s cycle)
    lfo = ctx.createOscillator();
    var lfoGain = ctx.createGain();
    lfo.frequency.value = 0.1;
    lfoGain.gain.value = 0.014;
    lfo.connect(lfoGain).connect(master.gain);
    lfo.start();

    // C3 – G3 – E4, slightly detuned pairs for warmth
    [[130.81, 0.030], [196.0, 0.022], [329.63, 0.010]].forEach(function (n) {
      [-4, 4].forEach(function (detune) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = n[0];
        osc.detune.value = detune;
        g.gain.value = n[1];
        osc.connect(g).connect(master);
        osc.start();
        nodes.push(osc);
      });
    });
  }

  btn.addEventListener("click", function () {
    if (!ctx) buildPad();
    if (ctx.state === "suspended") ctx.resume();

    playing = !playing;
    var now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(playing ? 0.05 : 0, now + (playing ? 2.5 : 1.2));

    btn.classList.toggle("is-playing", playing);
    btn.setAttribute("aria-pressed", String(playing));
    btn.querySelector(".icon-play").style.display = playing ? "none" : "";
    btn.querySelector(".icon-pause").style.display = playing ? "" : "none";
    btn.querySelector(".music__toggle-label").textContent = playing ? "Pause the sound" : "Listen while you read";
  });

  // pause politely when the tab is hidden
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && ctx && playing) {
      var now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.linearRampToValueAtTime(0, now + 0.4);
      playing = false;
      btn.classList.remove("is-playing");
      btn.setAttribute("aria-pressed", "false");
      btn.querySelector(".icon-play").style.display = "";
      btn.querySelector(".icon-pause").style.display = "none";
      btn.querySelector(".music__toggle-label").textContent = "Listen while you read";
    }
  });
})();
