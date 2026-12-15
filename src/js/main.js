(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  document.documentElement.classList.add("js");

  /* Hero 3D scene: follows the pointer and tilts back as you scroll.
     Values ease toward their targets each frame; the loop stops once settled. */
  const scene = document.getElementById("hero-scene");
  const stage = scene && scene.querySelector(".stage");
  const scenePlatform = document.getElementById("scene-platform");

  if (stage && !reduceMotion) {
    const hero = scene.closest(".hero");
    const s = { tx: 0, ty: 0, cx: 0, cy: 0, sc: 0, cs: 0 };
    let raf = 0;
    let visible = true;

    const render = () => {
      s.cx += (s.tx - s.cx) * 0.08;
      s.cy += (s.ty - s.cy) * 0.08;
      s.cs += (s.sc - s.cs) * 0.12;
      stage.style.setProperty("--tilt-x", `${(s.cx + s.cs * 14).toFixed(3)}deg`);
      stage.style.setProperty("--tilt-y", `${s.cy.toFixed(3)}deg`);
      stage.style.setProperty("--sz", `${(-s.cs * 180).toFixed(1)}px`);
      const moving = Math.abs(s.tx - s.cx) + Math.abs(s.ty - s.cy) + Math.abs(s.sc - s.cs) > 0.005;
      raf = moving && visible ? requestAnimationFrame(render) : 0;
    };
    const kick = () => {
      if (!raf && visible) raf = requestAnimationFrame(render);
    };

    if (canHover) {
      window.addEventListener(
        "pointermove",
        (e) => {
          s.tx = -(e.clientY / window.innerHeight - 0.5) * 12;
          s.ty = (e.clientX / window.innerWidth - 0.5) * 20;
          kick();
        },
        { passive: true }
      );
    }

    const onScroll = () => {
      s.sc = Math.min(Math.max(window.scrollY / (hero.offsetHeight || 1), 0), 1);
      kick();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) kick();
      }).observe(scene);
    }
  }

  /* Footer year */
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* Mobile menu */
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");

  const setMenu = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
  };

  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });

    nav.addEventListener("click", (e) => {
      if (e.target.closest("a")) setMenu(false);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        toggle.focus();
      }
    });

    document.addEventListener("click", (e) => {
      if (
        toggle.getAttribute("aria-expanded") === "true" &&
        !nav.contains(e.target) &&
        !toggle.contains(e.target)
      ) {
        setMenu(false);
      }
    });

    window.matchMedia("(min-width: 900px)").addEventListener("change", (e) => {
      if (e.matches) setMenu(false);
    });
  }

  /* Download form (front-end demo only) */
  const form = document.getElementById("download");
  const input = document.getElementById("video-url");
  const field = form && form.querySelector(".grab-field");
  const hint = document.getElementById("grab-hint");
  const hintDefault = hint ? hint.textContent.trim() : "";
  const result = document.getElementById("result");
  const resultPlatform = document.getElementById("result-platform");
  const resultUrl = document.getElementById("result-url");
  const pasteBtn = document.getElementById("paste-btn");

  const PLATFORMS = [
    { name: "YouTube", hosts: ["youtube.com", "youtu.be"] },
    { name: "Instagram", hosts: ["instagram.com"] },
    { name: "TikTok", hosts: ["tiktok.com"] },
  ];

  const detectPlatform = (value) => {
    let url;
    try {
      url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    } catch {
      return null;
    }
    const host = url.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");
    const match = PLATFORMS.find((p) => p.hosts.some((h) => host === h || host.endsWith(`.${h}`)));
    return match ? { name: match.name, href: url.href } : null;
  };

  const showError = (message) => {
    field.classList.add("is-invalid");
    input.setAttribute("aria-invalid", "true");
    hint.textContent = message;
    hint.classList.add("is-error");
  };

  const clearError = () => {
    field.classList.remove("is-invalid");
    input.removeAttribute("aria-invalid");
    hint.textContent = hintDefault;
    hint.classList.remove("is-error");
  };

  if (form && input) {
    input.addEventListener("input", clearError);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const value = input.value.trim();

      if (!value) {
        showError("Paste a video link first.");
        input.focus();
        return;
      }

      const platform = detectPlatform(value);
      if (!platform) {
        showError("That link isn't from YouTube, Instagram or TikTok. Check it and try again.");
        input.focus();
        return;
      }

      clearError();
      resultPlatform.textContent = platform.name;
      if (scenePlatform) scenePlatform.textContent = platform.name;
      if (scene && !reduceMotion) {
        scene.classList.remove("is-grabbing");
        void scene.offsetWidth;
        scene.classList.add("is-grabbing");
      }
      resultUrl.textContent = platform.href;
      result.hidden = false;
      // Restart the pop-in animation on repeat submits
      result.style.animation = "none";
      void result.offsetWidth;
      result.style.animation = "";
      result.focus({ preventScroll: true });
      result.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
    });
  }

  if (pasteBtn && input) {
    if (!navigator.clipboard || !navigator.clipboard.readText) {
      pasteBtn.hidden = true;
    } else {
      pasteBtn.addEventListener("click", async () => {
        try {
          const text = await navigator.clipboard.readText();
          if (text) {
            input.value = text.trim();
            clearError();
          }
        } catch {
          // Permission denied: let the user paste by hand
        }
        input.focus();
      });
    }
  }

  /* Scroll reveal, staggered within each group */
  const reveals = document.querySelectorAll(".reveal");

  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-visible"));
  } else {
    const groups = new Map();
    reveals.forEach((el) => {
      const parent = el.parentElement;
      const index = groups.get(parent) || 0;
      groups.set(parent, index + 1);
      el.style.setProperty("--delay", `${Math.min(index, 5) * 100}ms`);
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          el.classList.add("is-visible");
          observer.unobserve(el);
          // Drop the stagger delay once revealed, so hover and tilt react at once
          el.addEventListener(
            "transitionend",
            () => {
              el.style.setProperty("--delay", "0ms");
              el.classList.add("is-done");
            },
            { once: true }
          );
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );

    reveals.forEach((el) => observer.observe(el));
  }

  /* Cursor spotlight on cards: CSS moves the glow with transform.
     The glow lives in its own clipped layer so the card itself can stay 3D. */
  if (canHover) {
    document.querySelectorAll(".spotlight").forEach((card) => {
      const fx = document.createElement("span");
      fx.className = "card-fx";
      fx.setAttribute("aria-hidden", "true");
      card.prepend(fx);
      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        card.style.setProperty("--my", `${e.clientY - rect.top}px`);
      });
    });
  }

  /* 3D tilt on cards and the CTA (fine pointers only, max 8deg) */
  if (!reduceMotion && canHover) {
    document.querySelectorAll(".tilt").forEach((card) => {
      const max = card.classList.contains("tilt-soft") ? 4 : 8;
      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg) translateY(-4px)`;
      });
      card.addEventListener("pointerleave", () => {
        card.style.transform = "";
      });
    });
  }

  /* Count-up stats */
  const counters = document.querySelectorAll(".count");
  if (!reduceMotion && "IntersectionObserver" in window) {
    const DURATION = 800;
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);

    const run = (el) => {
      const target = Number(el.dataset.target) || 0;
      if (target === 0) return;
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min((now - start) / DURATION, 1);
        el.textContent = String(Math.round(easeOut(t) * target));
        if (t < 1) requestAnimationFrame(tick);
      };
      el.textContent = "0";
      requestAnimationFrame(tick);
    };

    const countObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          run(entry.target);
          countObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );

    counters.forEach((el) => countObserver.observe(el));
  }
})();
