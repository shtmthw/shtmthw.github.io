// The red stage wipes in when a project arrives, then its screenshots
// cycle in place. Hover, focus or the Pause button stops the loop.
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
