// Paper and project covers (a.hover-video, see _includes/hover_video.liquid): a muted clip plays in place of the cover, one at a time.
// With a mouse it plays while the pointer is anywhere on the entry; on phones and tablets, when the cover is scrolled to.
// A click, tap or Enter on the cover opens the clip large in a dialog.
(() => {
  "use strict";
  const cards = [...document.querySelectorAll("a.hover-video")];
  if (!cards.length) return;

  const INTENT = 120; // ms the pointer has to stay on an entry before its clip loads and starts
  const SETTLE = 200; // ms a cover has to stay the one scrolled to, so that flicking down the page loads nothing
  const FADE = 350; // ms, the fade in _sass/_hover-video.scss
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const byScroll = window.matchMedia("(hover: none), (pointer: coarse), (max-width: 680px)"); // no mouse, or the one-column layout
  const mayAutoplay = () => !calm.matches && !(navigator.connection && navigator.connection.saveData);

  let current = null; // the clip that plays, or is about to
  const switchTo = (clip, delay) => {
    if (clip === current) return;
    if (current) current.stop();
    current = clip;
    if (current) current.play(delay);
  };

  let dialog = null;
  let player = null;
  const buildDialog = () => {
    dialog = document.createElement("dialog");
    dialog.className = "video-dialog";
    dialog.innerHTML =
      '<div class="video-dialog-bar"><p class="video-dialog-title" id="video-dialog-title"></p>' +
      '<button type="button" class="video-dialog-close" aria-label="Close video"><svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M6 6l12 12M18 6L6 18" /></svg></button></div><video controls loop muted playsinline></video>';
    dialog.setAttribute("aria-labelledby", "video-dialog-title");
    player = dialog.querySelector("video");
    dialog.querySelector("button").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());
    dialog.addEventListener("close", () => {
      player.pause();
      player.removeAttribute("src");
      player.load();
      follow();
    });
    // small clips are not blown up to the whole screen
    player.addEventListener("loadedmetadata", () => {
      player.style.maxWidth = `${Math.max(640, Math.round(player.videoWidth * 1.4))}px`;
    });
    document.body.append(dialog);
  };
  const openLarge = (card) => {
    if (!dialog) buildDialog();
    const { title, speed } = card.dataset;
    dialog.querySelector(".video-dialog-title").textContent = speed ? `${title} (${speed})` : title;
    player.poster = card.querySelector("img").currentSrc;
    player.src = card.href;
    dialog.showModal();
    player.play().catch(() => {});
  };

  const clips = cards.map((card) => {
    const video = card.querySelector("video");
    const area = card.closest("li") || card; // the whole entry: cover, text and the space around them
    let timer = 0;

    const start = () => {
      if (!video.src) {
        video.preload = "auto";
        video.src = (byScroll.matches && card.dataset.phone) || card.href;
      }
      video.play().catch(() => {}); // refused, as on an iPhone in low power mode: the cover stays, a tap still opens the clip
    };
    const clip = {
      card,
      play(delay) {
        if (!mayAutoplay()) return;
        clearTimeout(timer);
        if (!video.paused) card.classList.add("is-playing");
        timer = setTimeout(start, delay);
      },
      stop() {
        clearTimeout(timer);
        card.classList.remove("is-playing");
        timer = setTimeout(() => {
          video.pause();
          if (video.readyState) video.currentTime = 0;
        }, FADE);
      },
    };

    video.addEventListener("playing", () => clip === current && card.classList.add("is-playing"));
    area.addEventListener("pointerenter", (event) => event.pointerType === "mouse" && !byScroll.matches && switchTo(clip, INTENT));
    area.addEventListener("pointerleave", () => clip === current && !byScroll.matches && switchTo(null));
    card.addEventListener("click", (event) => {
      const newTab = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
      if (newTab || typeof HTMLDialogElement !== "function") return; // the link itself opens the file
      event.preventDefault();
      switchTo(null);
      openLarge(card);
    });
    return clip;
  });

  // Where on the screen a cover counts as scrolled to: 40% down. At the two ends of the page this line slides
  // to the top and bottom edge of the screen, so that the first and last covers get their turn as well.
  const readingLine = () => {
    const height = window.innerHeight;
    const range = document.documentElement.scrollHeight - height;
    if (range < height) return range > 0 ? (height * window.scrollY) / range : 0;
    return Math.max(Math.min(0.4 * height, window.scrollY), height - (range - window.scrollY));
  };
  // Without a mouse: play the cover nearest to that line, if most of it is on the screen
  const follow = () => {
    if (!byScroll.matches || (dialog && dialog.open)) return;
    const line = readingLine();
    let nearest = null;
    let least = Infinity;
    for (const clip of document.hidden ? [] : clips) {
      const { top, bottom, height } = clip.card.getBoundingClientRect();
      const seen = Math.min(bottom, window.innerHeight) - Math.max(top, 0);
      const away = Math.abs((top + bottom) / 2 - line);
      if (seen >= 0.6 * height && away < least) {
        nearest = clip;
        least = away;
      }
    }
    switchTo(nearest, SETTLE);
  };
  for (const name of ["scroll", "resize", "pageshow"]) window.addEventListener(name, follow, { passive: true });
  document.addEventListener("visibilitychange", follow);
  byScroll.onchange = () => {
    switchTo(null);
    follow();
  };
  follow();
})();
