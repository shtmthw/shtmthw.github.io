// The red field opens when a project arrives, then its screenshots push
// through one frame. Hover, keyboard focus or the Pause button stops them.
// Below that: the theme switch, the film, long descriptions on phones, the
// arrival of each project and the section index bar.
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

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const PUSH = "cubic-bezier(0.77, 0, 0.175, 1)"; // slow, fast, slow: a camera move
  const RISE = "cubic-bezier(0.16, 1, 0.3, 1)";

  document.querySelectorAll("[data-loop]").forEach((stage) => {
    const slides = [...stage.querySelectorAll("[data-slide]")];
    if (slides.length < 2) return;

    const bars = [...stage.querySelectorAll(".bars > li, .strip a")];
    const jumps = [...stage.querySelectorAll("[data-go]")];
    const cap = stage.querySelector(".cap");
    const frame = stage.querySelector(".frame");
    const pause = stage.querySelector(".pause");
    const count = slides.length;
    let index = 0; // the slide in the frame
    let target = 0; // the slide last asked for
    let heading = 0; // the side it was asked from, 0 to follow the previews
    let request = 0;
    let moving = [];
    let busy = false;

    // The new slide comes in from one side while its picture trails behind it;
    // the old one moves back at a third of the speed and falls into shade.
    const push = (from, to, dir) => {
      const move = (el, start, end, extra) =>
        el.animate([{ transform: start }, { transform: end }], { duration: 1100, easing: PUSH, ...extra });
      from.classList.add("is-leaving");
      const enter = move(to, `translateX(${100 * dir}%)`, "translateX(0)");
      moving = [
        enter,
        move(to.firstElementChild, `translateX(${-70 * dir}%)`, "translateX(0)"),
        move(from, "translateX(0)", `translateX(${-30 * dir}%)`),
        from.animate([{ opacity: 0 }, { opacity: 0.45 }], { duration: 1100, easing: PUSH, pseudoElement: "::after" })
      ];
      // phones and windows rise into place one after another
      to.querySelectorAll(".group img").forEach((shot, k) => {
        moving.push(
          shot.animate([{ transform: "translateY(28%)" }, { transform: "translateY(0)" }], {
            duration: 1200,
            delay: 260 + k * 90,
            easing: RISE,
            fill: "backwards"
          })
        );
      });
      busy = true;
      const land = () => {
        from.classList.remove("is-leaving");
        void from.offsetWidth; // so its picture starts from the top next time
        busy = false;
        moving = [];
        next();
      };
      enter.finished.then(land, land);
    };

    // The caption line rolls up like a film title.
    const say = (slide, moved) => {
      const line = cap?.querySelector(".cap-line:not(.is-old)");
      if (!line) return;
      const text = line.querySelector(".cap-t");
      const roll = moved && !still.matches;
      cap.querySelectorAll(".is-old").forEach((el) => el.remove());
      if (roll) {
        const old = line.cloneNode(true);
        old.classList.add("is-old");
        old.setAttribute("aria-hidden", "true");
        cap.append(old);
        const options = { duration: 800, delay: 180, easing: PUSH, fill: "both" };
        old
          .animate([{ transform: "translateY(0)" }, { transform: "translateY(-110%)" }], options)
          .finished.then(() => old.remove(), () => {});
        moving.push(
          ...old.getAnimations(),
          line.animate([{ transform: "translateY(110%)" }, { transform: "translateY(0)" }], { ...options, fill: "backwards" })
        );
      }
      line.querySelector(".cap-n").textContent = slide.dataset.n || "";
      if (text) text.textContent = slide.dataset.cap || "";
    };

    // Light up the chosen preview at once, and stop the clock while it changes.
    const mark = (at) => {
      bars.forEach((bar) => bar.classList.remove("is-active"));
      jumps.forEach((jump, k) => {
        if (k === at) jump.setAttribute("aria-current", "true");
        else jump.removeAttribute("aria-current");
      });
    };

    // Start the clock on the slide that is in the frame.
    const clock = () => {
      bars.forEach((bar, k) => bar.classList.toggle("is-done", k < index));
      const bar = bars[index];
      if (!bar || bar.classList.contains("is-active")) return;
      const dwell = slides[index].style.getPropertyValue("--dwell");
      if (dwell) bar.style.setProperty("--dwell", dwell);
      void bar.offsetWidth; // restart the fill
      bar.classList.add("is-active");
    };

    const show = (at, dir) => {
      const from = slides[index];
      const to = slides[at];
      const moved = from !== to;
      index = at;
      from.classList.remove("is-active");
      to.classList.add("is-active");
      if (moved && !still.matches && to.classList.contains("slide")) push(from, to, dir);
      mark(at);
      clock();
      say(to, moved);
      if (frame && to.dataset.href) frame.href = to.dataset.href;
    };

    // Move only once every picture on the next slide is loaded and decoded, so
    // nothing pops in halfway; a slow connection just keeps the current slide.
    const ready = (slide) =>
      Promise.all(
        [...slide.querySelectorAll("img")].map((image) => {
          image.loading = "eager";
          return image.decode().catch(() => {});
        })
      );
    const next = () => {
      const token = ++request;
      if (target === index) {
        clock();
        return;
      }
      const at = target;
      ready(slides[at]).then(() => {
        if (token === request && !busy) show(at, heading || (at > index ? 1 : -1));
      });
    };

    // One move at a time. Asked again halfway, the current move is never cut
    // off: it speeds up and lands, then goes straight to the last slide asked for.
    const go = (at, dir = 0) => {
      if (at === target && (busy || at === index)) return;
      target = at;
      heading = dir;
      mark(at);
      if (!busy) {
        next();
        return;
      }
      ready(slides[at]);
      moving.forEach((animation) => {
        if (animation.playState !== "finished") animation.updatePlaybackRate(3.5);
      });
    };
    const step = (dir) => go((target + dir + count) % count, dir);

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        if (!still.matches) ready(slides[1]);
      },
      { rootMargin: "300px 0px" }
    );
    near.observe(stage);

    stage.addEventListener("animationstart", (event) => {
      if (event.animationName === "fill" && !still.matches) ready(slides[(index + 1) % count]);
    });
    stage.addEventListener("animationend", (event) => {
      if (event.animationName === "fill" && !still.matches && !busy && target === index) step(1);
    });

    jumps.forEach((jump, k) =>
      jump.addEventListener("click", (event) => {
        event.preventDefault();
        go(k);
      })
    );

    // A sideways swipe on the picture moves it, and does not count as a tap.
    if (frame) {
      let x = 0;
      let y = 0;
      let swiped = 0;
      frame.addEventListener("touchstart", (event) => {
        x = event.touches[0].clientX;
        y = event.touches[0].clientY;
      }, { passive: true });
      frame.addEventListener("touchend", (event) => {
        const dx = event.changedTouches[0].clientX - x;
        const dy = event.changedTouches[0].clientY - y;
        if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        swiped = Date.now();
        step(dx < 0 ? 1 : -1);
      }, { passive: true });
      frame.addEventListener("click", (event) => {
        if (Date.now() - swiped > 500) return;
        event.preventDefault();
        event.stopPropagation();
      }, true);
    }

    pause?.addEventListener("click", () => {
      const paused = stage.classList.toggle("is-paused");
      pause.textContent = paused ? "Play" : "Pause";
      pause.setAttribute("aria-pressed", String(paused));
    });

    // The hero has no previews, so Next steps through its slides by hand
    // (also the way to see them all under reduced motion).
    stage.querySelector(".next")?.addEventListener("click", () => {
      cap?.setAttribute("aria-live", "polite");
      step(1);
    });

    show(0, 1);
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
      const frame = event.target.closest?.(".p-stage .frame");
      if (!frame) return;
      const shots = [...frame.querySelectorAll("img")];
      const tapped = event.target.closest("img") || frame.querySelector(".slide.is-active img");
      event.preventDefault();
      items = shots.map((shot) => ({
        src: shot.getAttribute("src"),
        alt: shot.alt,
        cap: shot.closest(".slide").querySelectorAll("img").length > 1 ? shot.alt : shot.closest(".slide").dataset.cap
      }));
      at = Math.max(0, shots.indexOf(tapped));
      returnFocus = frame;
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
    // a sideways swipe does the same as Previous and Next
    let swipeX = 0;
    let swipeY = 0;
    viewer.addEventListener("touchstart", (event) => {
      swipeX = event.touches.length === 1 ? event.touches[0].clientX : NaN;
      swipeY = event.touches[0].clientY;
    }, { passive: true });
    viewer.addEventListener("touchend", (event) => {
      const dx = event.changedTouches[0].clientX - swipeX;
      const dy = event.changedTouches[0].clientY - swipeY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    }, { passive: true });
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

