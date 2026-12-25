// Paper and project covers (a.hover-video, see _includes/hover_video.liquid):
// the muted clip plays while the mouse is anywhere on the entry; a click, tap or Enter on the cover opens it large in a dialog.
(() => {
  "use strict";
  const cards = [...document.querySelectorAll("a.hover-video")];
  if (!cards.length) return;

  const INTENT = 120; // ms the pointer has to stay on an entry before its clip loads and starts
  const FADE = 350; // ms, the fade in _sass/_hover-video.scss
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mayAutoplay = (event) => event.pointerType === "mouse" && !calm.matches && !(navigator.connection && navigator.connection.saveData);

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

  for (const card of cards) {
    const video = card.querySelector("video");
    const area = card.closest("li") || card; // the whole entry: cover, text and the space around them
    let timer = 0;
    let inside = false;

    const start = () => {
      if (!video.src) {
        video.preload = "auto";
        video.src = card.href;
      }
      video.play().catch(() => {});
    };
    const stop = () => {
      inside = false;
      clearTimeout(timer);
      card.classList.remove("is-playing");
      timer = setTimeout(() => {
        video.pause();
        if (video.readyState) video.currentTime = 0;
      }, FADE);
    };

    area.addEventListener("pointerenter", (event) => {
      if (!mayAutoplay(event)) return;
      inside = true;
      clearTimeout(timer);
      if (!video.paused) card.classList.add("is-playing");
      timer = setTimeout(start, INTENT);
    });
    video.addEventListener("playing", () => inside && card.classList.add("is-playing"));
    area.addEventListener("pointerleave", stop);
    card.addEventListener("click", (event) => {
      const newTab = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
      if (newTab || typeof HTMLDialogElement !== "function") return; // the link itself opens the file
      event.preventDefault();
      stop();
      openLarge(card);
    });
  }
})();
