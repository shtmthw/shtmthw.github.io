// The red stage wipes in when a project arrives, then its screenshots
// cycle in place. Hover, focus or the Pause button stops the loop.
// Below that: the theme switch, the counted facts, project text that
// fades up once, and the section index bar.
// Without JavaScript, or with reduced motion, everything is static.
(() => {
  if (!("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("js");

  const seen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        entry.target.classList.toggle("in-view", entry.isIntersecting);
        if (entry.isIntersecting) entry.target.classList.add("is-seen");
      }
    },
    { threshold: 0.2 }
  );
  document.querySelectorAll("[data-stage]").forEach((el) => seen.observe(el));

  document.querySelectorAll("[data-loop]").forEach((stage) => {
    const slides = [...stage.querySelectorAll("[data-slide]")];
    if (slides.length < 2) return;

    const bars = [...stage.querySelectorAll(".bars > li")];
    const capN = stage.querySelector(".loop-meta .cap-n");
    const capT = stage.querySelector(".loop-meta .cap-t");
    const frame = stage.querySelector(".frame--main");
    const pause = stage.querySelector(".pause");
    const scope = stage.closest("article, header") || stage;
    const jumps = [...scope.querySelectorAll("[data-go]")];
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const leaveMs = () => (still.matches ? 0 : 450);
    let index = 0;
    let requestToken = 0;

    // Hidden slides are not fetched until they become visible, so warm the
    // next one early: otherwise a slow connection shows an empty frame.
    const prefetchNext = () => {
      if (still.matches) return;
      const next = slides[(index + 1) % slides.length];
      if (next && next.loading === "lazy") next.loading = "eager";
    };

    const markSelected = (next) => {
      jumps.forEach((jump) => {
        if (Number(jump.dataset.go) === next) jump.setAttribute("aria-current", "true");
        else jump.removeAttribute("aria-current");
      });
    };

    const show = (next) => {
      index = next;
      slides.forEach((slide, k) => {
        if (k === next) {
          // coming in: wipe from the column edge, even if it was still fading out
          clearTimeout(slide.leaveTimer);
          slide.classList.remove("is-leaving");
          slide.classList.add("is-active");
        } else if (slide.classList.contains("is-active")) {
          // going out: fade underneath the incoming slide, then reset quietly
          slide.classList.remove("is-active");
          slide.classList.add("is-leaving");
          clearTimeout(slide.leaveTimer);
          slide.leaveTimer = setTimeout(() => slide.classList.remove("is-leaving"), leaveMs());
        }
      });
      bars.forEach((bar, k) => {
        bar.classList.toggle("is-done", k < next);
        bar.classList.remove("is-active");
      });
      void stage.offsetWidth; // restart the progress bar
      bars[next]?.classList.add("is-active");

      const slide = slides[next];
      const w = Number(slide.getAttribute("width"));
      const h = Number(slide.getAttribute("height"));
      // phone-shaped screenshots get the side frame's portrait size
      stage.classList.toggle("is-portrait-slide", h > w && h / w >= 1.8);
      if (capN) capN.textContent = slide.dataset.n || "";
      if (capT) capT.textContent = slide.dataset.cap || "";
      if (frame && slide.dataset.href) frame.href = slide.dataset.href;
      markSelected(next);
    };

    // Swap only once the next image is ready, so a slow connection keeps the
    // current screenshot on screen instead of leaving an empty frame.
    const advanceTo = (next) => {
      const token = ++requestToken;
      const image = slides[next];
      const advance = () => {
        if (token === requestToken) show(next);
      };
      if (image.complete) {
        show(next);
        return;
      }
      image.loading = "eager";
      image.addEventListener("load", advance, { once: true });
      image.addEventListener("error", advance, { once: true });
    };

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        prefetchNext();
        near.disconnect();
      },
      { rootMargin: "300px 0px" }
    );
    near.observe(stage);

    stage.addEventListener("animationstart", (event) => {
      if (event.target.parentElement?.classList.contains("bars")) prefetchNext();
    });

    stage.addEventListener("animationend", (event) => {
      if (event.target.parentElement?.classList.contains("bars")) {
        advanceTo((index + 1) % slides.length);
      }
    });

    jumps.forEach((jump) =>
      jump.addEventListener("click", (event) => {
        event.preventDefault();
        const next = Number(jump.dataset.go);
        markSelected(next);
        advanceTo(next);
      })
    );

    pause?.addEventListener("click", () => {
      const paused = stage.classList.toggle("is-paused");
      pause.textContent = paused ? "Play" : "Pause";
      pause.setAttribute("aria-pressed", String(paused));
    });

    show(0);
  });

  // On phones a screenshot opens in a full-screen viewer instead of a new tab,
  // so the small phone-shaped slides and thumbnails stay readable.
  const viewer = document.querySelector(".lightbox");
  if (viewer && typeof viewer.showModal === "function") {
    const viewerImg = viewer.querySelector("img");
    const viewerCap = viewer.querySelector(".lightbox-cap");
    const phone = matchMedia("(max-width: 719px)");
    let items = [];
    let at = 0;
    let returnFocus = null;

    const paint = () => {
      const item = items[at];
      if (!item) return;
      viewerImg.src = item.src;
      viewerImg.alt = item.alt || item.cap || "";
      viewer.setAttribute("aria-label", item.cap || "Screenshot");
      if (viewerCap) viewerCap.textContent = item.cap || "";
    };

    const step = (delta) => {
      at = (at + delta + items.length) % items.length;
      paint();
    };

    document.addEventListener("click", (event) => {
      if (!phone.matches) return;
      const jump = event.target.closest?.(".p-thumbs a");
      const frame = event.target.closest?.(".p-stage .frame--main");
      if (!jump && !frame) return;
      const scope = (jump || frame).closest("article") || document;
      const links = [...scope.querySelectorAll(".p-thumbs a")];
      if (!links.length) return;
      let index = 0;
      if (jump) {
        index = links.indexOf(jump);
      } else {
        const active = frame.closest("[data-stage]")?.querySelector("img.is-active");
        const href = active?.dataset.href || frame.getAttribute("href");
        const found = links.findIndex((link) => link.getAttribute("href") === href);
        index = found < 0 ? 0 : found;
      }
      event.preventDefault();
      items = links.map((link) => ({
        src: link.getAttribute("href"),
        alt: link.querySelector("img")?.getAttribute("alt") || "",
        cap: link.querySelector("span")?.textContent || ""
      }));
      at = Math.max(0, Math.min(index, items.length - 1));
      returnFocus = jump || frame;
      paint();
      document.documentElement.style.overflow = "hidden";
      viewer.showModal();
    });

    viewer.addEventListener("click", (event) => {
      if (event.target === viewer) viewer.close();
    });
    viewer.querySelector(".lightbox-close")?.addEventListener("click", () => viewer.close());
    viewer.querySelector(".lightbox-prev")?.addEventListener("click", () => step(-1));
    viewer.querySelector(".lightbox-next")?.addEventListener("click", () => step(1));
    viewer.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        step(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        step(1);
      }
    });
    viewer.addEventListener("close", () => {
      document.documentElement.style.overflow = "";
      viewerImg.removeAttribute("src");
      if (viewerCap) viewerCap.textContent = "";
      returnFocus?.focus?.();
    });
  }
})();