// Films: a big play button until one starts, then the browser's own
// controls. The screenshot loops rest while one plays. It stops when it has
// scrolled out of view or another film starts.
(() => {
  if (!("IntersectionObserver" in window)) return;
  const videos = [...document.querySelectorAll(".film video")];
  const rest = () =>
    document.documentElement.classList.toggle("film-on", videos.some((video) => !video.paused && !video.ended));
  document.querySelectorAll(".film").forEach((film) => {
    const video = film.querySelector("video");
    const button = film.querySelector(".film-play");
    if (!video || !button) return;
    video.controls = false;
    // where the film is small, the play button would sit on the cover's words
    if (video.dataset.smallPoster && video.clientWidth < 960) video.poster = video.dataset.smallPoster;
    const start = () => {
      video.controls = true;
      film.classList.add("is-started");
      video.play()?.catch?.(() => {});
    };
    button.addEventListener("click", () => {
      start();
      video.focus({ preventScroll: true });
    });
    document.querySelectorAll(`a[href="#${film.id}"]`).forEach((link) => link.addEventListener("click", start));
    video.addEventListener("play", () => {
      videos.forEach((other) => other !== video && other.pause());
      rest();
    });
    video.addEventListener("pause", rest);
    video.addEventListener("ended", rest);
    new IntersectionObserver(([entry]) => {
      const elsewhere = document.fullscreenElement || document.pictureInPictureElement;
      if (!entry.isIntersecting && !elsewhere) video.pause();
    }).observe(video);
  });
})();

