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
      jumps.forEach((jump) => {
        if (Number(jump.dataset.go) === next) jump.setAttribute("aria-current", "true");
        else jump.removeAttribute("aria-current");
      });
    };

    stage.addEventListener("animationend", (event) => {
      if (event.target.parentElement?.classList.contains("bars")) {
        show((index + 1) % slides.length);
      }
    });

    jumps.forEach((jump) =>
      jump.addEventListener("click", (event) => {
        event.preventDefault();
        show(Number(jump.dataset.go));
      })
    );

    pause?.addEventListener("click", () => {
      const paused = stage.classList.toggle("is-paused");
      pause.textContent = paused ? "Play" : "Pause";
      pause.setAttribute("aria-pressed", String(paused));
    });

    show(0);
  });
})();