// Theme switch. The page follows the system setting until someone picks;
// the pick is saved, and an inline script in <head> applies it before paint.
(() => {
  const root = document.documentElement;
  const button = document.querySelector(".theme-btn");
  const meta = document.querySelector('meta[name="theme-color"]');
  const systemDark = matchMedia("(prefers-color-scheme: dark)");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const current = () => root.dataset.theme || (systemDark.matches ? "dark" : "light");
  let fadeTimer = 0;

  const sync = () => {
    const theme = current();
    const other = theme === "dark" ? "light" : "dark";
    if (button) {
      button.textContent = other === "dark" ? "Dark" : "Light";
      button.setAttribute("aria-label", `Switch to ${other} theme`);
    }
    if (meta) meta.setAttribute("content", theme === "dark" ? "#121212" : "#F4F4F2");
  };

  sync();
  systemDark.addEventListener?.("change", sync);
  if (!button) return;
  root.classList.add("theme-ready");

  button.addEventListener("click", () => {
    const next = current() === "dark" ? "light" : "dark";
    const apply = () => {
      root.dataset.theme = next;
      try {
        localStorage.setItem("theme", next);
      } catch {
        // private mode: the choice lasts for this visit only
      }
      sync();
    };
    if (still.matches) {
      apply();
    } else if (typeof document.startViewTransition === "function") {
      document.startViewTransition(apply);
    } else {
      root.classList.add("theme-fading");
      void root.offsetWidth;
      apply();
      clearTimeout(fadeTimer);
      fadeTimer = setTimeout(() => root.classList.remove("theme-fading"), 260);
    }
  });
})();