// Phones show the first lines of each description, with the rest one tap
// away. Larger screens always show all of it (the button is hidden there).
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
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
      const from = text.offsetHeight;
      const short = text.classList.toggle("is-short");
      paint();
      // closing a long text from its end: bring its first lines back into view
      if (short && text.getBoundingClientRect().top < 60) text.scrollIntoView({ block: "center" });
      if (still.matches) return;
      text.animate?.(
        [{ height: `${from}px`, overflow: "hidden" }, { height: `${text.offsetHeight}px`, overflow: "hidden" }],
        { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );
    });
    paint();
    text.after(button);
  });
})();

// Each project arrives once: its rule draws across and its name rises from
// under it. Anything already on screen when the page loads is left alone.
(() => {
  if (!("IntersectionObserver" in window)) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const projects = [...document.querySelectorAll(".project")];
  const arrive = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.closest(".project").classList.add("is-in");
        arrive.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -12% 0px" }
  );
  projects.forEach((project) => {
    const title = project.querySelector(".p-title");
    const box = title.getBoundingClientRect();
    if (box.top < window.innerHeight && box.bottom > 0) project.classList.add("is-in");
    else arrive.observe(title);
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
    bar.style.transform = `translateX(${link.offsetLeft}px) scaleX(${link.offsetWidth / 100})`;
    if (jump) {
      void bar.offsetWidth;
      bar.style.transition = "";
    }
    nav.classList.add("is-tracking");
  };

  // fade the edge that still hides names
  const edges = () => {
    const rest = track.scrollWidth - track.clientWidth - track.scrollLeft;
    track.classList.toggle("has-left", track.scrollLeft > 4);
    track.classList.toggle("has-right", rest > 4);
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
  track.addEventListener("scroll", edges, { passive: true });
  window.addEventListener("resize", () => {
    place();
    edges();
    queue();
  });
  document.fonts?.ready.then(() => {
    place();
    edges();
  });
  measure();
})();
