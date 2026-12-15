(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  document.documentElement.classList.add("js");

  /* Footer year */
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* Split headings into words so each word can slide up on reveal.
     Text nodes keep their spaces, so screen readers still read whole sentences. */
  const splitWords = (el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(" "));
              return;
            }
            const outer = document.createElement("span");
            outer.className = "w";
            const inner = document.createElement("span");
            inner.textContent = part;
            inner.style.setProperty("--i", String(i++));
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          walk(child);
        }
      });
    };
    walk(el);
  };

  const splits = document.querySelectorAll(".split");
  if (!reduceMotion) splits.forEach(splitWords);

  /* Hero: rotating word in the headline (video → Reel → Short → TikTok) */
  const rotator = document.querySelector(".word-rotator");
  if (rotator && !reduceMotion) {
    const words = [...rotator.querySelectorAll(".wr-word")];
    let current = 0;
    setInterval(() => {
      if (document.hidden) return;
      const leaving = words[current];
      current = (current + 1) % words.length;
      leaving.classList.remove("is-active");
      leaving.classList.add("is-leaving");
      words[current].classList.remove("is-leaving");
      words[current].classList.add("is-active");
      setTimeout(() => leaving.classList.remove("is-leaving"), 700);
    }, 2400);
  }

  /* Hero: floating stickers drift with the cursor, each at its own depth */
  const floaters = [...document.querySelectorAll(".floater")];
  if (floaters.length && canHover && !reduceMotion) {
    let raf = 0;
    let mx = 0;
    let my = 0;
    window.addEventListener(
      "pointermove",
      (e) => {
        mx = e.clientX / window.innerWidth - 0.5;
        my = e.clientY / window.innerHeight - 0.5;
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          if (window.scrollY > window.innerHeight) return;
          floaters.forEach((el) => {
            const d = Number(el.dataset.depth) || 0.5;
            el.style.setProperty("--px", `${(mx * d * -40).toFixed(1)}px`);
            el.style.setProperty("--py", `${(my * d * -40).toFixed(1)}px`);
          });
        });
      },
      { passive: true }
    );
  }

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
  const stage = document.getElementById("stage");
  const hudName = document.getElementById("hud-name");

  const PLATFORMS = [
    { name: "YouTube", hosts: ["youtube.com", "youtu.be"], file: "youtube-video.mp4" },
    { name: "Instagram", hosts: ["instagram.com"], file: "instagram-reel.mp4" },
    { name: "TikTok", hosts: ["tiktok.com"], file: "tiktok-video.mp4" },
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
    return match ? { name: match.name, file: match.file, href: url.href } : null;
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
      resultUrl.textContent = platform.href;
      if (hudName) hudName.textContent = platform.file;

      // Tell the 3D stage to play its burst
      if (stage && !reduceMotion) {
        stage.classList.remove("is-grabbing");
        void stage.offsetWidth;
        stage.classList.add("is-grabbing");
        stage.dispatchEvent(new CustomEvent("grab"));
      }

      result.hidden = false;
      // Restart the pop-in animation on repeat submits
      result.style.animation = "none";
      void result.offsetWidth;
      result.style.animation = "";
      result.focus({ preventScroll: true });
      result.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
    });
  }

  /* Typewriter placeholder: example links type themselves in while the box is empty.
     It stops when the box has focus or a value, and is off for reduced motion. */
  if (input && !reduceMotion) {
    const basePlaceholder = input.getAttribute("placeholder");
    const examples = [
      "https://youtu.be/your-video",
      "https://www.instagram.com/reel/…",
      "https://www.tiktok.com/@creator/video/…",
    ];
    let ex = 0;
    let pos = 0;
    let deleting = false;
    let timer = 0;

    const idle = () => document.activeElement !== input && !input.value;

    const tick = () => {
      if (!idle()) {
        input.setAttribute("placeholder", basePlaceholder);
        timer = 0;
        return;
      }
      const text = examples[ex];
      pos += deleting ? -1 : 1;
      input.setAttribute("placeholder", `${text.slice(0, pos)}|`);
      let delay = deleting ? 22 : 48;
      if (!deleting && pos >= text.length) {
        deleting = true;
        delay = 1600;
      } else if (deleting && pos <= 0) {
        deleting = false;
        ex = (ex + 1) % examples.length;
        delay = 400;
      }
      timer = setTimeout(tick, delay);
    };

    const startTyping = () => {
      if (!timer && idle()) timer = setTimeout(tick, 900);
    };

    input.addEventListener("focus", () => {
      clearTimeout(timer);
      timer = 0;
      input.setAttribute("placeholder", basePlaceholder);
    });
    input.addEventListener("blur", startTyping);
    startTyping();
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

  /* Scroll reveal, staggered within each group. Headings split into words reveal too. */
  const reveals = document.querySelectorAll(".reveal, .split");

  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-visible"));
  } else {
    const groups = new Map();
    document.querySelectorAll(".reveal").forEach((el) => {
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

  /* Reel wall: the tilted plane flattens toward the viewer as it scrolls into view */
  const reel = document.getElementById("reel");
  if (reel) {
    if (reduceMotion) {
      reel.style.setProperty("--reel", "1");
    } else {
      let reelTicking = false;
      const updateReel = () => {
        reelTicking = false;
        const rect = reel.getBoundingClientRect();
        const vh = window.innerHeight;
        const p = (vh - rect.top) / (vh * 0.8);
        reel.style.setProperty("--reel", Math.min(Math.max(p, 0), 1).toFixed(3));
      };
      window.addEventListener(
        "scroll",
        () => {
          if (!reelTicking) {
            reelTicking = true;
            requestAnimationFrame(updateReel);
          }
        },
        { passive: true }
      );
      updateReel();
    }
  }

  /* Timeline under the steps fills as the section scrolls through the viewport */
  const stepsWrap = document.getElementById("steps");
  if (stepsWrap) {
    if (reduceMotion) {
      stepsWrap.style.setProperty("--progress", "1");
    } else {
      let ticking = false;
      const update = () => {
        ticking = false;
        const rect = stepsWrap.getBoundingClientRect();
        const vh = window.innerHeight;
        const p = (vh * 0.85 - rect.top) / (rect.height + vh * 0.35);
        stepsWrap.style.setProperty("--progress", Math.min(Math.max(p, 0), 1).toFixed(3));
      };
      window.addEventListener(
        "scroll",
        () => {
          if (!ticking) {
            ticking = true;
            requestAnimationFrame(update);
          }
        },
        { passive: true }
      );
      update();
    }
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
