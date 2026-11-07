// Small enhancements shared by both pages. Everything still reads fine without JavaScript.
(() => {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Name pronunciation ---- */
  const nameAudio = new Audio("audio/name.mp3");
  nameAudio.preload = "none";
  for (const button of document.querySelectorAll(".say-name")) {
    button.addEventListener("click", () => {
      nameAudio.currentTime = 0;
      nameAudio.play().catch(() => {});
      button.classList.add("playing");
    });
    nameAudio.addEventListener("ended", () => button.classList.remove("playing"));
    nameAudio.addEventListener("pause", () => button.classList.remove("playing"));
  }

  /* ---- Abstract / BibTeX toggles ---- */
  for (const button of document.querySelectorAll("button[aria-controls]")) {
    const panel = document.getElementById(button.getAttribute("aria-controls"));
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(open));
      panel.hidden = !open;
    });
  }

  /* ---- CV contents sidebar, kept in sync with the scroll position ---- */
  const toc = document.querySelector(".toc");
  if (!toc) return;

  const links = [...toc.querySelectorAll('a[href^="#"]')];
  const targets = links.map((a) => document.getElementById(a.hash.slice(1)));
  const marker = toc.querySelector(".toc-marker");
  const strip = matchMedia("(max-width: 900px)"); // sidebar shown as a horizontal strip
  let current = null;

  // The section in view is the last one whose top has passed a line near the top of the window.
  let clicked = -1; // near the bottom, short sections can't reach the top, so honor the link that was clicked
  links.forEach((a, i) => a.addEventListener("click", () => { clicked = i; }));
  for (const type of ["wheel", "touchstart", "keydown"]) addEventListener(type, () => { clicked = -1; }, { passive: true });

  function sectionInView() {
    const line = strip.matches ? 90 : 110;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) {
      const clickedTop = targets[clicked]?.getBoundingClientRect().top;
      return clickedTop >= 0 && clickedTop < innerHeight ? clicked : links.length - 1;
    }
    let index = 0;
    targets.forEach((el, i) => { if (el && el.getBoundingClientRect().top <= line) index = i; });
    return index;
  }

  function update() {
    const link = links[sectionInView()];
    if (link === current) return;
    current = link;

    for (const a of links) a.removeAttribute("aria-current");
    for (const li of toc.querySelectorAll(".has-active")) li.classList.remove("has-active");
    link.setAttribute("aria-current", "true");
    const parentItem = link.closest("ul ul")?.closest("li");
    parentItem?.classList.add("has-active");

    if (strip.matches) {
      // Keep the active section's link visible in the horizontal strip.
      const shown = parentItem ? parentItem.querySelector("a") : link;
      const box = toc.getBoundingClientRect(), r = shown.getBoundingClientRect();
      if (r.left < box.left || r.right > box.right) {
        toc.scrollTo({ left: toc.scrollLeft + r.left - box.left - 12, behavior: reducedMotion ? "auto" : "smooth" });
      }
    } else if (marker) {
      // Slide the marker along the contents line to the active link.
      marker.style.transform = `translateY(${link.offsetTop}px)`;
      marker.style.height = `${link.offsetHeight}px`;
    }
  }

  // update() only reads a dozen positions and returns early when nothing changed, so no throttling needed.
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", () => { current = null; update(); });
  strip.addEventListener("change", () => { current = null; update(); });
  update();
})();