// Counted facts: each number counts up once when it is first seen.
// The real number is in the HTML, so it shows as-is without JavaScript.
(() => {
  if (!("IntersectionObserver" in window)) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const numbers = [...document.querySelectorAll("[data-count]")];
  if (!numbers.length) return;

  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const count = (el) => {
    const to = Number(el.dataset.count);
    const duration = 700;
    let start = 0;
    const tick = (now) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / duration);
      el.textContent = String(Math.round(to * easeOut(t)));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  numbers.forEach((el) => {
    el.closest("dd")?.setAttribute("aria-label", el.closest("dd").textContent.trim());
    el.textContent = "0";
  });
  const watch = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        watch.unobserve(entry.target);
        // start once the row has risen into place
        setTimeout(() => count(entry.target), 320);
      }
    },
    { threshold: 0.6 }
  );
  numbers.forEach((el) => watch.observe(el));
})();

// Phones show the first lines of each description, with the rest one tap
// away. Larger screens always show all of it (the button is hidden there).
(() => {
  document.querySelectorAll(".p-desc").forEach((text, k) => {
    text.id ||= `description-${k + 1}`;
    text.classList.add("is-short");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "more";
    button.setAttribute("aria-controls", text.id);
    const paint = () => {
      const short = text.classList.contains("is-short");
      button.textContent = short ? "Read all" : "Show less";
      button.setAttribute("aria-expanded", String(!short));
    };
    button.addEventListener("click", () => {
      text.classList.toggle("is-short");
      paint();
    });
    paint();
    text.after(button);
  });
})();

// Project text fades up once as it scrolls into view. Anything already on
// screen when the page loads is left alone, so nothing blinks out.
(() => {
  if (!("IntersectionObserver" in window)) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const items = [];
  const mark = (el, order) => {
    if (!el) return;
    el.setAttribute("data-reveal", "");
    el.style.setProperty("--rd", String(order));
    items.push(el);
  };
  document.querySelectorAll(".project").forEach((project) => {
    [".p-title", ".p-what", ".p-spec", ".p-desc", ".p-thumbs"].forEach((selector, order) =>
      mark(project.querySelector(selector), order)
    );
  });
  mark(document.querySelector(".also-h"), 0);
  document.querySelectorAll(".also-list li").forEach((row, k) => mark(row, k + 1));

  const height = window.innerHeight;
  items.forEach((el) => {
    const box = el.getBoundingClientRect();
    if (box.top < height && box.bottom > 0) el.classList.add("is-revealed");
  });

  const reveal = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-revealed");
        reveal.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px" }
  );
  items.forEach((el) => {
    if (!el.classList.contains("is-revealed")) reveal.observe(el);
  });
  document.documentElement.classList.add("reveal-on");
})();

// Section index: a red bar slides under the section in view, and on
// narrow screens the row scrolls sideways to keep that name visible.
(() => {
  const nav = document.querySelector(".index");
  if (!nav) return;
  const track = nav.querySelector(".index-track");
  const bar = nav.querySelector(".index-mark");
  const links = [...nav.querySelectorAll(".index-list a")];
  const targets = links.map((link) => document.getElementById(link.getAttribute("href").slice(1)));
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let active = -1;
  let queued = false;

  const place = () => {
    const link = links[active];
    if (!link) {
      nav.classList.remove("is-tracking");
      return;
    }
    const jump = !nav.classList.contains("is-tracking");
    if (jump) bar.style.transition = "none";
    bar.style.width = `${link.offsetWidth}px`;
    bar.style.translate = `${link.offsetLeft}px 0`;
    if (jump) {
      void bar.offsetWidth;
      bar.style.transition = "";
    }
    nav.classList.add("is-tracking");
  };

  const keepVisible = (link) => {
    if (track.scrollWidth <= track.clientWidth) return;
    const left = link.offsetLeft;
    const right = left + link.offsetWidth;
    if (left >= track.scrollLeft + 16 && right <= track.scrollLeft + track.clientWidth - 16) return;
    track.scrollTo({
      left: left - (track.clientWidth - link.offsetWidth) / 2,
      behavior: still.matches ? "auto" : "smooth"
    });
  };

  const setActive = (next) => {
    if (next === active) return;
    links[active]?.removeAttribute("aria-current");
    active = next;
    const link = links[active];
    if (link) {
      link.setAttribute("aria-current", "true");
      keepVisible(link);
    }
    place();
  };

  const measure = () => {
    queued = false;
    const doc = document.documentElement;
    if (window.scrollY + window.innerHeight >= doc.scrollHeight - 2) {
      setActive(targets.length - 1);
      return;
    }
    const line = window.innerHeight * 0.35;
    let found = -1;
    targets.forEach((target, k) => {
      if (target && target.getBoundingClientRect().top <= line) found = k;
    });
    setActive(found);
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(measure);
  };

  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", () => {
    place();
    queue();
  });
  document.fonts?.ready.then(place);
  measure();
})();
