import * as THREE from "three";
import { storyData } from "./content.js?v=20260612-book-final-1";

const PHRASE = "eu te amo";
const VOICE_KEY = "meu-amor-voice-profiles-v1";
const STORY_LAST_INDEX = 7;

const app = document.querySelector("#app");
const voiceGate = document.querySelector("#voiceGate");
const speakButton = document.querySelector("#speakButton");
const skipGate = document.querySelector("#skipGate");
const setupToggle = document.querySelector("#setupToggle");
const voiceSetup = document.querySelector("#voiceSetup");
const voiceStatus = document.querySelector("#voiceStatus");
const setupStatus = document.querySelector("#setupStatus");
const enrollHis = document.querySelector("#enrollHis");
const enrollHers = document.querySelector("#enrollHers");
const clearVoices = document.querySelector("#clearVoices");
const loadingScene = document.querySelector("#loadingScene");
const loadingFill = document.querySelector("#loadingFill");
const loadingPercent = document.querySelector("#loadingPercent");
const story = document.querySelector("#story");
const soundToggle = document.querySelector("#soundToggle");
const spotifyDock = document.querySelector("#spotifyDock");
const spotifyToggle = document.querySelector("#spotifyToggle");
const spotifyFrame = document.querySelector("#spotifyFrame");
const spotifyTitle = document.querySelector("#spotifyTitle");
const spotifyDescription = document.querySelector("#spotifyDescription");
const storyRail = document.querySelector("#storyRail");
const catCaption = document.querySelector("#catCaption");
const filmCarousel = document.querySelector("#filmCarousel");
const artGrid = document.querySelector("#artGrid");
const songList = document.querySelector("#songList");
const adventureGrid = document.querySelector("#adventureGrid");
const showGrid = document.querySelector("#showGrid");
const adventureBook = document.querySelector(".adventure-book");
const adventureYes = document.querySelector("#adventureYes");
const adventureNo = document.querySelector("#adventureNo");

let soundscape;
let particleHeadline;
let threeWorld;
let moriaDoorGuide;
let moriaDoorParticles;
let heartParticleField;
let spotifyReady = false;
let enteringExperience = false;

function bindVoiceGate() {
  setupToggle.addEventListener("click", () => {
    voiceSetup.hidden = !voiceSetup.hidden;
    updateSetupStatus();
  });

  speakButton.addEventListener("pointerdown", () => {
    soundscape.unlock();
  });

  speakButton.addEventListener("click", async () => {
    setGateBusy(true, "Estou ouvindo. Diga: \"eu te amo\".");
    try {
      const capture = await captureVoiceAndWords(4300);
      const saidPhrase = saidLovePhrase(capture.transcript);

      if (!saidPhrase) {
        voiceStatus.textContent =
          "Quase. A frase precisa ser exatamente \"eu te amo\".";
        return;
      }

      if (hasVoiceProfiles()) {
        try {
          const vector = await createVoiceFingerprint(capture.blob);
          const result = verifyVoice(vector);

          if (result.ok) {
            voiceStatus.textContent = `Voz reconhecida: ${result.label}. Abrindo...`;
          } else {
            voiceStatus.textContent = "Frase certa. Abrindo o portal mesmo assim...";
          }
        } catch {
          voiceStatus.textContent = "Frase certa. Abrindo o portal...";
        }
      } else {
        voiceStatus.textContent = "Frase reconhecida. Abrindo o portal...";
      }

      await enterExperience();
    } catch (error) {
      voiceStatus.textContent = readableVoiceError(error);
      voiceSetup.hidden = false;
    } finally {
      setGateBusy(false);
    }
  });

  skipGate?.addEventListener("click", async () => {
    soundscape.unlock();
    voiceStatus.textContent = "Abrindo o portal...";
    await enterExperience();
  });

  enrollHis.addEventListener("click", () => enrollVoice("minha voz"));
  enrollHers.addEventListener("click", () => enrollVoice("voz dela"));
  clearVoices.addEventListener("click", () => {
    localStorage.removeItem(VOICE_KEY);
    updateSetupStatus();
    setupStatus.textContent = "Assinaturas apagadas deste navegador.";
  });

  soundToggle.addEventListener("click", () => {
    soundscape.toggle();
    soundToggle.textContent = soundscape.enabled ? "Som ligado" : "Som pausado";
  });
}

async function enrollVoice(label) {
  setSetupBusy(true, `Gravando ${label}. Fale "eu te amo".`);
  try {
      const capture = await captureVoiceAndWords(3800);
      const transcript = normalizeText(capture.transcript);

    if (!saidLovePhrase(transcript)) {
      setupStatus.textContent =
        "Nao consegui confirmar a frase. Tente de novo, bem perto do microfone.";
      return;
    }

    const vector = await createVoiceFingerprint(capture.blob);
    const profiles = loadVoiceProfiles();
    profiles[label] = {
      label,
      vector,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(VOICE_KEY, JSON.stringify(profiles));
    setupStatus.textContent = `${capitalize(label)} gravada neste navegador.`;
    updateSetupStatus();
  } catch (error) {
    setupStatus.textContent = readableVoiceError(error);
  } finally {
    setSetupBusy(false);
  }
}

async function enterExperience() {
  if (enteringExperience || app.classList.contains("phase-story")) {
    return;
  }

  enteringExperience = true;

  try {
    soundscape.start();
  } catch {
    // Audio can fail before a user gesture in some browsers; the story can still open.
  }

  app.className = "app phase-loading";
  voiceGate.hidden = true;
  loadingScene.hidden = false;

  try {
    threeWorld.setPhase("loading");
    particleHeadline.stop();
    await runLoadingSequence();
  } catch {
    loadingFill.style.width = "100%";
    loadingPercent.textContent = "100%";
  } finally {
    loadingScene.hidden = true;
    story.hidden = false;
    soundToggle.hidden = false;
    if (spotifyReady) {
      spotifyDock.hidden = false;
    }
    storyRail.hidden = false;
    catCaption.hidden = false;
    app.className = "app phase-story";
    threeWorld.setPhase("story");
    threeWorld.setStoryProgress(0);
    catCaption.textContent = storyData.catCaptions[0];
    enteringExperience = false;
    requestAnimationFrame(() => {
      document.querySelector("#chapter-1")?.scrollIntoView({ block: "start" });
    });
  }
}

function runLoadingSequence() {
  const duration = 4700;
  const start = performance.now();

  return new Promise((resolve) => {
    let isDone = false;
    const finish = () => {
      if (isDone) {
        return;
      }
      isDone = true;
      loadingFill.style.width = "100%";
      loadingPercent.textContent = "100%";
      threeWorld.setLoadingProgress(1);
      resolve();
    };

    const fallback = window.setTimeout(finish, duration + 1600);

    const tick = (now) => {
      if (isDone) {
        return;
      }

      const progress = Math.min(1, (now - start) / duration);
      const eased = easeInOutCubic(progress);
      threeWorld.setLoadingProgress(eased);
      loadingFill.style.width = `${Math.round(eased * 100)}%`;
      loadingPercent.textContent = `${Math.round(eased * 100)}%`;

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        window.clearTimeout(fallback);
        finish();
      }
    };
    requestAnimationFrame(tick);
  });
}

function renderStory() {
  if (filmCarousel) {
    const filmSlides = [...storyData.films, ...storyData.films]
      .map(
        (film, index) => `
          <article class="film-card film-slide" ${index >= storyData.films.length ? 'aria-hidden="true"' : ""}>
            <div class="film-poster${film.image ? " has-image" : ""}" style="--poster: ${film.color}">
              ${
                film.image
                  ? `<img src="${escapeAttribute(film.image)}" alt="Poster de ${escapeAttribute(film.title)}" />`
                  : ""
              }
            </div>
            <strong>${escapeHtml(film.title)}</strong>
          </article>
        `
      )
      .join("");

    filmCarousel.innerHTML = `<div class="film-carousel-track">${filmSlides}</div>`;
  }

  artGrid.innerHTML = storyData.arts
    .map(
      (art, index) => `
        <article class="art-card museum-piece ${escapeAttribute(art.layout ?? "")}">
          <figure class="renaissance-frame${art.image ? " has-image" : ""}" style="--swatch: ${escapeAttribute(art.color ?? "")}">
            ${
              art.image
                ? `<img class="museum-image" src="${escapeAttribute(art.image)}" alt="${escapeAttribute(art.alt ?? art.title)}" loading="lazy" />`
                : ""
            }
          </figure>
          <div class="museum-plaque">
            <small>Obra ${String(index + 1).padStart(2, "0")} · ${escapeHtml(art.tone ?? "memória")}</small>
            <strong>${escapeHtml(art.title)}</strong>
            <span>${escapeHtml(art.text)}</span>
          </div>
        </article>
      `
    )
    .join("");

  artGrid.querySelectorAll(".museum-image").forEach((image) => {
    image.addEventListener(
      "error",
      () => {
        image.closest(".museum-piece")?.classList.add("is-missing");
        image.remove();
      },
      { once: true }
    );
  });

  const memoryPlaces = storyData.places.slice(1);

  songList.innerHTML = memoryPlaces
    .map(
      (place, index) => `
        <article class="place-card place-card-${escapeAttribute(place.scene)}" style="--place-index: ${index}">
          <div class="pixel-place-scene scene-${escapeAttribute(place.scene)}" aria-hidden="true">
            <span class="pixel-layer pixel-layer-a"></span>
            <span class="pixel-layer pixel-layer-b"></span>
            <span class="pixel-layer pixel-layer-c"></span>
            <span class="pixel-layer pixel-layer-d"></span>
          </div>
          <div class="place-copy">
            <small>Quadro ${String(index + 1).padStart(2, "0")} · ${escapeHtml(place.tone)}</small>
            <strong>${escapeHtml(place.title)}</strong>
            <span>${escapeHtml(place.text)}</span>
          </div>
        </article>
      `
    )
    .join("");

  if (adventureGrid) {
    adventureGrid.innerHTML = storyData.adventures
      .map(
        (adventure, index) => `
          <article class="adventure-card ${escapeAttribute(adventure.layout ?? "")} frame-${escapeAttribute(adventure.frame ?? "memory")}" style="--adventure-index: ${index}">
            <figure class="adventure-frame">
              <img class="adventure-image" src="${escapeAttribute(adventure.image)}" alt="${escapeAttribute(adventure.alt ?? adventure.title)}" loading="lazy" />
            </figure>
            <div class="adventure-plaque">
              <small>Memoria ${String(index + 1).padStart(2, "0")} · ${escapeHtml(adventure.tone ?? "aventura")}</small>
              <strong>${escapeHtml(adventure.title)}</strong>
              <span>${escapeHtml(adventure.text)}</span>
            </div>
          </article>
        `
      )
      .join("");

    adventureGrid.querySelectorAll(".adventure-image").forEach((image) => {
      image.addEventListener(
        "error",
        () => {
          image.closest(".adventure-card")?.classList.add("is-missing");
          image.remove();
        },
        { once: true }
      );
    });
  }

  if (showGrid) {
    showGrid.innerHTML = storyData.shows
      .map(
        (show, index) => `
          <article class="show-card ${escapeAttribute(show.layout ?? "")} show-frame-${escapeAttribute(show.frame ?? "stage")}" style="--show-index: ${index}">
            <figure class="show-frame">
              <img class="show-image" src="${escapeAttribute(show.image)}" alt="${escapeAttribute(show.alt ?? show.title)}" loading="lazy" />
            </figure>
            <div class="show-plaque">
              <small>Show ${String(index + 1).padStart(2, "0")} · ${escapeHtml(show.tone ?? "rock")}</small>
              <strong>${escapeHtml(show.title)}</strong>
              <span>${escapeHtml(show.text)}</span>
            </div>
          </article>
        `
      )
      .join("");

    showGrid.querySelectorAll(".show-image").forEach((image) => {
      image.addEventListener(
        "error",
        () => {
          image.closest(".show-card")?.classList.add("is-missing");
          image.remove();
        },
        { once: true }
      );
    });
  }
}

function bindShoppingPlayer() {
  const player = document.querySelector("#shoppingMusicPlayer");
  const playButton = document.querySelector("#shoppingPlayButton");

  if (!player) {
    return;
  }

  const rows = [...player.querySelectorAll("[data-shopping-song]")];
  const playMemory = (index = 0) => {
    rows.forEach((row, rowIndex) => {
      row.classList.toggle("active", rowIndex === index);
    });
    player.classList.remove("is-playing");
    void player.offsetWidth;
    player.classList.add("is-playing");
    soundscape.playMotif(index);
    threeWorld.celebrate(index + 1);
  };

  rows.forEach((row) => {
    row.addEventListener("click", () => {
      playMemory(Number(row.dataset.shoppingSong ?? 0));
    });
  });

  playButton?.addEventListener("click", () => {
    const activeIndex = Math.max(0, rows.findIndex((row) => row.classList.contains("active")));
    playMemory(activeIndex);
  });
}

function setupSpotifyDock() {
  if (!spotifyDock || !spotifyFrame) {
    return;
  }

  const items = storyData.spotify?.items ?? [];
  const activeItem = items.find((item) => spotifyEmbedUrl(item.url || item.embedUrl));
  const embedUrl = activeItem ? spotifyEmbedUrl(activeItem.url || activeItem.embedUrl) : "";

  spotifyReady = Boolean(embedUrl);
  if (!spotifyReady) {
    spotifyDock.hidden = true;
    return;
  }

  spotifyFrame.src = embedUrl;
  spotifyTitle.textContent = activeItem.title || storyData.spotify.title || "Músicas de fundo";
  spotifyDescription.textContent =
    activeItem.text || storyData.spotify.text || "Toque pelo Spotify.";
  spotifyDock.hidden = true;

  spotifyToggle?.addEventListener("click", () => {
    spotifyDock.classList.toggle("is-open");
  });
}

function spotifyEmbedUrl(value) {
  if (!value) {
    return "";
  }

  try {
    const url = new URL(value);
    if (url.hostname !== "open.spotify.com") {
      return "";
    }

    const parts = url.pathname.split("/").filter(Boolean);
    const embedIndex = parts[0] === "embed" ? 1 : 0;
    const type = parts[embedIndex];
    const id = parts[embedIndex + 1];
    const allowed = new Set(["album", "artist", "episode", "playlist", "show", "track"]);

    if (!allowed.has(type) || !id) {
      return "";
    }

    return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`;
  } catch {
    return "";
  }
}

function bindAdventureBook() {
  if (!adventureBook || !adventureYes || !adventureNo) {
    return;
  }

  const bookSection = adventureBook.closest(".chapter-book-final");
  const bookHeartStage = adventureBook.querySelector(".heart-stage");
  let attempts = 0;
  let noX = 0;
  let noY = 0;

  const openBook = () => {
    adventureBook.classList.add("is-open");
  };

  if (bookSection) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting && entry.intersectionRatio > 0.32);
        if (visible) {
          window.setTimeout(openBook, 220);
          observer.disconnect();
        }
      },
      { threshold: [0.18, 0.32, 0.52] }
    );
    observer.observe(bookSection);
  }

  window.setTimeout(() => {
    if (bookSection?.getBoundingClientRect().top < window.innerHeight * 0.78) {
      openBook();
    }
  }, 450);

  const clampNoPosition = (x, y) => {
    const actionsRect = adventureNo.closest(".book-page-right")?.getBoundingClientRect();
    const buttonRect = adventureNo.getBoundingClientRect();
    const limitX = Math.max(42, (actionsRect?.width ?? 320) * 0.32);
    const limitY = Math.max(28, (actionsRect?.height ?? 240) * 0.22);
    const safeX = clamp(x, -limitX, limitX);
    const safeY = clamp(y, -limitY, limitY);
    return {
      x: Number.isFinite(safeX) ? safeX : 0,
      y: Number.isFinite(safeY) ? safeY : 0,
      buttonRect
    };
  };

  const escapeNo = (event) => {
    if (adventureBook.classList.contains("is-yes")) {
      return;
    }

    attempts += 1;
    const rect = adventureNo.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const pointerX = event?.clientX ?? centerX - 1;
    const pointerY = event?.clientY ?? centerY - 1;
    const awayX = centerX - pointerX || (attempts % 2 === 0 ? -1 : 1);
    const awayY = centerY - pointerY || (attempts % 3 === 0 ? -1 : 1);
    const distance = Math.hypot(awayX, awayY) || 1;
    const jump = 62 + Math.min(attempts, 7) * 14;
    const wobble = attempts % 2 === 0 ? -24 : 24;
    const next = clampNoPosition(
      noX + (awayX / distance) * jump + wobble,
      noY + (awayY / distance) * (jump * 0.58) - (attempts % 3 === 0 ? 26 : -16)
    );

    noX = next.x;
    noY = next.y;
    adventureNo.style.setProperty("--escape-x", `${noX}px`);
    adventureNo.style.setProperty("--escape-y", `${noY}px`);
    adventureNo.classList.add("is-escaping");
    adventureBook.dataset.noAttempts = String(attempts);
    soundscape?.playMotif?.(attempts % 2 === 0 ? 4 : 1);
  };

  adventureBook.addEventListener("pointermove", (event) => {
    if (adventureBook.classList.contains("is-yes")) {
      return;
    }
    const rect = adventureNo.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    if (Math.hypot(event.clientX - centerX, event.clientY - centerY) < 112) {
      escapeNo(event);
    }
  });

  adventureNo.addEventListener("pointerenter", escapeNo);
  adventureNo.addEventListener("focus", escapeNo);
  adventureNo.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    escapeNo(event);
  });
  adventureNo.addEventListener("click", (event) => {
    event.preventDefault();
    escapeNo(event);
  });

  adventureYes.addEventListener("click", () => {
    adventureBook.classList.add("is-open", "is-yes");
    adventureYes.setAttribute("aria-pressed", "true");
    adventureNo.setAttribute("aria-hidden", "true");
    bookHeartStage?.setAttribute("aria-hidden", "false");
    soundscape.playMotif(2);
    window.setTimeout(() => {
      heartParticleField?.resize();
      heartParticleField?.start();
      heartParticleField?.burst(2.4);
    }, 180);
  });
}

function bindStoryNavigation() {
  storyRail.querySelectorAll("[data-target]").forEach((button) => {
    button.addEventListener("click", () => {
      document
        .querySelector(`#${button.dataset.target}`)
        .scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function bindStoryObserver() {
  const chapters = [...document.querySelectorAll(".chapter")];
  const isScenePreview = new URLSearchParams(window.location.search).has("scene");
  const observer = new IntersectionObserver(
    (entries) => {
      if (isScenePreview) {
        return;
      }
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (!visible) {
        return;
      }

      const index = chapters.indexOf(visible.target);
      app.dataset.storyIndex = String(index);
      threeWorld.setStoryIndex(index);
      threeWorld.setStoryProgress(index);
      catCaption.textContent = storyData.catCaptions[index] ?? storyData.catCaptions[0];
      storyRail.querySelectorAll(".rail-dot").forEach((dot) => {
        dot.classList.toggle("active", dot.dataset.target === visible.target.id);
      });
    },
    { threshold: [0.42, 0.68] }
  );

  chapters.forEach((chapter) => observer.observe(chapter));
}

function bindStoryProgress() {
  const chapters = [...document.querySelectorAll(".chapter")];
  const isScenePreview = new URLSearchParams(window.location.search).has("scene");
  let ticking = false;

  const update = () => {
    ticking = false;
    if (isScenePreview) {
      return;
    }
    if (!chapters.length || story.hidden) {
      return;
    }

    const viewportMarker = window.scrollY + window.innerHeight * 0.52;
    const centers = chapters.map(
      (chapter) => chapter.offsetTop + chapter.offsetHeight * 0.52
    );
    let progress = 0;

    for (let index = 0; index < centers.length - 1; index += 1) {
      if (viewportMarker >= centers[index] && viewportMarker <= centers[index + 1]) {
        const span = centers[index + 1] - centers[index] || 1;
        progress = index + (viewportMarker - centers[index]) / span;
        break;
      }

      if (viewportMarker > centers[index + 1]) {
        progress = index + 1;
      }
    }

    threeWorld.setStoryProgress(progress);
  };

  const requestUpdate = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  requestUpdate();
}

function bindEpicVoyage() {
  const voyage = document.querySelector("#epicVoyage");
  if (!voyage) {
    return;
  }

  const steps = [...voyage.querySelectorAll(".epic-step")];
  const markers = [...voyage.querySelectorAll("[data-epic-step]")];
  const nowPlaying = voyage.querySelector(".epic-now-playing");
  const ocean = voyage.querySelector(".epic-ocean");
  const shipStops = [
    { x: 52, y: 9, rotate: 8 },
    { x: 64, y: 27, rotate: -7 },
    { x: 43, y: 45, rotate: 10 },
    { x: 59, y: 63, rotate: -11 },
    { x: 48, y: 84, rotate: 4 },
  ];
  let ticking = false;
  let activeSong = "";

  const easeInOut = (value) => value * value * (3 - 2 * value);
  const lerp = (start, end, amount) => start + (end - start) * amount;
  const stepCount = Math.max(1, steps.length);
  const maxIndex = Math.max(0, stepCount - 1);

  const update = () => {
    ticking = false;
    const rect = voyage.getBoundingClientRect();
    const travel = Math.max(1, rect.height - window.innerHeight);
    const progress = clamp(-rect.top / travel, 0, 1);
    const rawStep = progress * stepCount;
    const activeIndex = clamp(Math.floor(rawStep), 0, maxIndex);
    const nextIndex = clamp(activeIndex + 1, 0, maxIndex);
    const local = activeIndex >= maxIndex ? 1 : easeInOut(clamp(rawStep - activeIndex, 0, 1));
    const from = shipStops[activeIndex] ?? shipStops[0];
    const to = shipStops[nextIndex] ?? from;
    const shipWave = Math.sin(progress * Math.PI * 8) * 0.9;
    const shipX = lerp(from.x, to.x, local) + shipWave;
    const shipY = lerp(from.y, to.y, local);
    const shipRotate = lerp(from.rotate, to.rotate, local) + Math.cos(progress * Math.PI * 6) * 1.8;
    const pathHeight = clamp(((activeIndex + local) / maxIndex) * 92, 0, 92);
    const finalReveal = clamp((progress - 0.92) / 0.08, 0, 1);
    const finalStage = progress >= 0.9;

    voyage.style.setProperty("--epic-progress", progress.toFixed(4));
    voyage.style.setProperty("--epic-active-step", activeIndex);
    voyage.style.setProperty("--epic-step-index", activeIndex);
    voyage.style.setProperty("--epic-step-local", local.toFixed(4));
    voyage.style.setProperty("--epic-ship-x", `${shipX.toFixed(2)}%`);
    voyage.style.setProperty("--epic-ship-y", `${shipY.toFixed(2)}%`);
    voyage.style.setProperty("--epic-ship-rotate", `${shipRotate.toFixed(2)}deg`);
    voyage.style.setProperty("--epic-path-height", `${pathHeight.toFixed(2)}%`);
    voyage.style.setProperty("--epic-star-opacity", `${(0.86 - progress * 0.4).toFixed(3)}`);
    voyage.style.setProperty("--epic-ithaca-opacity", `${finalReveal.toFixed(3)}`);
    voyage.style.setProperty("--epic-ithaca-y", `${((1 - finalReveal) * 28).toFixed(2)}px`);
    voyage.classList.toggle("is-final-active", finalStage);
    ocean?.setAttribute("data-current-step", String(activeIndex + 1));

    steps.forEach((step, index) => {
      const distance = index - activeIndex;
      step.classList.toggle("is-active", index === activeIndex);
      step.classList.toggle("is-before", index < activeIndex);
      step.classList.toggle("is-after", index > activeIndex);
      step.style.setProperty("--epic-step-distance", distance);
      step.style.setProperty("--epic-step-abs-distance", Math.abs(distance));
    });

    markers.forEach((marker) => {
      const markerStep = Number(marker.dataset.epicStep ?? -1);
      marker.classList.toggle("is-current", markerStep === activeIndex);
      marker.classList.toggle("is-past", markerStep < activeIndex);
      marker.classList.toggle("is-future", markerStep > activeIndex);
    });

    const current = steps[activeIndex];
    if (current && nowPlaying && current.dataset.song !== activeSong) {
      activeSong = current.dataset.song ?? "";
      nowPlaying.href = current.dataset.songUrl || nowPlaying.href;
      nowPlaying.querySelector("strong").textContent = activeSong;
      nowPlaying.querySelector("em").textContent = current.dataset.saga ?? "EPIC";
    }
  };

  const requestUpdate = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  requestUpdate();
}

function setGateBusy(isBusy, status) {
  speakButton.disabled = isBusy;
  if (skipGate) {
    skipGate.disabled = isBusy;
  }
  speakButton.classList.toggle("is-listening", isBusy);
  if (status) {
    voiceStatus.textContent = status;
  }
}

function setSetupBusy(isBusy, status) {
  [enrollHis, enrollHers, clearVoices].forEach((button) => {
    button.disabled = isBusy;
  });
  if (status) {
    setupStatus.textContent = status;
  }
}

function updateSetupStatus() {
  const profiles = loadVoiceProfiles();
  const labels = Object.keys(profiles);
  if (labels.length === 0) {
    setupStatus.textContent = "Nenhuma voz treinada ainda.";
    return;
  }
  setupStatus.textContent = `Vozes treinadas: ${labels.join(" e ")}.`;
}

function hasVoiceProfiles() {
  return Object.keys(loadVoiceProfiles()).length >= 2;
}

function loadVoiceProfiles() {
  try {
    return JSON.parse(localStorage.getItem(VOICE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function verifyVoice(vector) {
  const profiles = loadVoiceProfiles();
  let best = { ok: false, label: "", score: 0 };

  Object.values(profiles).forEach((profile) => {
    const score = compareVectors(vector, profile.vector);
    if (score > best.score) {
      best = {
        ok: score >= 0.66,
        label: profile.label,
        score
      };
    }
  });

  return best;
}

async function captureVoiceAndWords(duration = 3000) {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("media-unsupported");
  }

  if (!SpeechRecognition) {
    throw new Error("speech-unsupported");
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true
    }
  });

  const recorder = new MediaRecorder(stream);
  const chunks = [];
  const capturedPhrases = [];

  recorder.addEventListener("dataavailable", (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data);
    }
  });

  const recognition = new SpeechRecognition();
  recognition.lang = "pt-BR";
  recognition.interimResults = true;
  recognition.continuous = true;
  recognition.maxAlternatives = 5;
  recognition.addEventListener("result", (event) => {
    [...event.results].forEach((result) => {
      for (let index = 0; index < result.length; index += 1) {
        const phrase = result[index]?.transcript ?? "";
        if (phrase) {
          capturedPhrases.push(phrase);
        }
      }
    });
  });

  const recorderDone = new Promise((resolve) => {
    recorder.addEventListener("stop", resolve, { once: true });
  });

  recorder.start();
  try {
    recognition.start();
  } catch {
    stream.getTracks().forEach((track) => track.stop());
    throw new Error("speech-start-failed");
  }

  await wait(duration);

  try {
    recognition.stop();
  } catch {
    // The browser may have stopped recognition automatically.
  }

  if (recorder.state !== "inactive") {
    recorder.stop();
  }

  await recorderDone;
  stream.getTracks().forEach((track) => track.stop());

  return {
    transcript: capturedPhrases.join(" "),
    blob: new Blob(chunks, { type: recorder.mimeType || "audio/webm" })
  };
}

async function createVoiceFingerprint(blob) {
  const arrayBuffer = await blob.arrayBuffer();
  const audioContext = new AudioContext();
  const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
  const raw = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate;
  const trimmed = trimSilence(raw, sampleRate);

  if (trimmed.length < sampleRate * 0.3) {
    throw new Error("voice-too-short");
  }

  const vector = [];
  const windows = 16;

  for (let index = 0; index < windows; index += 1) {
    const start = Math.floor((trimmed.length / windows) * index);
    const end = Math.floor((trimmed.length / windows) * (index + 1));
    const slice = trimmed.subarray(start, end);
    const stats = segmentStats(slice);
    vector.push(stats.rms, stats.zcr, stats.peak);
  }

  vector.push(estimatePitch(trimmed, sampleRate));
  vector.push(trimmed.length / sampleRate / 4);
  await audioContext.close();
  return normalizeVector(vector);
}

function trimSilence(samples, sampleRate) {
  const threshold = 0.01;
  let start = 0;
  let end = samples.length - 1;

  while (start < samples.length && Math.abs(samples[start]) < threshold) {
    start += 1;
  }

  while (end > start && Math.abs(samples[end]) < threshold) {
    end -= 1;
  }

  const padding = Math.floor(sampleRate * 0.12);
  return samples.subarray(
    Math.max(0, start - padding),
    Math.min(samples.length, end + padding)
  );
}

function segmentStats(samples) {
  if (samples.length === 0) {
    return { rms: 0, zcr: 0, peak: 0 };
  }

  let sumSquares = 0;
  let crossings = 0;
  let peak = 0;

  for (let index = 0; index < samples.length; index += 1) {
    const sample = samples[index];
    sumSquares += sample * sample;
    peak = Math.max(peak, Math.abs(sample));
    if (index > 0 && Math.sign(sample) !== Math.sign(samples[index - 1])) {
      crossings += 1;
    }
  }

  return {
    rms: Math.sqrt(sumSquares / samples.length),
    zcr: crossings / samples.length,
    peak
  };
}

function estimatePitch(samples, sampleRate) {
  const maxSamples = Math.min(samples.length, Math.floor(sampleRate * 0.8));
  const segment = samples.subarray(0, maxSamples);
  const minLag = Math.floor(sampleRate / 320);
  const maxLag = Math.floor(sampleRate / 75);
  let bestLag = minLag;
  let bestCorrelation = 0;

  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let correlation = 0;
    for (let index = 0; index < segment.length - lag; index += 1) {
      correlation += segment[index] * segment[index + lag];
    }
    if (correlation > bestCorrelation) {
      bestCorrelation = correlation;
      bestLag = lag;
    }
  }

  const hz = sampleRate / bestLag;
  return Math.min(1, Math.max(0, (hz - 75) / 245));
}

function normalizeVector(vector) {
  const magnitude = Math.hypot(...vector) || 1;
  return vector.map((value) => Number((value / magnitude).toFixed(5)));
}

function compareVectors(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
    return 0;
  }

  const dot = a.reduce((sum, value, index) => sum + value * b[index], 0);
  const distance = Math.hypot(...a.map((value, index) => value - b[index]));
  return Math.max(0, Math.min(1, dot - distance * 0.08));
}

function readableVoiceError(error) {
  const message = error?.message ?? "";
  const copy = {
    "media-unsupported": "Este navegador nao liberou captura de microfone.",
    "speech-unsupported":
      "Use Chrome ou Edge para reconhecimento de fala em portugues.",
    "speech-start-failed":
      "O reconhecimento de fala nao iniciou. Recarregue e tente de novo.",
    "voice-too-short": "A voz ficou curta demais. Tente falar mais perto do microfone."
  };

  if (message.includes("Permission denied") || message.includes("NotAllowedError")) {
    return "Permita o microfone para abrir o portal.";
  }

  return copy[message] ?? "Nao consegui ouvir direito. Vamos tentar de novo.";
}

function normalizeText(value) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function saidLovePhrase(value) {
  const normalized = normalizeText(value);
  const compact = normalized.replace(/\s+/g, "");

  if (
    normalized.includes(PHRASE) ||
    compact.includes("euteamo") ||
    compact.includes("teamo")
  ) {
    return true;
  }

  const words = normalized.split(" ").filter(Boolean);
  for (let index = 0; index < words.length - 2; index += 1) {
    const candidate = words.slice(index, index + 3).join("");
    if (editDistance(candidate, "euteamo") <= 2) {
      return true;
    }
  }

  return editDistance(compact, "euteamo") <= 2;
}

function editDistance(a, b) {
  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  const current = new Array(b.length + 1);

  for (let i = 1; i <= a.length; i += 1) {
    current[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    previous.splice(0, previous.length, ...current);
  }

  return previous[b.length];
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };
    return map[char];
  });
}

function escapeAttribute(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };
    return map[char];
  });
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function easeInOutCubic(value) {
  return value < 0.5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

class ParticleHeadline {
  constructor(canvas, text) {
    this.canvas = canvas;
    this.gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      premultipliedAlpha: false
    });
    this.text = text;
    this.mouse = { x: -9999, y: -9999, active: false };
    this.targets = new Float32Array(0);
    this.positions = new Float32Array(0);
    this.velocities = new Float32Array(0);
    this.colors = new Float32Array(0);
    this.animation = null;
    this.resize = this.resize.bind(this);
    this.tick = this.tick.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerLeave = this.handlePointerLeave.bind(this);
    this.program = this.createProgram();
    this.positionBuffer = this.gl.createBuffer();
    this.colorBuffer = this.gl.createBuffer();
    window.addEventListener("resize", this.resize);
    this.canvas.addEventListener("pointermove", this.handlePointerMove);
    this.canvas.addEventListener("pointerleave", this.handlePointerLeave);
    this.resize();
    this.tick();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, rect.width);
    this.height = Math.max(160, rect.height);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.createTargets();
  }

  createTargets() {
    const offscreen = document.createElement("canvas");
    const context = offscreen.getContext("2d");
    offscreen.width = Math.floor(this.width);
    offscreen.height = Math.floor(this.height);
    context.clearRect(0, 0, this.width, this.height);
    context.fillStyle = "#fff";
    context.textAlign = "center";
    context.textBaseline = "middle";
    this.fontSize = this.fitFontSize(context);
    context.font = `900 ${this.fontSize}px Arial Black, Impact, sans-serif`;

    this.drawParticleLines(context, "fill");

    const imageData = context.getImageData(0, 0, offscreen.width, offscreen.height);
    const targets = [];
    const gap = this.width < 520 ? 4 : 3;

    for (let y = 0; y < imageData.height; y += gap) {
      for (let x = 0; x < imageData.width; x += gap) {
        const index = (y * imageData.width + x) * 4 + 3;
        if (imageData.data[index] > 128) {
          targets.push({ x, y });
        }
      }
    }

    const maxParticles = this.width < 520 ? 2200 : 6800;
    const selected = targets
      .sort(() => Math.random() - 0.5)
      .slice(0, maxParticles);

    const previous = this.positions;
    this.targets = new Float32Array(selected.length * 2);
    this.positions = new Float32Array(selected.length * 2);
    this.velocities = new Float32Array(selected.length * 2);
    this.colors = new Float32Array(selected.length * 3);

    selected.forEach((target, index) => {
      const offset = index * 2;
      const colorOffset = index * 3;
      const palette =
        index % 5 === 0
          ? [1, 0.42, 0.58]
          : index % 3 === 0
            ? [0.39, 0.98, 0.93]
            : [1, 0.78, 0.32];

      this.targets[offset] = target.x * this.dpr;
      this.targets[offset + 1] = target.y * this.dpr;
      this.positions[offset] =
        previous[offset] ?? this.targets[offset] + (Math.random() - 0.5) * 80 * this.dpr;
      this.positions[offset + 1] =
        previous[offset + 1] ?? this.targets[offset + 1] + (Math.random() - 0.5) * 70 * this.dpr;
      this.velocities[offset] = (Math.random() - 0.5) * 2;
      this.velocities[offset + 1] = (Math.random() - 0.5) * 2;
      this.colors[colorOffset] = palette[0];
      this.colors[colorOffset + 1] = palette[1];
      this.colors[colorOffset + 2] = palette[2];
    });

    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.colorBuffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, this.colors, this.gl.STATIC_DRAW);
  }

  tick() {
    const repelRadius = 92 * this.dpr;
    const repelForce = 2.8 * this.dpr;

    for (let index = 0; index < this.positions.length; index += 2) {
      const x = this.positions[index];
      const y = this.positions[index + 1];
      const tx = this.targets[index];
      const ty = this.targets[index + 1];
      let vx = this.velocities[index] + (tx - x) * 0.07;
      let vy = this.velocities[index + 1] + (ty - y) * 0.07;

      if (this.mouse.active) {
        const dx = x - this.mouse.x;
        const dy = y - this.mouse.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 0 && distance < repelRadius) {
          const push = (1 - distance / repelRadius) * repelForce;
          vx += (dx / distance) * push;
          vy += (dy / distance) * push;
        }
      }

      vx *= 0.72;
      vy *= 0.72;
      this.velocities[index] = vx;
      this.velocities[index + 1] = vy;
      this.positions[index] = x + vx;
      this.positions[index + 1] = y + vy;
    }

    this.renderParticles();
    this.animation = requestAnimationFrame(this.tick);
  }

  stop() {
    cancelAnimationFrame(this.animation);
    window.removeEventListener("resize", this.resize);
    this.canvas.removeEventListener("pointermove", this.handlePointerMove);
    this.canvas.removeEventListener("pointerleave", this.handlePointerLeave);
  }

  fitFontSize(context) {
    let size = this.width < 420 ? 28 : this.width < 760 ? 42 : 70;
    do {
      context.font = `900 ${size}px Arial Black, Impact, sans-serif`;
      const widest = Math.max(
        context.measureText("FALE EU TE AMO").width,
        context.measureText("E ENTRE").width
      );
      if (widest <= this.width * 0.94) {
        return size;
      }
      size -= 2;
    } while (size > 28);

    return size;
  }

  drawParticleLines(context, mode) {
    const firstY = this.height / 2 - this.fontSize * 0.42;
    const secondY = this.height / 2 + this.fontSize * 0.56;
    context[`${mode}Text`]("FALE EU TE AMO", this.width / 2, firstY);
    context[`${mode}Text`]("E ENTRE", this.width / 2, secondY);
  }

  handlePointerMove(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = (event.clientX - rect.left) * this.dpr;
    this.mouse.y = (event.clientY - rect.top) * this.dpr;
    this.mouse.active = true;
  }

  handlePointerLeave() {
    this.mouse.active = false;
  }

  createProgram() {
    const gl = this.gl;
    const vertex = this.compileShader(
      gl.VERTEX_SHADER,
      `
        attribute vec2 a_position;
        attribute vec3 a_color;
        uniform vec2 u_resolution;
        uniform float u_pointSize;
        varying vec3 v_color;

        void main() {
          vec2 zeroToOne = a_position / u_resolution;
          vec2 clip = zeroToOne * 2.0 - 1.0;
          gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
          gl_PointSize = u_pointSize;
          v_color = a_color;
        }
      `
    );
    const fragment = this.compileShader(
      gl.FRAGMENT_SHADER,
      `
        precision mediump float;
        varying vec3 v_color;

        void main() {
          vec2 pixel = abs(gl_PointCoord - 0.5);
          float edge = step(max(pixel.x, pixel.y), 0.48);
          gl_FragColor = vec4(v_color, edge);
        }
      `
    );
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    return program;
  }

  compileShader(type, source) {
    const shader = this.gl.createShader(type);
    this.gl.shaderSource(shader, source);
    this.gl.compileShader(shader);
    return shader;
  }

  renderParticles() {
    const gl = this.gl;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.useProgram(this.program);

    const positionLocation = gl.getAttribLocation(this.program, "a_position");
    const colorLocation = gl.getAttribLocation(this.program, "a_color");
    const resolutionLocation = gl.getUniformLocation(this.program, "u_resolution");
    const pointSizeLocation = gl.getUniformLocation(this.program, "u_pointSize");

    gl.uniform2f(resolutionLocation, this.canvas.width, this.canvas.height);
    gl.uniform1f(pointSizeLocation, this.width < 520 ? 3.2 * this.dpr : 2.7 * this.dpr);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.positions, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
    gl.enableVertexAttribArray(colorLocation);
    gl.vertexAttribPointer(colorLocation, 3, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.POINTS, 0, this.positions.length / 2);
  }
}

class MaskParticleField {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.options = {
      maxDesktop: 30000,
      maxMobile: 14000,
      sampleDesktop: 2,
      sampleMobile: 3,
      pointDesktop: 2.5,
      pointMobile: 2.8,
      returnIdle: 0.032,
      returnActive: 0.006,
      friction: 0.934,
      maxSpeed: 16,
      mouseFollowRadiusDesktop: 190,
      mouseFollowRadiusMobile: 132,
      trailTubeDesktop: 178,
      trailTubeMobile: 118,
      mousePull: 3.2,
      pathEdgeDesktop: 62,
      pathEdgeMobile: 40,
      pathTargetPull: 0.032,
      pathTargetCap: 0.052,
      pathFollow: 1.9,
      pathOrbit: 0.9,
      headPush: 1.2,
      sidePush: 0.42,
      noise: 0.04,
      initialScatterDesktop: 0.55,
      initialScatterMobile: 0.55,
      colorMode: "door",
      drawMask: drawMoriaDoorMask,
      ...options
    };
    this.gl = canvas?.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false
    });

    this.positions = new Float32Array(0);
    this.targets = new Float32Array(0);
    this.velocities = new Float32Array(0);
    this.colors = new Float32Array(0);
    this.alphas = new Float32Array(0);
    this.seeds = new Float32Array(0);
    this.trail = [];
    this.pointer = { active: false, x: 0, y: 0, lastX: 0, lastY: 0, lastTime: 0 };
    this.lastMove = -9999;
    this.time = 0;
    this.animation = null;
    this.resize = this.resize.bind(this);
    this.tick = this.tick.bind(this);
    this.pushPointer = this.pushPointer.bind(this);
    this.clearTrail = this.clearTrail.bind(this);

    if (!this.gl) {
      return;
    }

    this.program = this.createProgram();
    this.buffers = {
      position: this.gl.createBuffer(),
      color: this.gl.createBuffer(),
      alpha: this.gl.createBuffer(),
      seed: this.gl.createBuffer()
    };
    this.locations = {
      position: this.gl.getAttribLocation(this.program, "a_position"),
      color: this.gl.getAttribLocation(this.program, "a_color"),
      alpha: this.gl.getAttribLocation(this.program, "a_alpha"),
      seed: this.gl.getAttribLocation(this.program, "a_seed"),
      resolution: this.gl.getUniformLocation(this.program, "u_resolution"),
      pointSize: this.gl.getUniformLocation(this.program, "u_pointSize"),
      time: this.gl.getUniformLocation(this.program, "u_time")
    };

    window.addEventListener("resize", this.resize);
    this.canvas.addEventListener("pointermove", this.pushPointer);
    this.canvas.addEventListener("pointerleave", this.clearTrail);
    this.canvas.addEventListener("pointercancel", this.clearTrail);
    this.resize();
    if (this.options.autostart !== false) {
      this.start();
    }
  }

  start() {
    if (this.animation || !this.gl) {
      return;
    }
    this.animation = requestAnimationFrame(this.tick);
  }

  pause() {
    cancelAnimationFrame(this.animation);
    this.animation = null;
  }

  stop() {
    this.pause();
    window.removeEventListener("resize", this.resize);
    this.canvas.removeEventListener("pointermove", this.pushPointer);
    this.canvas.removeEventListener("pointerleave", this.clearTrail);
    this.canvas.removeEventListener("pointercancel", this.clearTrail);
  }

  resize() {
    if (!this.gl) {
      return;
    }

    const rect = this.canvas.getBoundingClientRect();
    const parent = this.canvas.parentElement?.getBoundingClientRect();
    this.width = Math.max(320, rect.width || parent?.width || window.innerWidth);
    this.height = Math.max(260, rect.height || parent?.height || window.innerHeight * 0.65);
    this.mobile = this.width < 640;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.mobile ? 1.45 : 1.7);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.buildParticles();
  }

  buildParticles() {
    const mask = document.createElement("canvas");
    mask.width = Math.floor(this.width);
    mask.height = Math.floor(this.height);
    const context = mask.getContext("2d", { willReadFrequently: true });
    context.clearRect(0, 0, mask.width, mask.height);
    this.options.drawMask(context, mask.width, mask.height, this.mobile);

    const imageData = context.getImageData(0, 0, mask.width, mask.height);
    const candidates = [];
    const sample = this.mobile ? this.options.sampleMobile : this.options.sampleDesktop;

    for (let y = 0; y < imageData.height; y += sample) {
      for (let x = 0; x < imageData.width; x += sample) {
        const alpha = imageData.data[(y * imageData.width + x) * 4 + 3];
        if (alpha > 24) {
          candidates.push([x * this.dpr, y * this.dpr, alpha / 255]);
        }
      }
    }

    for (let index = candidates.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(Math.random() * (index + 1));
      [candidates[index], candidates[swap]] = [candidates[swap], candidates[index]];
    }

    const max = this.mobile ? this.options.maxMobile : this.options.maxDesktop;
    const selected = candidates.slice(0, Math.min(max, candidates.length));
    const previous = this.positions;
    const count = selected.length;

    this.positions = new Float32Array(count * 2);
    this.targets = new Float32Array(count * 2);
    this.velocities = new Float32Array(count * 2);
    this.colors = new Float32Array(count * 3);
    this.alphas = new Float32Array(count);
    this.seeds = new Float32Array(count);

    selected.forEach(([x, y, alpha], index) => {
      const offset = index * 2;
      const colorOffset = index * 3;
      const seed = Math.random();
      const color = this.colorForParticle(seed, x / this.canvas.width, y / this.canvas.height);

      this.targets[offset] = x;
      this.targets[offset + 1] = y;
      const initialScatter =
        (this.mobile
          ? this.options.initialScatterMobile
          : this.options.initialScatterDesktop) * this.dpr;
      this.positions[offset] =
        previous[offset] ?? x + (Math.random() - 0.5) * this.width * initialScatter;
      this.positions[offset + 1] =
        previous[offset + 1] ?? y + (Math.random() - 0.5) * this.height * initialScatter;
      this.velocities[offset] = (Math.random() - 0.5) * 2.5;
      this.velocities[offset + 1] = (Math.random() - 0.5) * 2.5;
      this.colors[colorOffset] = color[0];
      this.colors[colorOffset + 1] = color[1];
      this.colors[colorOffset + 2] = color[2];
      this.alphas[index] = 0.34 + alpha * 0.66;
      this.seeds[index] = seed;
    });

    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.position);
    gl.bufferData(gl.ARRAY_BUFFER, this.positions, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.color);
    gl.bufferData(gl.ARRAY_BUFFER, this.colors, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.alpha);
    gl.bufferData(gl.ARRAY_BUFFER, this.alphas, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.seed);
    gl.bufferData(gl.ARRAY_BUFFER, this.seeds, gl.STATIC_DRAW);
  }

  colorForParticle(seed, xRatio, yRatio) {
    if (this.options.colorMode === "heart") {
      return seed > 0.78
        ? [1, 0.82, 0.78]
        : seed > 0.42
          ? [1, 0.08 + yRatio * 0.16, 0.18]
          : [0.72 + xRatio * 0.22, 0.02, 0.08];
    }

    if (this.options.colorMode === "title") {
      return seed > 0.84
        ? [1, 0.98, 0.78]
        : seed > 0.48
          ? [0.54, 1, 0.96]
          : [1, 0.42 + yRatio * 0.14, 0.78];
    }

    return seed > 0.82
      ? [0.98, 1, 0.96]
      : seed > 0.48
        ? [0.5 + xRatio * 0.12, 0.98, 1]
        : [0.16 + yRatio * 0.14, 0.75, 1];
  }

  pushPointer(event) {
    const rect = this.canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * this.dpr;
    const y = (event.clientY - rect.top) * this.dpr;
    const now = performance.now();
    const dt = Math.max(16, now - (this.pointer.lastTime || now));
    const vx = this.pointer.lastTime ? ((x - this.pointer.lastX) / dt) * 16.67 : 0;
    const vy = this.pointer.lastTime ? ((y - this.pointer.lastY) / dt) * 16.67 : 0;

    this.pointer = {
      active: true,
      x,
      y,
      lastX: x,
      lastY: y,
      lastTime: now
    };
    this.lastMove = now;

    const previous = this.trail[this.trail.length - 1];
    if (!previous || Math.hypot(x - previous.x, y - previous.y) > 3.2 * this.dpr) {
      this.trail.push({ x, y, vx, vy, life: 1 });
      while (this.trail.length > 128) {
        this.trail.shift();
      }
    }
  }

  clearTrail() {
    this.pointer.active = false;
    this.pointer.lastTime = 0;
    this.trail.length = 0;
    this.lastMove = -9999;
  }

  sampleTrail(px, py) {
    if (this.trail.length < 2) {
      return null;
    }

    const tube = (this.mobile ? this.options.trailTubeMobile : this.options.trailTubeDesktop) * this.dpr;
    let best = null;
    let bestScore = 0;

    for (let index = 1; index < this.trail.length; index += 1) {
      const a = this.trail[index - 1];
      const b = this.trail[index];
      const abx = b.x - a.x;
      const aby = b.y - a.y;
      const len2 = abx * abx + aby * aby || 1;
      const u = clamp(((px - a.x) * abx + (py - a.y) * aby) / len2, 0, 1);
      const cx = a.x + abx * u;
      const cy = a.y + aby * u;
      const dx = px - cx;
      const dy = py - cy;
      const d2 = dx * dx + dy * dy;
      const trailAge = (this.trail.length - index) / Math.max(1, this.trail.length);
      const radius = tube * (1.08 - trailAge * 0.42);

      if (d2 < radius * radius) {
        const distance = Math.sqrt(d2) || 1;
        const length = Math.sqrt(len2) || 1;
        const life = (a.life * (1 - u) + b.life * u) * (1 - trailAge * 0.18);
        const score = Math.pow(1 - distance / radius, 1.25) * life;

        if (score > bestScore) {
          bestScore = score;
          best = {
            x: cx,
            y: cy,
            d: distance,
            tx: abx / length,
            ty: aby / length,
            nx: distance > 1 ? dx / distance : -aby / length,
            ny: distance > 1 ? dy / distance : abx / length,
            vx: a.vx * (1 - u) + b.vx * u,
            vy: a.vy * (1 - u) + b.vy * u,
            score,
            head: index > this.trail.length - 5
          };
        }
      }
    }

    return best;
  }

  tick(now = 0) {
    if (!this.gl) {
      return;
    }

    this.time = now * 0.001;
    const active = now - this.lastMove < 190;
    const recent = now - this.lastMove < 520;
    const returnForce = recent ? this.options.returnActive : this.options.returnIdle;
    const mouseRadius =
      (this.mobile
        ? this.options.mouseFollowRadiusMobile
        : this.options.mouseFollowRadiusDesktop) * this.dpr;

    for (let index = this.trail.length - 1; index >= 0; index -= 1) {
      this.trail[index].life *= active ? 0.965 : 0.88;
      if (this.trail[index].life < 0.028) {
        this.trail.splice(index, 1);
      }
    }

    for (let index = 0; index < this.positions.length; index += 2) {
      const seedIndex = index / 2;
      let x = this.positions[index];
      let y = this.positions[index + 1];
      let vx = this.velocities[index];
      let vy = this.velocities[index + 1];
      const tx = this.targets[index];
      const ty = this.targets[index + 1];

      vx += (tx - x) * returnForce;
      vy += (ty - y) * returnForce;

      if (active && this.trail.length) {
        const mdx = this.pointer.x - x;
        const mdy = this.pointer.y - y;
        const md2 = mdx * mdx + mdy * mdy;

        if (md2 < mouseRadius * mouseRadius) {
          const distance = Math.sqrt(md2) || 1;
          const strength = Math.pow(1 - distance / mouseRadius, 1.45);
          vx += (mdx / distance) * strength * this.options.mousePull * this.dpr;
          vy += (mdy / distance) * strength * this.options.mousePull * this.dpr;
        }

        const hit = this.sampleTrail(x, y);
        if (hit) {
          const gesture = Math.hypot(hit.vx, hit.vy);
          let dirX = hit.tx;
          let dirY = hit.ty;
          if (gesture > 0.01 && dirX * hit.vx + dirY * hit.vy < 0) {
            dirX *= -1;
            dirY *= -1;
          }
          const side = this.seeds[seedIndex] > 0.5 ? 1 : -1;
          const edge =
            (this.mobile ? this.options.pathEdgeMobile : this.options.pathEdgeDesktop) *
            this.dpr *
            side;
          const pull = Math.min(
            this.options.pathTargetCap,
            this.options.pathTargetPull * hit.score * (hit.head ? 1.65 : 1)
          );
          vx += (hit.x + hit.nx * edge - x) * pull;
          vy += (hit.y + hit.ny * edge - y) * pull;
          vx += dirX * hit.score * this.options.pathFollow * this.dpr;
          vy += dirY * hit.score * this.options.pathFollow * this.dpr;
          vx += -hit.ty * hit.score * side * this.options.pathOrbit * this.dpr;
          vy += hit.tx * hit.score * side * this.options.pathOrbit * this.dpr;
          vx += hit.nx * hit.score * (hit.head ? this.options.headPush : this.options.sidePush) * this.dpr;
          vy += hit.ny * hit.score * (hit.head ? this.options.headPush : this.options.sidePush) * this.dpr;
        }
      }

      vx += Math.sin(now * 0.0011 + this.seeds[seedIndex] * 78) * this.options.noise * this.dpr;
      vy += Math.cos(now * 0.001 + this.seeds[seedIndex] * 43) * this.options.noise * this.dpr;
      vx *= this.options.friction;
      vy *= this.options.friction;

      const speed = Math.hypot(vx, vy);
      const maxSpeed = this.options.maxSpeed * this.dpr;
      if (speed > maxSpeed) {
        vx *= maxSpeed / speed;
        vy *= maxSpeed / speed;
      }

      this.velocities[index] = vx;
      this.velocities[index + 1] = vy;
      this.positions[index] = x + vx;
      this.positions[index + 1] = y + vy;
    }

    this.render();
    this.animation = requestAnimationFrame(this.tick);
  }

  burst(power = 1.6) {
    if (!this.positions.length) {
      return;
    }

    const cx = this.canvas.width / 2;
    const cy = this.canvas.height / 2;
    for (let index = 0; index < this.positions.length; index += 2) {
      const dx = this.positions[index] - cx;
      const dy = this.positions[index + 1] - cy;
      const distance = Math.hypot(dx, dy) || 1;
      const force = (10 + Math.random() * 18) * this.dpr * power;
      this.velocities[index] += (dx / distance) * force;
      this.velocities[index + 1] += (dy / distance) * force;
    }
  }

  render() {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.useProgram(this.program);

    gl.uniform2f(this.locations.resolution, this.canvas.width, this.canvas.height);
    gl.uniform1f(
      this.locations.pointSize,
      (this.mobile ? this.options.pointMobile : this.options.pointDesktop) * this.dpr
    );
    gl.uniform1f(this.locations.time, this.time);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.position);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.positions);
    gl.enableVertexAttribArray(this.locations.position);
    gl.vertexAttribPointer(this.locations.position, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.color);
    gl.enableVertexAttribArray(this.locations.color);
    gl.vertexAttribPointer(this.locations.color, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.alpha);
    gl.enableVertexAttribArray(this.locations.alpha);
    gl.vertexAttribPointer(this.locations.alpha, 1, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.seed);
    gl.enableVertexAttribArray(this.locations.seed);
    gl.vertexAttribPointer(this.locations.seed, 1, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.POINTS, 0, this.positions.length / 2);
  }

  createProgram() {
    const gl = this.gl;
    const vertex = this.compileShader(
      gl.VERTEX_SHADER,
      `
        attribute vec2 a_position;
        attribute vec3 a_color;
        attribute float a_alpha;
        attribute float a_seed;
        uniform vec2 u_resolution;
        uniform float u_pointSize;
        varying vec3 v_color;
        varying float v_alpha;
        varying float v_seed;

        void main() {
          vec2 zeroToOne = a_position / u_resolution;
          vec2 clip = zeroToOne * 2.0 - 1.0;
          gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
          gl_PointSize = u_pointSize * (1.0 + a_seed * 0.22);
          v_color = a_color;
          v_alpha = a_alpha;
          v_seed = a_seed;
        }
      `
    );
    const fragment = this.compileShader(
      gl.FRAGMENT_SHADER,
      `
        precision highp float;
        varying vec3 v_color;
        varying float v_alpha;
        varying float v_seed;
        uniform float u_time;

        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          float dotMask = smoothstep(0.5, 0.08, d);
          float core = smoothstep(0.19, 0.0, d) * 0.32;
          float rim = smoothstep(0.48, 0.26, d) * 0.18;
          float shimmer = 0.9 + sin(u_time * 2.4 + v_seed * 48.0) * 0.22;
          gl_FragColor = vec4(v_color, (dotMask + core + rim) * v_alpha * shimmer);
        }
      `
    );
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    return program;
  }

  compileShader(type, source) {
    const shader = this.gl.createShader(type);
    this.gl.shaderSource(shader, source);
    this.gl.compileShader(shader);
    return shader;
  }
}

function drawGatePhraseMask(context, width, height) {
  const cx = width / 2;
  const safeWidth = width * 0.92;
  const baseSize = Math.min(width * 0.088, height * 0.34);
  let size = Math.max(24, baseSize);

  context.save();
  context.fillStyle = "#fff";
  context.strokeStyle = "#fff";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.lineJoin = "round";

  do {
    context.font = `900 ${size}px Arial Black, Impact, sans-serif`;
    const widest = Math.max(
      context.measureText("FALE EU TE AMO").width,
      context.measureText("E ENTRE").width
    );
    if (widest <= safeWidth && size * 1.72 <= height * 0.88) {
      break;
    }
    size -= 2;
  } while (size > 20);

  context.lineWidth = Math.max(1.5, size * 0.035);
  const lineGap = size * 0.88;
  const firstY = height * 0.5 - lineGap * 0.46;
  const secondY = height * 0.5 + lineGap * 0.48;

  context.globalAlpha = 0.55;
  context.strokeText("FALE EU TE AMO", cx, firstY);
  context.strokeText("E ENTRE", cx, secondY);
  context.globalAlpha = 1;
  context.fillText("FALE EU TE AMO", cx, firstY);
  context.fillText("E ENTRE", cx, secondY);

  context.globalAlpha = 0.5;
  context.lineWidth = Math.max(1, size * 0.018);
  context.beginPath();
  context.moveTo(cx - safeWidth * 0.34, secondY + size * 0.52);
  context.bezierCurveTo(
    cx - safeWidth * 0.12,
    secondY + size * 0.72,
    cx + safeWidth * 0.12,
    secondY + size * 0.72,
    cx + safeWidth * 0.34,
    secondY + size * 0.52
  );
  context.stroke();
  context.restore();
}

function drawMoriaDoorMask(context, width, height, mobile = false, ink = "#fff") {
  const cx = width / 2;
  const top = height * 0.085;
  const bottom = height * 0.94;
  const radius = Math.min(width * 0.33, height * 0.32);
  const archCenterY = top + radius;
  const left = cx - radius;
  const right = cx + radius;
  const columnGap = width * 0.035;
  const columnWidth = width * 0.052;
  const columnTop = archCenterY - radius * 0.02;
  const columnBottom = height * 0.82;
  const leftColumnX = left - columnGap - columnWidth;
  const rightColumnX = right + columnGap;

  context.save();
  context.strokeStyle = ink;
  context.fillStyle = ink;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.textAlign = "center";
  context.textBaseline = "middle";

  context.lineWidth = Math.max(2, width * 0.005);
  context.strokeRect(width * 0.075, height * 0.026, width * 0.85, height * 0.934);
  context.strokeRect(width * 0.098, height * 0.046, width * 0.804, height * 0.893);
  context.strokeRect(width * 0.123, height * 0.068, width * 0.754, height * 0.852);

  context.lineWidth = Math.max(3, width * 0.008);
  context.beginPath();
  context.arc(cx, archCenterY, radius, Math.PI, 0);
  context.stroke();
  context.beginPath();
  context.arc(cx, archCenterY, radius * 0.9, Math.PI, 0);
  context.stroke();
  context.beginPath();
  context.arc(cx, archCenterY, radius * 1.075, Math.PI, 0);
  context.stroke();

  drawColumn(context, leftColumnX, columnTop, columnWidth, columnBottom - columnTop);
  drawColumn(context, rightColumnX, columnTop, columnWidth, columnBottom - columnTop);

  context.lineWidth = Math.max(2, width * 0.004);
  for (let offset = 0; offset < 4; offset += 1) {
    const y = height * (0.842 + offset * 0.018);
    context.beginPath();
    context.moveTo(leftColumnX - columnWidth * 0.36, y);
    context.lineTo(leftColumnX + columnWidth * 1.36, y);
    context.moveTo(rightColumnX - columnWidth * 0.36, y);
    context.lineTo(rightColumnX + columnWidth * 1.36, y);
    context.stroke();
  }

  context.lineWidth = Math.max(2, width * 0.0046);
  context.beginPath();
  context.moveTo(left + width * 0.035, columnBottom);
  context.bezierCurveTo(left + width * 0.018, height * 0.68, cx - width * 0.2, height * 0.6, cx - width * 0.09, height * 0.45);
  context.bezierCurveTo(cx - width * 0.24, height * 0.49, cx - width * 0.25, height * 0.72, cx - width * 0.055, height * 0.62);
  context.bezierCurveTo(cx - width * 0.21, height * 0.63, cx - width * 0.17, height * 0.51, cx - width * 0.055, height * 0.54);
  context.stroke();

  context.beginPath();
  context.moveTo(right - width * 0.035, columnBottom);
  context.bezierCurveTo(right - width * 0.018, height * 0.68, cx + width * 0.2, height * 0.6, cx + width * 0.09, height * 0.45);
  context.bezierCurveTo(cx + width * 0.24, height * 0.49, cx + width * 0.25, height * 0.72, cx + width * 0.055, height * 0.62);
  context.bezierCurveTo(cx + width * 0.21, height * 0.63, cx + width * 0.17, height * 0.51, cx + width * 0.055, height * 0.54);
  context.stroke();

  drawMoriaScroll(context, cx - width * 0.18, height * 0.5, width * 0.062, -1);
  drawMoriaScroll(context, cx + width * 0.18, height * 0.5, width * 0.062, 1);
  drawMoriaScroll(context, cx - width * 0.24, height * 0.63, width * 0.048, -1);
  drawMoriaScroll(context, cx + width * 0.24, height * 0.63, width * 0.048, 1);

  context.beginPath();
  context.moveTo(cx - width * 0.18, columnBottom);
  context.bezierCurveTo(cx - width * 0.16, height * 0.77, cx - width * 0.13, height * 0.7, cx - width * 0.09, height * 0.62);
  context.bezierCurveTo(cx - width * 0.08, height * 0.55, cx - width * 0.12, height * 0.48, cx - width * 0.06, height * 0.4);
  context.stroke();
  context.beginPath();
  context.moveTo(cx + width * 0.18, columnBottom);
  context.bezierCurveTo(cx + width * 0.16, height * 0.77, cx + width * 0.13, height * 0.7, cx + width * 0.09, height * 0.62);
  context.bezierCurveTo(cx + width * 0.08, height * 0.55, cx + width * 0.12, height * 0.48, cx + width * 0.06, height * 0.4);
  context.stroke();

  for (let index = 0; index < 42; index += 1) {
    const angle = Math.PI + (index / 41) * Math.PI;
    const x = cx + Math.cos(angle) * radius * 1.005;
    const y = archCenterY + Math.sin(angle) * radius * 1.005;
    context.save();
    context.translate(x, y);
    context.rotate(angle + Math.PI / 2);
    drawRune(context, 0, 0, width * 0.011, index);
    context.restore();
  }

  for (let index = 0; index < 34; index += 1) {
    const angle = Math.PI + (index / 33) * Math.PI;
    const x = cx + Math.cos(angle) * radius * 0.815;
    const y = archCenterY + Math.sin(angle) * radius * 0.815;
    context.save();
    context.translate(x, y);
    context.rotate(angle + Math.PI / 2);
    drawRune(context, 0, 0, width * 0.008, index + 2);
    context.restore();
  }

  drawMoriaCrown(context, cx, height * 0.24, width * 0.055);
  drawStarGlyph(context, cx, height * 0.64, width * 0.043);
  drawStarGlyph(context, cx - width * 0.12, height * 0.3, width * 0.018);
  drawStarGlyph(context, cx - width * 0.06, height * 0.27, width * 0.018);
  drawStarGlyph(context, cx + width * 0.06, height * 0.27, width * 0.018);
  drawStarGlyph(context, cx + width * 0.12, height * 0.3, width * 0.018);

  for (let index = 0; index < 7; index += 1) {
    const x = cx + (index - 3) * width * 0.032;
    drawStarGlyph(context, x, height * (0.215 + Math.abs(index - 3) * 0.012), width * 0.012);
  }

  context.lineWidth = Math.max(2, width * 0.005);
  context.beginPath();
  context.moveTo(cx - width * 0.083, height * 0.395);
  context.lineTo(cx + width * 0.083, height * 0.395);
  context.lineTo(cx + width * 0.044, height * 0.43);
  context.lineTo(cx - width * 0.048, height * 0.43);
  context.closePath();
  context.stroke();
  context.beginPath();
  context.moveTo(cx - width * 0.035, height * 0.36);
  context.bezierCurveTo(cx - width * 0.02, height * 0.345, cx + width * 0.02, height * 0.345, cx + width * 0.035, height * 0.36);
  context.stroke();

  context.globalAlpha = 0.82;
  context.font = `900 ${Math.max(12, width * 0.023)}px Georgia, serif`;
  context.fillText("eu te amo", cx, height * 0.78);
  context.globalAlpha = 0.6;
  context.font = `700 ${Math.max(8, width * 0.016)}px Georgia, serif`;
  context.fillText("porta abre para quem ama com a voz certa", cx, height * 0.888);
  context.fillText("luz, promessa, memoria e amor escrito no ceu", cx, height * 0.918);

  context.globalAlpha = 0.78;
  ["amor", "luz"].forEach((word, index) => {
    const y = height * (0.105 + index * 0.06);
    context.save();
    context.translate(width * 0.185, y);
    context.rotate(-0.12);
    context.font = `900 ${Math.max(8, width * 0.016)}px Georgia, serif`;
    context.fillText(word, 0, 0);
    context.restore();
    context.save();
    context.translate(width * 0.815, y);
    context.rotate(0.12);
    context.font = `900 ${Math.max(8, width * 0.016)}px Georgia, serif`;
    context.fillText(word, 0, 0);
    context.restore();
  });

  context.globalAlpha = 1;
  context.restore();
}

function drawHeartMask(context, width, height) {
  const pixelHeart = [
    "..XXXX....XXXX..",
    ".XXXXXX..XXXXXX.",
    "XXXXXXXXXXXXXXXX",
    "XXXXXXXXXXXXXXXX",
    "XXXXXXXXXXXXXXXX",
    ".XXXXXXXXXXXXXX.",
    "..XXXXXXXXXXXX..",
    "...XXXXXXXXXX...",
    "....XXXXXXXX....",
    ".....XXXXXX.....",
    "......XXXX......",
    ".......XX......."
  ];
  const rows = pixelHeart.length;
  const cols = pixelHeart[0].length;
  const cell = Math.floor(Math.min(width * 0.72 / cols, height * 0.68 / rows));
  const startX = Math.round((width - cols * cell) / 2);
  const startY = Math.round(height * 0.46 - (rows * cell) / 2);

  context.save();
  context.fillStyle = "#fff";
  context.shadowColor = "#fff";
  context.shadowBlur = Math.max(4, cell * 0.18);

  pixelHeart.forEach((row, rowIndex) => {
    [...row].forEach((char, colIndex) => {
      if (char !== "X") {
        return;
      }
      const x = startX + colIndex * cell;
      const y = startY + rowIndex * cell;
      context.fillRect(x, y, cell * 0.92, cell * 0.92);
    });
  });

  context.globalCompositeOperation = "destination-out";
  const cut = Math.max(2, cell * 0.16);
  context.fillRect(startX + 6 * cell + cut, startY + 4 * cell + cut, cell * 4 - cut * 2, cell * 2 - cut * 2);
  context.globalCompositeOperation = "source-over";
  context.restore();
}

function drawColumn(context, x, y, width, height) {
  context.save();
  context.lineWidth = Math.max(2, width * 0.12);
  context.strokeRect(x, y, width, height);
  context.beginPath();
  context.moveTo(x - width * 0.22, y);
  context.lineTo(x + width * 1.22, y);
  context.moveTo(x - width * 0.28, y + height);
  context.lineTo(x + width * 1.28, y + height);
  context.stroke();
  context.beginPath();
  context.moveTo(x + width * 0.5, y + height * 0.06);
  context.bezierCurveTo(x + width * 0.2, y + height * 0.24, x + width * 0.78, y + height * 0.48, x + width * 0.48, y + height * 0.68);
  context.stroke();
  context.restore();
}

function drawRune(context, x, y, size, index) {
  context.lineWidth = Math.max(1, size * 0.18);
  context.beginPath();
  if (index % 3 === 0) {
    context.moveTo(x - size, y + size * 0.5);
    context.quadraticCurveTo(x, y - size, x + size, y + size * 0.5);
  } else if (index % 3 === 1) {
    context.moveTo(x, y - size);
    context.lineTo(x, y + size);
    context.moveTo(x - size * 0.7, y);
    context.lineTo(x + size * 0.7, y);
  } else {
    context.arc(x, y, size * 0.65, 0, Math.PI * 1.45);
  }
  context.stroke();
}

function drawStarGlyph(context, x, y, radius) {
  context.save();
  context.lineWidth = Math.max(1, radius * 0.16);
  for (let index = 0; index < 8; index += 1) {
    const angle = (Math.PI * 2 * index) / 8;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    context.stroke();
  }
  context.restore();
}

function drawMoriaScroll(context, x, y, radius, direction = 1) {
  context.save();
  context.translate(x, y);
  context.scale(direction, 1);
  context.lineWidth = Math.max(1, radius * 0.08);

  context.beginPath();
  context.moveTo(0, radius * 1.6);
  context.bezierCurveTo(radius * 0.3, radius * 0.55, radius * 1.45, radius * 0.15, radius * 1.1, -radius * 0.75);
  context.bezierCurveTo(radius * 0.78, -radius * 1.55, -radius * 0.1, -radius * 1.35, radius * 0.08, -radius * 0.62);
  context.bezierCurveTo(radius * 0.27, radius * 0.08, radius * 0.96, radius * 0.04, radius * 0.78, -radius * 0.42);
  context.stroke();

  context.beginPath();
  context.moveTo(-radius * 0.05, radius * 1.05);
  context.bezierCurveTo(-radius * 0.62, radius * 0.52, -radius * 1.06, radius * 0.15, -radius * 1.24, -radius * 0.42);
  context.bezierCurveTo(-radius * 1.47, -radius * 1.14, -radius * 0.64, -radius * 1.36, -radius * 0.48, -radius * 0.74);
  context.stroke();

  context.beginPath();
  context.moveTo(radius * 0.03, radius * 0.42);
  context.bezierCurveTo(radius * 0.52, radius * 0.24, radius * 0.9, radius * 0.48, radius * 1.18, radius * 0.92);
  context.stroke();

  context.restore();
}

function drawMoriaCrown(context, x, y, size) {
  context.save();
  context.translate(x, y);
  context.lineWidth = Math.max(1, size * 0.08);
  context.beginPath();
  context.moveTo(-size * 0.78, size * 0.22);
  context.lineTo(-size * 0.48, -size * 0.44);
  context.lineTo(-size * 0.18, size * 0.04);
  context.lineTo(0, -size * 0.88);
  context.lineTo(size * 0.18, size * 0.04);
  context.lineTo(size * 0.48, -size * 0.44);
  context.lineTo(size * 0.78, size * 0.22);
  context.stroke();
  context.beginPath();
  context.ellipse(0, size * 0.22, size * 0.78, size * 0.22, 0, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.moveTo(0, -size * 0.9);
  context.lineTo(0, -size * 1.34);
  context.moveTo(-size * 0.14, -size * 1.15);
  context.lineTo(size * 0.14, -size * 1.15);
  context.stroke();
  context.restore();
}

function createMoriaDoorGuide(canvas) {
  if (!canvas) {
    return null;
  }

  const context = canvas.getContext("2d");
  const render = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(320, rect.width);
    const height = Math.max(320, rect.height);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = "source-over";
    drawMoriaDoorMask(context, width, height, false, "#67f8ff");
  };

  let timer = 0;
  const handleResize = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(render, 90);
  };

  window.addEventListener("resize", handleResize);
  render();

  return {
    render,
    stop() {
      window.clearTimeout(timer);
      window.removeEventListener("resize", handleResize);
    }
  };
}

class Soundscape {
  constructor() {
    this.context = null;
    this.master = null;
    this.enabled = true;
    this.oscillators = [];
  }

  unlock() {
    if (!this.context) {
      this.context = new AudioContext();
    }
    if (this.context.state === "suspended") {
      this.context.resume();
    }
  }

  start() {
    this.unlock();
    if (this.master) {
      return;
    }

    this.master = this.context.createGain();
    this.master.gain.value = 0.0001;
    this.master.connect(this.context.destination);

    const filter = this.context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;
    filter.connect(this.master);

    [196, 246.94, 329.63].forEach((frequency, index) => {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = index === 1 ? "triangle" : "sine";
      oscillator.frequency.value = frequency;
      gain.gain.value = 0.025;
      oscillator.connect(gain);
      gain.connect(filter);
      oscillator.start();
      this.oscillators.push(oscillator);
    });

    this.master.gain.exponentialRampToValueAtTime(
      this.enabled ? 0.55 : 0.0001,
      this.context.currentTime + 1.2
    );
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.master || !this.context) {
      return;
    }
    this.master.gain.cancelScheduledValues(this.context.currentTime);
    this.master.gain.linearRampToValueAtTime(
      this.enabled ? 0.55 : 0.0001,
      this.context.currentTime + 0.25
    );
  }

  playMotif(seed = 0) {
    this.start();
    if (!this.enabled) {
      return;
    }

    const notes = [
      [392, 493.88, 587.33],
      [329.63, 392, 523.25],
      [246.94, 329.63, 440]
    ][seed % 3];
    const now = this.context.currentTime;

    notes.forEach((frequency, index) => {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, now + index * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.12, now + index * 0.12 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.12 + 0.5);
      oscillator.connect(gain);
      gain.connect(this.master);
      oscillator.start(now + index * 0.12);
      oscillator.stop(now + index * 0.12 + 0.55);
    });
  }
}

class PixelWorld {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera.position.z = 2;
    this.phase = "gate";
    this.loadingProgress = 0;
    this.storyIndex = 0;
    this.storyProgress = 0;
    this.clock = new THREE.Clock();
    this.pixelCanvas = this.createLayer();
    this.pixelContext = this.pixelCanvas.getContext("2d");
    this.layers = [this.createLayer(), this.createLayer()];
    this.texture = new THREE.CanvasTexture(this.pixelCanvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.magFilter = THREE.NearestFilter;
    this.texture.minFilter = THREE.NearestFilter;
    this.texture.generateMipmaps = false;
    this.bursts = [];
    this.resize = this.resize.bind(this);
    this.animate = this.animate.bind(this);
    this.setup();
  }

  createLayer() {
    const layer = document.createElement("canvas");
    layer.width = 320;
    layer.height = 180;
    layer.getContext("2d").imageSmoothingEnabled = false;
    return layer;
  }

  setup() {
    this.scene.add(
      new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.MeshBasicMaterial({ map: this.texture })
      )
    );
    window.addEventListener("resize", this.resize);
    this.resize();
  }

  start() {
    this.animate();
  }

  setPhase(phase) {
    this.phase = phase;
  }

  setLoadingProgress(progress) {
    this.loadingProgress = clamp(progress, 0, 1);
  }

  setStoryIndex(index) {
    this.storyIndex = clamp(index, 0, STORY_LAST_INDEX);
  }

  setStoryProgress(progress) {
    this.storyProgress = clamp(progress, 0, STORY_LAST_INDEX);
  }

  snapToPhase() {
    this.drawScene(this.clock.elapsedTime);
  }

  celebrate(seed = 1) {
    const scene = Math.round(this.storyProgress);
    const origin =
      this.phase === "story" && scene === 3
        ? { x: 114 + seed * 42, y: 52 + (seed % 2) * 10 }
        : { x: 248, y: 116 };

    for (let index = 0; index < 36; index += 1) {
      const angle = (Math.PI * 2 * index) / 36;
      const speed = 0.6 + Math.random() * 1.5;
      this.bursts.push({
        x: origin.x + Math.random() * 10 - 5,
        y: origin.y + Math.random() * 8 - 4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        gravity: scene === 3 ? 0.015 : 0.045,
        color: ["#ffd166", "#ff6b8a", "#74fff1", "#fff2c7", "#a1ff70"][
          (index + seed) % 5
        ]
      });
    }
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / height;
    this.renderer.setSize(width, height, false);
    this.camera.left = -aspect;
    this.camera.right = aspect;
    this.camera.top = 1;
    this.camera.bottom = -1;
    this.camera.updateProjectionMatrix();
    this.scene.children[0].scale.set(aspect, 1, 1);
  }

  animate() {
    const elapsed = this.clock.getElapsedTime();
    this.drawScene(elapsed);
    this.texture.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(this.animate);
  }

  drawScene(elapsed) {
    const ctx = this.pixelContext;
    ctx.imageSmoothingEnabled = false;

    if (this.phase === "story") {
      this.drawStoryScene(ctx, elapsed);
    } else if (this.phase === "loading") {
      this.drawLoadingBlend(ctx, elapsed);
    } else {
      this.drawGateScene(ctx, elapsed);
    }

    this.drawBursts(ctx);
    this.drawVignette(ctx);
  }

  drawLoadingBlend(ctx, elapsed) {
    const gate = this.layers[0].getContext("2d");
    const mall = this.layers[1].getContext("2d");
    this.drawGateScene(gate, elapsed);
    this.drawMallScene(mall, elapsed);

    ctx.clearRect(0, 0, 320, 180);
    ctx.globalAlpha = 1;
    ctx.drawImage(this.layers[0], 0, 0);
    ctx.globalAlpha = easeInOutCubic(this.loadingProgress);
    ctx.drawImage(this.layers[1], 0, 0);
    ctx.globalAlpha = 1;
  }

  drawStoryScene(ctx, elapsed) {
    const progress = clamp(this.storyProgress, 0, STORY_LAST_INDEX);
    const current = Math.floor(progress);
    const next = Math.min(STORY_LAST_INDEX, current + 1);
    const mix = easeInOutCubic(progress - current);

    if (mix <= 0.01 || current === next) {
      this.drawStorySceneByIndex(ctx, current, elapsed);
      return;
    }

    const from = this.layers[0].getContext("2d");
    const to = this.layers[1].getContext("2d");
    this.drawStorySceneByIndex(from, current, elapsed);
    this.drawStorySceneByIndex(to, next, elapsed);

    ctx.clearRect(0, 0, 320, 180);
    ctx.drawImage(this.layers[0], 0, 0);
    ctx.globalAlpha = mix;
    ctx.drawImage(this.layers[1], 0, 0);
    ctx.globalAlpha = 1;
    this.drawPixelWipe(ctx, mix, elapsed);
  }

  drawStorySceneByIndex(ctx, index, elapsed) {
    const scenes = [
      this.drawMallScene,
      this.drawCinemaScene,
      this.drawAtelierScene,
      this.drawBeachScene,
      this.drawBalconyScene,
      this.drawShowScene,
      this.drawEpicScene,
      this.drawBookScene
    ];
    const scene = scenes[index] ?? scenes[scenes.length - 1];
    scene.call(this, ctx, elapsed);
  }

  drawGateScene(ctx, elapsed) {
    this.clear(ctx, "#030711");
    ["#030711", "#071225", "#0b1830", "#10213f"].forEach((color, index) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, index * 45, 320, 46);
    });

    this.drawStars(ctx, elapsed, 132, 122);
    ctx.fillStyle = "#f7d889";
    pixelCircle(ctx, 250 + Math.sin(elapsed * 0.08) * 2, 32, 14);
    ctx.fillStyle = "#071225";
    pixelCircle(ctx, 244 + Math.sin(elapsed * 0.08) * 2, 28, 13);
    ctx.fillStyle = "rgba(112, 255, 241, 0.14)";
    pixelCircle(ctx, 250, 32, 28);

    this.drawCloudBand(ctx, elapsed);

    ctx.fillStyle = "rgba(112, 255, 241, 0.08)";
    for (let y = 82; y < 176; y += 13) {
      const drift = Math.round(Math.sin(elapsed * 0.55 + y) * 5);
      for (let x = -20; x < 340; x += 34) {
        ctx.fillRect(x + drift, y, 18, 1);
      }
    }

    ctx.fillStyle = "#060911";
    ctx.fillRect(0, 140, 320, 40);
    ctx.fillStyle = "#111625";
    for (let x = -10; x < 330; x += 22) {
      ctx.fillRect(x, 144 + ((x * 3) % 11), 16, 4);
    }
    ctx.fillStyle = "rgba(112, 255, 241, 0.026)";
    ctx.fillRect(0, 0, 320, 180);
    this.drawFireflies(ctx, elapsed);
  }

  drawMallScene(ctx, elapsed) {
    this.clear(ctx, "#f2eee7");
    ctx.fillStyle = "#e7f5fb";
    ctx.fillRect(0, 0, 320, 46);
    ctx.fillStyle = "#c6e1ec";
    pixelPoly(ctx, [[54, 0], [169, 0], [128, 65], [34, 65]]);
    ctx.fillStyle = "#eef8fb";
    pixelPoly(ctx, [[68, 2], [157, 2], [123, 54], [46, 54]]);

    for (let x = 68; x < 160; x += 14) {
      pixelLine(ctx, x, 2, x - 28, 55, "#8fb6c8");
    }
    for (let y = 9; y < 54; y += 10) {
      pixelLine(ctx, 62, y, 146, y - 5, "#9fc4d1");
    }

    ctx.fillStyle = "#f3e7db";
    pixelPoly(ctx, [[0, 0], [52, 0], [30, 105], [0, 115]]);
    ctx.fillStyle = "#eee3d7";
    pixelPoly(ctx, [[168, 0], [320, 0], [320, 72], [150, 72]]);
    ctx.fillStyle = "#fff6ed";
    pixelPoly(ctx, [[0, 68], [166, 65], [320, 78], [320, 92], [0, 93]]);
    ctx.fillStyle = "#cdbda9";
    ctx.fillRect(0, 88, 320, 3);

    ctx.fillStyle = "#d2d8da";
    pixelLine(ctx, 106, 54, 271, 68, "#9ba9af");
    for (let x = 112; x < 276; x += 16) {
      pixelLine(ctx, x, 55, x + 8, 69, "#8c9ba2");
    }

    this.drawMallStorefront(ctx, elapsed);
    this.drawMallFloor(ctx, elapsed);
    this.drawMallFurniture(ctx, elapsed);
    this.drawMallPeople(ctx, elapsed);

    ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
    for (let x = 56; x < 300; x += 34) {
      ctx.fillRect(x, 31 + ((x / 4) % 9), 16, 2);
    }
  }

  drawMallStorefront(ctx, elapsed) {
    ctx.fillStyle = "#f8ddc0";
    ctx.fillRect(181, 65, 133, 47);
    ctx.fillStyle = "#ffead2";
    ctx.fillRect(186, 69, 122, 39);
    ctx.fillStyle = "rgba(140, 180, 190, 0.32)";
    for (let x = 190; x < 304; x += 18) {
      ctx.fillRect(x, 68, 2, 42);
    }
    ctx.fillStyle = "#f8f0e8";
    ctx.fillRect(194, 70, 43, 9);
    this.drawTinyText(ctx, "ZARA", 215, 75, 10, "#6f5746", "center");
    ctx.fillStyle = "#fff7eb";
    ctx.fillRect(196, 77, 39, 2);
    ctx.fillStyle = "#a87948";
    ctx.fillRect(265, 82, 14, 24);
    this.drawTinyText(ctx, "S", 272, 88, 7, "#5b342a", "center");
    this.drawTinyText(ctx, "A", 272, 96, 7, "#5b342a", "center");
    this.drawTinyText(ctx, "L", 272, 104, 7, "#5b342a", "center");

    for (let x = 204; x < 260; x += 13) {
      ctx.fillStyle = "#2c1b25";
      ctx.fillRect(x, 90, 3, 14);
      ctx.fillStyle = ["#ffffff", "#ffb38a", "#1f344d"][(x / 13) % 3];
      ctx.fillRect(x - 2, 84, 7, 9);
    }

    ctx.fillStyle = "#f5d1aa";
    ctx.fillRect(181, 61, 133, 5);
    ctx.fillStyle = "#fff6e9";
    ctx.fillRect(183, 63, 129, 2);
    ctx.fillStyle = "#fff2df";
    ctx.fillRect(292, 64, 22, 48);
    ctx.fillStyle = "#d9c9b9";
    ctx.fillRect(309, 67, 2, 42);
    ctx.fillStyle = elapsed % 1 > 0.5 ? "#fff7bd" : "#ffe19a";
    for (let x = 191; x < 304; x += 15) {
      ctx.fillRect(x, 65, 3, 2);
    }
  }

  drawMallFloor(ctx, elapsed) {
    ctx.fillStyle = "#eee9e1";
    pixelPoly(ctx, [[0, 104], [320, 105], [320, 180], [0, 180]]);
    ctx.fillStyle = "#2b3338";
    pixelPoly(ctx, [[88, 108], [196, 108], [258, 180], [30, 180]]);
    ctx.fillStyle = "#f6f1e9";
    pixelPoly(ctx, [[0, 108], [86, 108], [30, 180], [0, 180]]);
    pixelPoly(ctx, [[198, 108], [320, 109], [320, 180], [258, 180]]);
    ctx.fillStyle = "#d3d5d0";
    for (let y = 113; y < 180; y += 16) {
      pixelLine(ctx, 0, y, 320, y + 4, "#c7cbc8");
    }
    for (let x = 22; x < 320; x += 34) {
      pixelLine(ctx, x, 108, x - 26, 180, "#c2c5c2");
    }

    ctx.fillStyle = "rgba(255, 225, 154, 0.22)";
    for (let x = 188; x < 306; x += 22) {
      ctx.fillRect(x + Math.round(Math.sin(elapsed + x) * 2), 119, 15, 1);
      ctx.fillRect(x - 8, 145, 26, 1);
    }
    ctx.fillStyle = "rgba(132, 166, 184, 0.34)";
    for (let y = 122; y < 176; y += 12) {
      ctx.fillRect(66 + Math.round(Math.sin(elapsed + y) * 4), y, 38, 1);
    }
  }

  drawMallFurniture(ctx, elapsed) {
    ctx.fillStyle = "#6f7886";
    ctx.fillRect(114, 118, 48, 12);
    ctx.fillStyle = "#8d98aa";
    ctx.fillRect(118, 112, 38, 9);
    ctx.fillStyle = "#323744";
    ctx.fillRect(112, 129, 52, 4);
    ctx.fillStyle = "#7192b3";
    pixelPoly(ctx, [[91, 118], [108, 114], [113, 131], [96, 133]]);
    pixelPoly(ctx, [[176, 116], [194, 118], [190, 134], [173, 130]]);
    ctx.fillStyle = "#ad8050";
    pixelEllipse(ctx, 168, 125, 13, 5);
    ctx.fillRect(166, 126, 4, 16);
    ctx.fillStyle = "#8e643e";
    pixelEllipse(ctx, 168, 142, 16, 4);

    ctx.fillStyle = "#254b3a";
    ctx.fillRect(213, 113, 5, 29);
    ctx.fillStyle = "#507d4d";
    for (let index = 0; index < 10; index += 1) {
      const angle = index * 0.7 + elapsed * 0.3;
      pixelLine(
        ctx,
        216,
        116,
        216 + Math.cos(angle) * 15,
        116 + Math.sin(angle) * 9,
        "#4f8b55"
      );
    }
    ctx.fillStyle = "#6b4a35";
    ctx.fillRect(206, 137, 20, 7);
    ctx.fillStyle = "#ff4f68";
    ctx.fillRect(132, 112, 6, 9);
    ctx.fillStyle = "#191b28";
    ctx.fillRect(130, 120, 10, 8);
  }

  drawMallPeople(ctx, elapsed) {
    for (let index = 0; index < 13; index += 1) {
      const x = 10 + index * 12 + Math.sin(elapsed * 0.5 + index) * 2;
      const y = 95 + (index % 4) * 4;
      ctx.fillStyle = "#2b2530";
      ctx.fillRect(Math.round(x), y, 3, 10);
      ctx.fillStyle = ["#f45d6b", "#2e70a8", "#2d3340", "#f2b96d"][index % 4];
      ctx.fillRect(Math.round(x - 1), y + 3, 5, 7);
      ctx.fillStyle = "#d8a88c";
      ctx.fillRect(Math.round(x), y - 2, 3, 3);
    }

    ctx.fillStyle = "#2e70a8";
    ctx.fillRect(237 + Math.round(Math.sin(elapsed * 3)), 90, 5, 18);
    ctx.fillStyle = "#1d2740";
    ctx.fillRect(236 + Math.round(Math.sin(elapsed * 3)), 106, 7, 5);
  }

  drawCinemaScene(ctx, elapsed) {
    this.clear(ctx, "#090713");
    ctx.fillStyle = "#141025";
    ctx.fillRect(0, 0, 320, 180);
    ctx.fillStyle = "#28102b";
    pixelPoly(ctx, [[0, 0], [90, 0], [118, 180], [0, 180]]);
    ctx.fillStyle = "#1c1230";
    pixelPoly(ctx, [[230, 0], [320, 0], [320, 180], [206, 180]]);
    ctx.fillStyle = "#e9bd62";
    ctx.fillRect(78, 18, 164, 18);
    ctx.fillStyle = "#5a2449";
    ctx.fillRect(84, 23, 152, 8);
    this.drawTinyText(ctx, "NOSSO CINEMA", 160, 30, 8, "#fff3cf", "center");

    for (let index = 0; index < 5; index += 1) {
      const x = 20 + index * 57;
      ctx.fillStyle = "#fff3cf";
      ctx.fillRect(x, 53, 34, 48);
      ctx.fillStyle = ["#ff5f8f", "#70fff1", "#ffd166", "#7c6bff", "#ff9f5f"][index];
      ctx.fillRect(x + 4, 58, 26, 35);
      ctx.fillStyle = "#100b1a";
      ctx.fillRect(x + 8, 65 + (index % 3) * 4, 18, 4);
      ctx.fillStyle = "#fff3cf";
      ctx.fillRect(x + 7, 94, 20, 2);
    }

    ctx.fillStyle = "#0c0917";
    pixelPoly(ctx, [[94, 112], [226, 112], [288, 180], [32, 180]]);
    for (let y = 136; y < 180; y += 14) {
      ctx.fillStyle = y % 28 === 0 ? "#6b1e35" : "#8d2844";
      for (let x = 42; x < 278; x += 24) {
        pixelEllipse(ctx, x, y + Math.sin(elapsed + x) * 1, 10, 5);
      }
    }
    this.drawStars(ctx, elapsed, 34, 46);
  }

  drawAtelierScene(ctx, elapsed) {
    this.clear(ctx, "#21152a");
    ctx.fillStyle = "#3b2441";
    ctx.fillRect(0, 0, 320, 118);
    ctx.fillStyle = "#513153";
    ctx.fillRect(0, 118, 320, 62);
    ctx.fillStyle = "#2a192d";
    for (let y = 124; y < 180; y += 11) {
      ctx.fillRect(0, y, 320, 2);
    }

    ctx.fillStyle = "#f2c06d";
    ctx.fillRect(222, 20, 58, 54);
    ctx.fillStyle = "#101336";
    ctx.fillRect(228, 26, 46, 42);
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(230, 28, 42, 16);

    for (let index = 0; index < 12; index += 1) {
      const x = 20 + (index % 6) * 30;
      const y = 18 + Math.floor(index / 6) * 34;
      ctx.fillStyle = "#fff3cf";
      ctx.fillRect(x, y, 20, 24);
      ctx.fillStyle = ["#ff5f8f", "#70fff1", "#ffd166", "#8bc34a"][index % 4];
      ctx.fillRect(x + 3, y + 4, 14, 15);
      ctx.fillStyle = "#160c22";
      ctx.fillRect(x + 5, y + 8 + (index % 3) * 2, 10, 3);
    }

    ctx.fillStyle = "#8c5c3f";
    pixelLine(ctx, 154, 85, 125, 162, "#8c5c3f", 2);
    pixelLine(ctx, 154, 85, 184, 162, "#8c5c3f", 2);
    ctx.fillRect(133, 72, 44, 58);
    ctx.fillStyle = "#fff3cf";
    ctx.fillRect(138, 77, 34, 46);
    ctx.fillStyle = "#ff9bb5";
    pixelCircle(ctx, 152 + Math.sin(elapsed) * 2, 94, 12);
    ctx.fillStyle = "#70fff1";
    ctx.fillRect(151, 102, 16, 10);

    ctx.fillStyle = "#5b342a";
    ctx.fillRect(42, 136, 130, 16);
    ctx.fillStyle = "#3d241d";
    ctx.fillRect(49, 151, 6, 23);
    ctx.fillRect(156, 151, 6, 23);
    for (let x = 56; x < 150; x += 14) {
      ctx.fillStyle = ["#ff5f8f", "#ffd166", "#70fff1"][x % 3];
      ctx.fillRect(x, 126 + (x % 4), 8, 10);
    }

    ctx.fillStyle = "#ff5f8f";
    pixelCircle(ctx, 245, 129, 15);
    ctx.fillStyle = "#ffd166";
    pixelCircle(ctx, 267, 141, 12);
    ctx.fillStyle = "#70fff1";
    pixelCircle(ctx, 226, 148, 10);
  }

  drawBeachScene(ctx, elapsed) {
    this.clear(ctx, "#070a1c");
    ["#070a1c", "#11183a", "#26245a", "#4b2b5c"].forEach((color, index) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, index * 34, 320, 36);
    });
    this.drawStars(ctx, elapsed, 80, 78);

    ctx.fillStyle = "#102b3d";
    ctx.fillRect(0, 92, 320, 45);
    ctx.fillStyle = "#1d5b6c";
    for (let y = 100; y < 134; y += 7) {
      const drift = Math.round(Math.sin(elapsed * 1.4 + y) * 6);
      for (let x = -20; x < 330; x += 42) {
        ctx.fillRect(x + drift, y, 26, 1);
      }
    }
    ctx.fillStyle = "#d8a75d";
    pixelPoly(ctx, [[0, 134], [320, 126], [320, 180], [0, 180]]);
    ctx.fillStyle = "#b98748";
    for (let x = 0; x < 320; x += 26) {
      ctx.fillRect(x, 151 + ((x / 2) % 9), 15, 2);
    }

    for (let index = 0; index < 5; index += 1) {
      this.drawFirework(ctx, 54 + index * 52, 36 + (index % 2) * 16, elapsed, index);
    }
    ctx.fillStyle = "#28102b";
    pixelEllipse(ctx, 140, 142, 54, 9);
    ctx.fillStyle = "#fff3cf";
    ctx.fillRect(135, 128, 20, 12);
    ctx.fillStyle = "#ff5f8f";
    ctx.fillRect(139, 130, 12, 8);
  }

  drawBalconyScene(ctx, elapsed) {
    this.clear(ctx, "#bde5ff");
    ctx.fillStyle = "#9ed3f7";
    ctx.fillRect(0, 0, 320, 58);
    ctx.fillStyle = "#fff3cf";
    pixelCircle(ctx, 262, 30, 16);
    ctx.fillStyle = "#78b86f";
    pixelPoly(ctx, [[0, 98], [82, 70], [166, 96], [244, 63], [320, 91], [320, 180], [0, 180]]);
    ctx.fillStyle = "#4f9b55";
    pixelPoly(ctx, [[0, 118], [112, 92], [208, 118], [320, 87], [320, 180], [0, 180]]);
    ctx.fillStyle = "#2f7a45";
    for (let y = 116; y < 180; y += 9) {
      ctx.fillRect(0, y, 320, 2);
    }

    ctx.fillStyle = "#5a3b36";
    ctx.fillRect(0, 128, 320, 52);
    ctx.fillStyle = "#7d5a4d";
    ctx.fillRect(0, 128, 320, 7);
    for (let x = 6; x < 320; x += 24) {
      ctx.fillRect(x, 132, 5, 48);
    }
    ctx.fillStyle = "#271f24";
    ctx.fillRect(0, 155, 320, 5);

    this.drawPixelCat(ctx, 132, 132, elapsed);
    this.drawPixelWolf(ctx, 179, 131, elapsed);
    this.drawPetals(ctx, elapsed);

    ctx.fillStyle = "rgba(6, 8, 23, 0.5)";
    ctx.fillRect(48, 18, 224, 24);
    this.drawTinyText(ctx, "você é minha maior aventura", 160, 34, 9, "#fff3cf", "center");
  }

  drawShowScene(ctx, elapsed) {
    this.clear(ctx, "#05040b");
    ["#05040b", "#0b0918", "#151020", "#21121c"].forEach((color, index) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, index * 38, 320, 40);
    });

    this.drawStars(ctx, elapsed, 42, 56);

    ctx.globalAlpha = 0.38 + Math.sin(elapsed * 1.4) * 0.08;
    ctx.fillStyle = "#55d7ff";
    pixelPoly(ctx, [[64, 0], [94, 0], [170 + Math.sin(elapsed) * 16, 128], [132, 128]]);
    ctx.fillStyle = "#ff3f67";
    pixelPoly(ctx, [[224, 0], [258, 0], [164 + Math.cos(elapsed * 0.9) * 16, 132], [126, 132]]);
    ctx.fillStyle = "#f6d66d";
    pixelPoly(ctx, [[136, 0], [184, 0], [184, 132], [134, 132]]);
    ctx.globalAlpha = 1;

    ctx.fillStyle = "#0b0a12";
    ctx.fillRect(0, 92, 320, 88);
    ctx.fillStyle = "#1d1b28";
    ctx.fillRect(18, 86, 284, 12);
    ctx.fillStyle = "#322137";
    ctx.fillRect(30, 98, 260, 34);
    ctx.fillStyle = "#16131f";
    ctx.fillRect(0, 132, 320, 48);

    for (let x = 32; x < 292; x += 22) {
      const height = 8 + Math.round(Math.abs(Math.sin(elapsed * 3 + x)) * 18);
      ctx.fillStyle = x % 44 === 0 ? "#55d7ff" : "#ff3f67";
      ctx.fillRect(x, 77 - height, 9, height);
      ctx.fillStyle = "rgba(255, 243, 207, 0.45)";
      ctx.fillRect(x, 80, 9, 3);
    }

    ctx.fillStyle = "#07070d";
    ctx.fillRect(38, 106, 40, 42);
    ctx.fillRect(242, 106, 40, 42);
    ctx.fillStyle = "#10111c";
    ctx.fillRect(44, 112, 28, 30);
    ctx.fillRect(248, 112, 28, 30);
    ctx.fillStyle = "#55d7ff";
    ctx.fillRect(52, 119, 12, 3);
    ctx.fillStyle = "#ff3f67";
    ctx.fillRect(256, 119, 12, 3);

    ctx.fillStyle = "#dfe8ff";
    pixelLine(ctx, 222, 88, 222, 132, "#dfe8ff", 2);
    pixelLine(ctx, 222, 88, 236, 84, "#dfe8ff", 2);
    ctx.fillStyle = "#ff3f67";
    pixelCircle(ctx, 238, 84, 4);

    ctx.fillStyle = "#dfe8ff";
    pixelCircle(ctx, 154, 114, 13);
    pixelCircle(ctx, 180, 114, 13);
    ctx.fillStyle = "#0d0c13";
    pixelCircle(ctx, 154, 114, 8);
    pixelCircle(ctx, 180, 114, 8);
    ctx.fillStyle = "#f6d66d";
    pixelEllipse(ctx, 137, 102, 18, 4);
    pixelEllipse(ctx, 196, 102, 18, 4);
    pixelLine(ctx, 166, 92, 166, 128, "#dfe8ff", 2);

    ctx.fillStyle = "rgba(255, 243, 207, 0.14)";
    for (let y = 138; y < 180; y += 8) {
      ctx.fillRect(0, y, 320, 2);
    }

    for (let index = 0; index < 36; index += 1) {
      const x = index * 10 - 8;
      const bob = Math.round(Math.sin(elapsed * 2.2 + index) * 2);
      const hand = index % 5 === 0;
      ctx.fillStyle = index % 2 === 0 ? "#07070d" : "#11101a";
      pixelCircle(ctx, x + 5, 152 + bob, 5);
      ctx.fillRect(x, 156 + bob, 10, 24);
      if (hand) {
        pixelLine(ctx, x + 4, 156 + bob, x - 2, 138 + bob, "#07070d", 2);
        pixelLine(ctx, x + 6, 156 + bob, x + 15, 139 + bob, "#07070d", 2);
      }
    }

    ctx.fillStyle = "rgba(6, 8, 23, 0.62)";
    ctx.fillRect(74, 19, 172, 24);
    this.drawTinyText(ctx, "rock + metal", 160, 35, 11, "#fff3cf", "center");
  }

  drawEpicScene(ctx, elapsed) {
    this.clear(ctx, "#020817");
    ["#020817", "#06152d", "#092346", "#0b395c"].forEach((color, index) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, index * 45, 320, 46);
    });

    this.drawStars(ctx, elapsed, 96, 80);

    ctx.fillStyle = "#f7d889";
    pixelCircle(ctx, 258 + Math.sin(elapsed * 0.12) * 2, 32, 12);
    ctx.fillStyle = "#06152d";
    pixelCircle(ctx, 253 + Math.sin(elapsed * 0.12) * 2, 28, 11);

    ctx.fillStyle = "rgba(112, 255, 241, 0.12)";
    for (let y = 54; y < 174; y += 14) {
      const drift = Math.round(Math.sin(elapsed * 0.9 + y) * 7);
      for (let x = -18; x < 338; x += 38) {
        ctx.fillRect(x + drift, y, 24, 2);
      }
    }

    ctx.fillStyle = "rgba(255, 209, 102, 0.16)";
    pixelLine(ctx, 151, 14, 159, 34, "#ffd166", 1);
    pixelLine(ctx, 159, 34, 171, 17, "#ffd166", 1);
    pixelLine(ctx, 171, 17, 183, 37, "#ffd166", 1);
    pixelLine(ctx, 183, 37, 199, 21, "#ffd166", 1);

    ctx.fillStyle = "#203f37";
    pixelPoly(ctx, [[210, 132], [280, 120], [316, 146], [320, 180], [186, 180]]);
    ctx.fillStyle = "#d9b66a";
    pixelPoly(ctx, [[220, 136], [294, 128], [320, 150], [320, 160], [198, 160]]);
    ctx.fillStyle = "#fff3cf";
    ctx.fillRect(246, 102, 38, 22);
    ctx.fillStyle = "#bfa05d";
    for (let x = 250; x < 284; x += 8) {
      ctx.fillRect(x, 94, 4, 30);
    }
    ctx.fillRect(242, 124, 48, 4);

    const voyage = clamp(this.storyProgress - 6, 0, 1);
    const shipY = 52 + voyage * 72 + Math.sin(elapsed * 1.8) * 2;
    const shipX = 86 + Math.sin(voyage * Math.PI) * 18;
    ctx.fillStyle = "#fff3cf";
    pixelPoly(ctx, [[shipX, shipY - 24], [shipX + 34, shipY - 6], [shipX, shipY + 10]]);
    ctx.fillStyle = "#6d3d22";
    ctx.fillRect(shipX + 2, shipY + 10, 52, 8);
    ctx.fillStyle = "#b8793f";
    pixelPoly(ctx, [[shipX - 6, shipY + 10], [shipX + 58, shipY + 10], [shipX + 48, shipY + 22], [shipX + 8, shipY + 22]]);
    pixelLine(ctx, shipX + 2, shipY - 26, shipX + 2, shipY + 20, "#fff3cf", 2);
    for (let oar = 0; oar < 4; oar += 1) {
      pixelLine(ctx, shipX + 10 + oar * 10, shipY + 19, shipX + 2 + oar * 11, shipY + 29, "#d9b66a", 1);
    }

    ctx.fillStyle = "rgba(6, 8, 23, 0.56)";
    ctx.fillRect(54, 18, 212, 25);
    this.drawTinyText(ctx, "so para voltar para casa", 160, 35, 10, "#fff3cf", "center");
  }

  drawBookScene(ctx, elapsed) {
    this.clear(ctx, "#120b09");
    ctx.fillStyle = "#241512";
    ctx.fillRect(0, 0, 320, 180);
    ctx.fillStyle = "#4e1714";
    ctx.fillRect(0, 0, 66, 180);
    ctx.fillStyle = "#1c1712";
    ctx.fillRect(66, 0, 254, 180);

    for (let y = 8; y < 176; y += 14) {
      ctx.fillStyle = y % 28 === 0 ? "rgba(255, 209, 102, 0.12)" : "rgba(255, 243, 207, 0.06)";
      ctx.fillRect(10, y, 42, 2);
    }

    ctx.fillStyle = "#782018";
    ctx.fillRect(84, 22, 206, 136);
    ctx.fillStyle = "#2a211a";
    ctx.fillRect(90, 27, 194, 126);
    ctx.fillStyle = "#d8b45f";
    pixelEllipse(ctx, 187, 90, 78, 42);
    ctx.fillStyle = "#2a211a";
    pixelEllipse(ctx, 187, 90, 74, 39);

    ctx.fillStyle = "#ffd166";
    this.drawTinyText(ctx, "NOSSO", 187, 66, 12, "#ffd166", "center");
    this.drawTinyText(ctx, "LIVRO", 187, 88, 20, "#fff3cf", "center");
    this.drawTinyText(ctx, "DE AVENTURAS", 187, 111, 11, "#70fff1", "center");

    ctx.fillStyle = "#ff5f8f";
    const beat = 1 + Math.sin(elapsed * 2.2) * 0.08;
    pixelCircle(ctx, 187 - 7 * beat, 130, 8 * beat);
    pixelCircle(ctx, 187 + 7 * beat, 130, 8 * beat);
    pixelPoly(ctx, [[173, 134], [201, 134], [187, 151]]);
  }

  drawFirework(ctx, cx, cy, elapsed, seed) {
    const pulse = 0.7 + Math.sin(elapsed * 2 + seed) * 0.3;
    const colors = ["#ffd166", "#ff5f8f", "#70fff1", "#fff3cf"];
    for (let ring = 0; ring < 3; ring += 1) {
      const radius = (8 + ring * 6) * pulse;
      for (let index = 0; index < 12; index += 1) {
        const angle = (Math.PI * 2 * index) / 12 + ring * 0.18;
        ctx.fillStyle = colors[(index + seed + ring) % colors.length];
        ctx.fillRect(
          Math.round(cx + Math.cos(angle) * radius),
          Math.round(cy + Math.sin(angle) * radius),
          2,
          2
        );
      }
    }
  }

  drawPixelCat(ctx, x, y, elapsed) {
    const bob = Math.round(Math.sin(elapsed * 1.4) * 1);
    ctx.fillStyle = "#2b2025";
    pixelEllipse(ctx, x, y + bob, 17, 10);
    ctx.fillStyle = "#f0d8b0";
    pixelEllipse(ctx, x + 2, y + bob, 13, 8);
    ctx.fillStyle = "#2b2025";
    pixelCircle(ctx, x + 14, y - 6 + bob, 8);
    pixelPoly(ctx, [[x + 8, y - 11 + bob], [x + 12, y - 22 + bob], [x + 17, y - 11 + bob]]);
    pixelPoly(ctx, [[x + 18, y - 11 + bob], [x + 25, y - 21 + bob], [x + 25, y - 8 + bob]]);
    ctx.fillStyle = "#fff3cf";
    ctx.fillRect(x + 12, y - 5 + bob, 5, 3);
    ctx.fillStyle = "#201a20";
    pixelLine(ctx, x - 13, y + 1 + bob, x - 30, y - 8 + bob, "#201a20", 3);
  }

  drawPixelWolf(ctx, x, y, elapsed) {
    const bob = Math.round(Math.sin(elapsed * 1.2 + 1) * 1);
    ctx.fillStyle = "#38434b";
    pixelEllipse(ctx, x, y + bob, 19, 11);
    ctx.fillStyle = "#5e6c73";
    pixelEllipse(ctx, x - 1, y - 1 + bob, 14, 8);
    ctx.fillStyle = "#303840";
    pixelCircle(ctx, x - 17, y - 8 + bob, 9);
    pixelPoly(ctx, [[x - 24, y - 12 + bob], [x - 23, y - 25 + bob], [x - 17, y - 14 + bob]]);
    pixelPoly(ctx, [[x - 13, y - 14 + bob], [x - 8, y - 24 + bob], [x - 6, y - 11 + bob]]);
    pixelPoly(ctx, [[x - 26, y - 7 + bob], [x - 40, y - 3 + bob], [x - 25, y + 1 + bob]]);
    ctx.fillStyle = "#fff3cf";
    ctx.fillRect(x - 20, y - 6 + bob, 4, 2);
    ctx.fillStyle = "#303840";
    pixelLine(ctx, x + 16, y + bob, x + 34, y - 11 + bob, "#303840", 4);
  }

  drawPetals(ctx, elapsed) {
    const random = seededPixelRandom(902);
    for (let index = 0; index < 48; index += 1) {
      const baseX = random() * 340 - 10;
      const speed = 10 + random() * 22;
      const x = Math.round((baseX + Math.sin(elapsed + index) * 9) % 330);
      const y = Math.round((random() * 180 + elapsed * speed + index * 7) % 180);
      ctx.fillStyle = index % 2 === 0 ? "#ff9bb5" : "#ff5f8f";
      ctx.fillRect(x, y, 2, 2);
      if (index % 5 === 0) {
        ctx.fillRect(x + 2, y + 1, 1, 1);
      }
    }
  }

  drawStars(ctx, elapsed, count, maxY) {
    const random = seededPixelRandom(77 + count + maxY);
    for (let index = 0; index < count; index += 1) {
      const x = Math.floor(random() * 320);
      const y = Math.floor(random() * maxY);
      const blink = Math.sin(elapsed * (1.2 + random()) + index) > 0.15;
      ctx.fillStyle = blink ? "#fff1a8" : "#8ec7ff";
      ctx.globalAlpha = blink ? 0.82 : 0.36;
      ctx.fillRect(x, y, index % 9 === 0 ? 2 : 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  drawCloudBand(ctx, elapsed) {
    const offset = (elapsed * 5) % 360;
    [
      { x: 40 - offset * 0.24, y: 45, color: "#26365b" },
      { x: 190 - offset * 0.18, y: 58, color: "#2b4168" },
      { x: 300 - offset * 0.14, y: 38, color: "#202c4f" }
    ].forEach((cloud) => {
      let x = cloud.x;
      while (x < -58) x += 380;
      ctx.fillStyle = cloud.color;
      ctx.fillRect(Math.round(x), cloud.y, 32, 5);
      ctx.fillRect(Math.round(x + 10), cloud.y - 5, 34, 6);
      ctx.fillRect(Math.round(x + 28), cloud.y + 4, 24, 4);
    });
  }

  drawFireflies(ctx, elapsed) {
    const random = seededPixelRandom(611);
    for (let index = 0; index < 42; index += 1) {
      const baseX = random() * 320;
      const baseY = 88 + random() * 66;
      const x = Math.round(baseX + Math.sin(elapsed * 0.9 + index) * 5);
      const y = Math.round(baseY + Math.cos(elapsed * 1.2 + index) * 3);
      const glow = Math.sin(elapsed * 3 + index) > -0.2;
      ctx.fillStyle = glow ? "#ffd166" : "#70c7bd";
      ctx.globalAlpha = glow ? 0.9 : 0.4;
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  drawPixelWipe(ctx, mix, elapsed) {
    ctx.globalAlpha = 0.1 + mix * 0.14;
    ctx.fillStyle = "#fff3cf";
    for (let x = 0; x < 320; x += 16) {
      const y = Math.round((Math.sin(elapsed * 2 + x) * 8 + mix * 180) % 180);
      ctx.fillRect(x, y, 8, 2);
    }
    ctx.globalAlpha = 1;
  }

  drawBursts(ctx) {
    this.bursts = this.bursts.filter((spark) => {
      spark.x += spark.vx;
      spark.y += spark.vy;
      spark.vy += spark.gravity;
      spark.life -= 0.018;
      ctx.globalAlpha = Math.max(0, spark.life);
      ctx.fillStyle = spark.color;
      ctx.fillRect(Math.round(spark.x), Math.round(spark.y), 2, 2);
      ctx.globalAlpha = 1;
      return spark.life > 0;
    });
  }

  drawTinyText(ctx, text, x, y, size, color, align = "left") {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = color;
    ctx.font = `700 ${size}px Arial, monospace`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(text, Math.round(x), Math.round(y));
    ctx.restore();
  }

  drawVignette(ctx) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
    ctx.fillRect(0, 0, 320, 7);
    ctx.fillRect(0, 173, 320, 7);
    ctx.fillRect(0, 0, 7, 180);
    ctx.fillRect(313, 0, 7, 180);
  }

  clear(ctx, color) {
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, 320, 180);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 320, 180);
  }
}

class LegacyPixelWorld {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera.position.z = 2;
    this.phase = "gate";
    this.loadingProgress = 0;
    this.storyIndex = 0;
    this.clock = new THREE.Clock();
    this.pixelCanvas = document.createElement("canvas");
    this.pixelCanvas.width = 320;
    this.pixelCanvas.height = 180;
    this.pixelContext = this.pixelCanvas.getContext("2d");
    this.pixelContext.imageSmoothingEnabled = false;
    this.texture = new THREE.CanvasTexture(this.pixelCanvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.magFilter = THREE.NearestFilter;
    this.texture.minFilter = THREE.NearestFilter;
    this.texture.generateMipmaps = false;
    this.bursts = [];
    this.resize = this.resize.bind(this);
    this.animate = this.animate.bind(this);
    this.setup();
  }

  setup() {
    this.scene.add(
      new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.MeshBasicMaterial({ map: this.texture })
      )
    );
    window.addEventListener("resize", this.resize);
    this.resize();
  }

  start() {
    this.animate();
  }

  setPhase(phase) {
    this.phase = phase;
  }

  setLoadingProgress(progress) {
    this.loadingProgress = progress;
  }

  setStoryIndex(index) {
    this.storyIndex = index;
  }

  snapToPhase() {
    this.drawScene(this.clock.elapsedTime);
  }

  celebrate(seed = 1) {
    for (let index = 0; index < 28; index += 1) {
      this.bursts.push({
        x: 245 + Math.random() * 44,
        y: 122 + Math.random() * 26,
        vx: (Math.random() - 0.5) * 1.2,
        vy: -0.8 - Math.random() * 1.1,
        life: 1,
        color: ["#ffd166", "#ff6b8a", "#74fff1", "#fff2c7"][(index + seed) % 4]
      });
    }
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / height;
    this.renderer.setSize(width, height, false);
    this.camera.left = -aspect;
    this.camera.right = aspect;
    this.camera.top = 1;
    this.camera.bottom = -1;
    this.camera.updateProjectionMatrix();
    this.scene.children[0].scale.set(aspect, 1, 1);
  }

  animate() {
    const elapsed = this.clock.getElapsedTime();
    this.drawScene(elapsed);
    this.texture.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(this.animate);
  }

  drawScene(elapsed) {
    const ctx = this.pixelContext;
    ctx.imageSmoothingEnabled = false;
    this.drawSky(ctx, elapsed);
    this.drawStars(ctx, elapsed);
    this.drawMoon(ctx, elapsed);
    this.drawClouds(ctx, elapsed);
    this.drawMountains(ctx);
    this.drawForest(ctx, elapsed);
    this.drawLake(ctx, elapsed);
    this.drawIslandAndHouse(ctx, elapsed);
    this.drawFireflies(ctx, elapsed);
    this.drawBursts(ctx);
    this.drawVignette(ctx);
  }

  drawSky(ctx, elapsed) {
    const palette = this.phase === "story"
      ? ["#0b1029", "#12213e", "#1f344d", "#1d4b52"]
      : ["#080b1f", "#11183a", "#1f2447", "#3a2b4c"];

    palette.forEach((color, index) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, index * 45, 320, 46);
    });

    for (let y = 0; y < 180; y += 4) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.015 + Math.sin(elapsed + y) * 0.004})`;
      ctx.fillRect(0, y, 320, 1);
    }
  }

  drawStars(ctx, elapsed) {
    const random = seededPixelRandom(77);
    for (let index = 0; index < 130; index += 1) {
      const x = Math.floor(random() * 320);
      const y = Math.floor(random() * 92);
      const blink = Math.sin(elapsed * (1.2 + random()) + index) > 0.15;
      ctx.fillStyle = blink ? "#fff1a8" : "#8ec7ff";
      ctx.globalAlpha = blink ? 0.8 : 0.34;
      ctx.fillRect(x, y, index % 9 === 0 ? 2 : 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  drawMoon(ctx, elapsed) {
    const x = 252 + Math.sin(elapsed * 0.08) * 2;
    const y = 34;
    ctx.fillStyle = "#f7d889";
    pixelCircle(ctx, x, y, 13);
    ctx.fillStyle = "#ffdca3";
    pixelCircle(ctx, x - 3, y - 3, 8);
    ctx.fillStyle = "rgba(255, 216, 137, 0.12)";
    pixelCircle(ctx, x, y, 23);
  }

  drawClouds(ctx, elapsed) {
    const offset = (elapsed * 5) % 360;
    [
      { x: 40 - offset * 0.24, y: 45, color: "#26365b" },
      { x: 190 - offset * 0.18, y: 58, color: "#2b4168" },
      { x: 300 - offset * 0.14, y: 38, color: "#202c4f" }
    ].forEach((cloud) => {
      let x = cloud.x;
      while (x < -58) x += 380;
      ctx.fillStyle = cloud.color;
      ctx.fillRect(Math.round(x), cloud.y, 32, 5);
      ctx.fillRect(Math.round(x + 10), cloud.y - 5, 34, 6);
      ctx.fillRect(Math.round(x + 28), cloud.y + 4, 24, 4);
    });
  }

  drawMountains(ctx) {
    ctx.fillStyle = "#182541";
    pixelPoly(ctx, [[0, 112], [45, 66], [92, 112]]);
    pixelPoly(ctx, [[58, 112], [132, 54], [210, 112]]);
    pixelPoly(ctx, [[170, 112], [250, 62], [330, 112]]);
    ctx.fillStyle = "#23395a";
    pixelPoly(ctx, [[32, 108], [78, 79], [120, 108]]);
    pixelPoly(ctx, [[156, 108], [214, 77], [288, 108]]);
    ctx.fillStyle = "#b7d9ff";
    pixelPoly(ctx, [[132, 54], [116, 74], [146, 70]]);
    pixelPoly(ctx, [[250, 62], [236, 78], [263, 74]]);
  }

  drawForest(ctx, elapsed) {
    ctx.fillStyle = "#0a1a25";
    ctx.fillRect(0, 104, 320, 23);
    for (let x = -8; x < 330; x += 11) {
      const h = 16 + ((x * 17) % 13);
      const sway = Math.round(Math.sin(elapsed * 0.7 + x) * 1);
      ctx.fillStyle = x % 3 === 0 ? "#0f2a2d" : "#0b2229";
      pixelPoly(ctx, [[x + sway, 108 - h], [x - 8, 124], [x + 8, 124]]);
      ctx.fillRect(x - 1 + sway, 118, 2, 10);
    }
  }

  drawLake(ctx, elapsed) {
    ctx.fillStyle = "#102b3d";
    ctx.fillRect(0, 126, 320, 54);
    ctx.fillStyle = "#184459";
    for (let y = 132; y < 176; y += 7) {
      const drift = Math.round(Math.sin(elapsed * 1.1 + y) * 6);
      for (let x = -30; x < 330; x += 42) {
        ctx.fillRect(x + drift, y, 20, 1);
      }
    }
    ctx.fillStyle = "rgba(247, 216, 137, 0.22)";
    for (let y = 130; y < 166; y += 5) {
      ctx.fillRect(238 - (y - 130) + Math.round(Math.sin(elapsed + y) * 2), y, 28 + (y - 130), 1);
    }
  }

  drawIslandAndHouse(ctx, elapsed) {
    ctx.fillStyle = "#13231e";
    pixelEllipse(ctx, 102, 139, 82, 13);
    ctx.fillStyle = "#213a2e";
    ctx.fillRect(38, 132, 132, 10);

    ctx.fillStyle = "#3c2033";
    ctx.fillRect(74, 104, 45, 30);
    ctx.fillStyle = "#6b2d44";
    ctx.fillRect(80, 111, 33, 23);
    ctx.fillStyle = "#21162b";
    pixelPoly(ctx, [[67, 104], [96, 82], [126, 104]]);
    ctx.fillStyle = "#ffcf75";
    ctx.fillRect(90, 116, 11, 12);
    ctx.fillStyle = elapsed % 1 > 0.5 ? "#fff0a8" : "#ff9f5f";
    ctx.fillRect(92, 118, 7, 8);

    ctx.fillStyle = "#0d151f";
    ctx.fillRect(101, 121, 10, 13);
    ctx.fillStyle = "#0a1118";
    ctx.fillRect(53, 114, 6, 20);
    ctx.fillRect(132, 108, 7, 28);
    ctx.fillStyle = "#19352f";
    pixelPoly(ctx, [[56, 88], [39, 119], [73, 119]]);
    pixelPoly(ctx, [[135, 82], [114, 121], [158, 121]]);

    ctx.fillStyle = "#ff6b8a";
    ctx.fillRect(36, 128, 2, 2);
    ctx.fillRect(162, 130, 2, 2);
    ctx.fillStyle = "#ffe7a3";
    ctx.fillRect(169, 134, 3, 2);
  }

  drawFireflies(ctx, elapsed) {
    const random = seededPixelRandom(611);
    for (let index = 0; index < 42; index += 1) {
      const baseX = random() * 320;
      const baseY = 88 + random() * 66;
      const x = Math.round(baseX + Math.sin(elapsed * 0.9 + index) * 5);
      const y = Math.round(baseY + Math.cos(elapsed * 1.2 + index) * 3);
      const glow = Math.sin(elapsed * 3 + index) > -0.2;
      ctx.fillStyle = glow ? "#ffd166" : "#70c7bd";
      ctx.globalAlpha = glow ? 0.9 : 0.4;
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  drawBursts(ctx) {
    this.bursts = this.bursts.filter((spark) => {
      spark.x += spark.vx;
      spark.y += spark.vy;
      spark.vy += 0.045;
      spark.life -= 0.018;
      ctx.globalAlpha = Math.max(0, spark.life);
      ctx.fillStyle = spark.color;
      ctx.fillRect(Math.round(spark.x), Math.round(spark.y), 2, 2);
      ctx.globalAlpha = 1;
      return spark.life > 0;
    });
  }

  drawVignette(ctx) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
    ctx.fillRect(0, 0, 320, 8);
    ctx.fillRect(0, 172, 320, 8);
    ctx.fillRect(0, 0, 8, 180);
    ctx.fillRect(312, 0, 8, 180);
  }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function pixelLine(ctx, x0, y0, x1, y1, color, size = 1) {
  let currentX = Math.round(x0);
  let currentY = Math.round(y0);
  const targetX = Math.round(x1);
  const targetY = Math.round(y1);
  const dx = Math.abs(targetX - currentX);
  const sx = currentX < targetX ? 1 : -1;
  const dy = -Math.abs(targetY - currentY);
  const sy = currentY < targetY ? 1 : -1;
  let error = dx + dy;

  ctx.fillStyle = color;
  while (true) {
    ctx.fillRect(currentX, currentY, size, size);
    if (currentX === targetX && currentY === targetY) {
      break;
    }
    const doubleError = 2 * error;
    if (doubleError >= dy) {
      error += dy;
      currentX += sx;
    }
    if (doubleError <= dx) {
      error += dx;
      currentY += sy;
    }
  }
}

function seededPixelRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let next = value;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

function pixelPoly(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(Math.round(points[0][0]), Math.round(points[0][1]));
  points.slice(1).forEach(([x, y]) => ctx.lineTo(Math.round(x), Math.round(y)));
  ctx.closePath();
  ctx.fill();
}

function pixelCircle(ctx, cx, cy, radius) {
  for (let y = -radius; y <= radius; y += 1) {
    const width = Math.floor(Math.sqrt(radius * radius - y * y));
    ctx.fillRect(Math.round(cx - width), Math.round(cy + y), width * 2 + 1, 1);
  }
}

function pixelEllipse(ctx, cx, cy, rx, ry) {
  for (let y = -ry; y <= ry; y += 1) {
    const width = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    ctx.fillRect(Math.round(cx - width), Math.round(cy + y), width * 2 + 1, 1);
  }
}

class ThreeWorld {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true
    });
    this.clock = new THREE.Clock();
    this.phase = "gate";
    this.loadingProgress = 0;
    this.storyIndex = 0;
    this.bursts = [];
    this.resize = this.resize.bind(this);
    this.animate = this.animate.bind(this);
    this.setup();
  }

  setup() {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(0x000000, 0);
    this.camera.position.set(0, 0.65, 7.6);

    this.scene.add(new THREE.AmbientLight(0xfff0dc, 1.7));

    const key = new THREE.DirectionalLight(0xffcf94, 2.7);
    key.position.set(-3, 5, 5);
    this.scene.add(key);

    const rim = new THREE.PointLight(0x70c7bd, 2.1, 12);
    rim.position.set(3.8, 1.8, 3);
    this.scene.add(rim);

    this.catA = createCatAnchor();
    this.catB = createCatAnchor();
    this.singleSleepingCat = true;

    this.scene.add(this.catA, this.catB);
    this.shadow = makeShadow();
    this.scene.add(this.shadow);
    this.loadProfessionalCatAsset();

    window.addEventListener("resize", this.resize);
    this.resize();
  }

  start() {
    this.animate();
  }

  setPhase(phase) {
    this.phase = phase;
  }

  setLoadingProgress(progress) {
    this.loadingProgress = progress;
  }

  setStoryIndex(index) {
    this.storyIndex = index;
  }

  snapToPhase() {
    const elapsed = this.clock.elapsedTime;
    [true, false].forEach((isFirstCat) => {
      const cat = isFirstCat ? this.catA : this.catB;
      const target = this.getTarget(this.phase, elapsed, isFirstCat);
      cat.position.set(target.x, target.y, target.z);
      cat.scale.setScalar(target.scale);
      cat.rotation.y = target.ry;
      cat.rotation.z = target.rz;
    });
  }

  celebrate(seed = 1) {
    const colors = [0xf0c36a, 0xe06f80, 0x70c7bd, 0xfff5e6];
    for (let index = 0; index < 24; index += 1) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.035 + Math.random() * 0.025, 10, 10),
        new THREE.MeshStandardMaterial({
          color: colors[(index + seed) % colors.length],
          emissive: colors[(index + seed) % colors.length],
          emissiveIntensity: 0.35
        })
      );
      const base = this.getTarget("story", 0, index % 2 === 0);
      mesh.position.set(
        base.x + (Math.random() - 0.5) * 1.2,
        base.y + 0.9 + Math.random() * 0.5,
        0.35 + Math.random() * 0.3
      );
      mesh.userData.velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 0.018,
        0.012 + Math.random() * 0.018,
        0
      );
      mesh.userData.life = 1;
      this.bursts.push(mesh);
      this.scene.add(mesh);
    }
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  animate() {
    const delta = this.clock.getDelta();
    const elapsed = this.clock.elapsedTime;
    this.updateCats(elapsed, delta);
    this.updateBursts();
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(this.animate);
  }

  updateCats(elapsed, delta = 0) {
    const targetA = this.getTarget(this.phase, elapsed, true);
    const targetB = this.getTarget(this.phase, elapsed, false);
    applyTarget(this.catA, targetA);
    applyTarget(this.catB, targetB);
    poseCat(this.catA, this.phase, elapsed, true, delta, this.loadingProgress);
    poseCat(this.catB, this.phase, elapsed + 0.35, false, delta, this.loadingProgress);

    const storyScale = this.phase === "story" ? 0.62 : 1;
    this.shadow.position.lerp(
      new THREE.Vector3(0, this.phase === "story" ? -1.95 : -2.2, -0.2),
      0.04
    );
    this.shadow.scale.lerp(
      new THREE.Vector3(3.2 * storyScale, 0.55 * storyScale, 1),
      0.05
    );
  }

  async loadProfessionalCatAsset() {
    try {
      const manifest = await loadProfessionalCatManifest();
      const modelPath = manifest.model || "";

      if (!modelPath) {
        return;
      }

      const modelUrl = new URL(
        modelPath,
        new URL(PROFESSIONAL_CAT_MANIFEST_PATH, window.location.href)
      ).href;
      const loader = new GLTFLoader();

      loader.load(
        modelUrl,
        (gltf) => {
          const asset = createProfessionalCat(gltf, manifest);
          const anchor = createCatAnchor();

          this.scene.remove(this.catA, this.catB);
          disposeObjectTree(this.catA);
          disposeObjectTree(this.catB);
          this.catA = asset;
          this.catB = anchor;
          this.singleSleepingCat = true;
          this.usingProfessionalCat = true;
          this.scene.add(this.catA, this.catB);
          this.snapToPhase();
        },
        undefined,
        () => {
          // Keep the scene empty if the model is missing, instead of showing the retired cat.
        }
      );
    } catch (error) {
      // Keep the scene empty if the manifest is missing or malformed.
    }
  }

  getTarget(phase, elapsed, isFirstCat) {
    const mobile = window.innerWidth < 760;

    if (this.usingProfessionalCat) {
      if (!isFirstCat) {
        return {
          x: 0,
          y: 0,
          z: -2,
          scale: 0.001,
          ry: 0,
          rz: 0
        };
      }

      if (phase === "loading") {
        const walk = -2.4 + this.loadingProgress * 4.8;
        return {
          x: walk,
          y: mobile ? -1.34 : -0.98,
          z: 0.1,
          scale: mobile ? 0.52 : 1.02 - this.loadingProgress * 0.24,
          ry: 0.08,
          rz: -0.02
        };
      }

      if (phase === "story") {
        const chapterShift = (this.storyIndex - 1.5) * 0.08;
        return {
          x: mobile ? 0.02 : 2.46,
          y: mobile ? -1.54 : -1.04 + chapterShift,
          z: 0.1,
          scale: mobile ? 0.24 : 0.31,
          ry: -0.18,
          rz: -0.02
        };
      }

      return {
        x: 0,
        y: mobile ? -1.2 : -0.43,
        z: 0.1,
        scale: mobile ? 0.52 : 1.02,
        ry: 0.08,
        rz: -0.02
      };
    }

    if (this.singleSleepingCat) {
      if (!isFirstCat) {
        return {
          x: 0,
          y: 0,
          z: -2,
          scale: 0.001,
          ry: 0,
          rz: 0
        };
      }

      if (phase === "loading") {
        const walk = -2.35 + this.loadingProgress * 4.7;
        return {
          x: walk,
          y: mobile ? -1.42 : -1.1,
          z: 0.12,
          scale: mobile ? 0.54 : 1.05 - this.loadingProgress * 0.28,
          ry: 0.08,
          rz: -0.02
        };
      }

      if (phase === "story") {
        const chapterShift = (this.storyIndex - 1.5) * 0.08;
        return {
          x: mobile ? 0.02 : 2.46,
          y: mobile ? -1.56 : -1.05 + chapterShift,
          z: 0.12,
          scale: mobile ? 0.26 : 0.34,
          ry: -0.2,
          rz: -0.02
        };
      }

      return {
        x: 0,
        y: mobile ? -1.24 : -0.45,
        z: 0.12,
        scale: mobile ? 0.54 : 1.05,
        ry: 0.08,
        rz: -0.02
      };
    }

    if (phase === "loading") {
      const walk = -2.8 + this.loadingProgress * 5.6;
      const offset = isFirstCat ? -0.18 : 0.28;
      return {
        x: walk + offset,
        y: -1.56 + (isFirstCat ? 0 : -0.03) + Math.sin(elapsed * 4) * 0.025,
        z: isFirstCat ? 0.14 : -0.25,
        scale: (isFirstCat ? 0.88 : 0.68) - this.loadingProgress * 0.2,
        ry: 0.18,
        rz: isFirstCat ? -0.02 : 0.06
      };
    }

    if (phase === "story") {
      const chapterShift = (this.storyIndex - 1.5) * 0.08;
      return {
        x: mobile
          ? (isFirstCat ? -0.08 : 0.18)
            : isFirstCat
              ? 2.35
              : 2.5,
        y: mobile
          ? isFirstCat
            ? -1.58
            : -1.62
          : -1.18 + chapterShift + (isFirstCat ? 0 : -0.05),
        z: isFirstCat ? 0.14 : -0.25,
        scale: mobile ? (isFirstCat ? 0.3 : 0.22) : isFirstCat ? 0.34 : 0.23,
        ry: mobile ? 0.04 : -0.26,
        rz: isFirstCat ? -0.02 : 0.07
      };
    }

    return {
      x: mobile ? (isFirstCat ? -0.06 : 0.2) : isFirstCat ? -0.28 : 0.5,
      y: mobile
        ? isFirstCat
          ? -1.66
          : -1.32
        : isFirstCat
          ? -1.42
          : -1.06,
      z: isFirstCat ? 0.14 : -0.06,
      scale: mobile ? (isFirstCat ? 0.36 : 0.2) : isFirstCat ? 0.92 : 0.52,
      ry: 0.08,
      rz: isFirstCat ? -0.04 : 0.08
    };
  }

  updateBursts() {
    this.bursts = this.bursts.filter((mesh) => {
      mesh.userData.life -= 0.014;
      mesh.position.add(mesh.userData.velocity);
      mesh.userData.velocity.y -= 0.00035;
      mesh.material.opacity = Math.max(0, mesh.userData.life);
      mesh.material.transparent = true;
      mesh.scale.multiplyScalar(0.992);

      if (mesh.userData.life <= 0) {
        this.scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
        return false;
      }
      return true;
    });
  }
}

async function loadProfessionalCatManifest() {
  const defaults = {
    model: PROFESSIONAL_CAT_MODEL_PATH,
    animationClips: {
      gate: ["Idle_Breathing", "Breathing", "Idle"],
      wake: ["Wake_Stretch", "Wake", "Stretch"],
      loading: ["Walk_Loading", "Walk", "Loading_Walk"],
      story: ["Story_Idle", "Idle_Breathing", "Idle"]
    }
  };

  try {
    const response = await fetch(PROFESSIONAL_CAT_MANIFEST_PATH, {
      cache: "no-store"
    });

    if (!response.ok) {
      return defaults;
    }

    const manifest = await response.json();
    return {
      ...defaults,
      ...manifest,
      animationClips: {
        ...defaults.animationClips,
        ...(manifest.animationClips || {})
      }
    };
  } catch (error) {
    return defaults;
  }
}

function createProfessionalCat(gltf, manifest) {
  const group = new THREE.Group();
  const holder = new THREE.Group();
  const model = gltf.scene || new THREE.Group();

  model.traverse((child) => {
    if (!child.isMesh) {
      return;
    }

    child.castShadow = true;
    child.receiveShadow = true;

    if (child.material) {
      child.material = child.material.clone();
      tuneProfessionalCatMaterial(child.material);
    }
  });

  normalizeProfessionalCatModel(model);
  holder.add(model);
  holder.rotation.set(0, 0, -0.03);
  group.add(holder);

  const mixer = gltf.animations?.length ? new THREE.AnimationMixer(model) : null;
  const actions = {};
  if (mixer) {
    gltf.animations.forEach((clip) => {
      actions[clip.name] = mixer.clipAction(clip);
    });
  }

  group.userData.kind = "professional-cat";
  group.userData.holder = holder;
  group.userData.model = model;
  group.userData.mixer = mixer;
  group.userData.actions = actions;
  group.userData.clipCandidates = manifest.animationClips;
  group.userData.activeAction = null;
  group.userData.activeClip = "";
  group.userData.baseHolderScale = holder.scale.clone();
  group.userData.baseHolderRotation = holder.rotation.clone();
  return group;
}

function normalizeProfessionalCatModel(model) {
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  model.position.sub(center);
  const maxDimension = Math.max(size.x, size.y, size.z) || 1;
  model.scale.setScalar(2.35 / maxDimension);
}

function tuneProfessionalCatMaterial(material) {
  if (material.map) {
    material.map.colorSpace = THREE.SRGBColorSpace;
  }

  if ("roughness" in material) {
    material.roughness = Math.max(material.roughness ?? 0.85, 0.86);
  }

  if ("metalness" in material) {
    material.metalness = 0;
  }

  material.needsUpdate = true;
}

function createCatAnchor() {
  const group = new THREE.Group();
  group.visible = false;
  group.userData.kind = "cat-anchor";
  return group;
}

function makeShadow() {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(1, 48),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.2,
      depthWrite: false
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, -2.2, -0.2);
  mesh.scale.set(3.2, 0.55, 1);
  return mesh;
}

function applyTarget(cat, target) {
  cat.position.lerp(new THREE.Vector3(target.x, target.y, target.z), 0.055);
  cat.scale.lerp(new THREE.Vector3(target.scale, target.scale, target.scale), 0.055);
  cat.rotation.y += (target.ry - cat.rotation.y) * 0.045;
  cat.rotation.z += (target.rz - cat.rotation.z) * 0.045;
}

function poseCat(cat, phase, elapsed, isFirstCat, delta = 0, loadingProgress = 0) {
  if (cat.userData.kind === "cat-anchor") {
    return;
  }

  if (cat.userData.kind === "professional-cat") {
    poseProfessionalCat(cat, phase, elapsed, isFirstCat, delta, loadingProgress);
  }
}

function poseProfessionalCat(cat, phase, elapsed, isFirstCat, delta, loadingProgress) {
  const holder = cat.userData.holder;
  const baseScale = cat.userData.baseHolderScale;
  const baseRotation = cat.userData.baseHolderRotation;
  const breath = Math.sin(elapsed * 1.05 + (isFirstCat ? 0 : 0.8)) * 0.012;
  const loadingLift = phase === "loading" ? Math.sin(elapsed * 4.2) * 0.018 : 0;
  const storyQuiet = phase === "story" ? Math.sin(elapsed * 1.5) * 0.008 : 0;
  const clipSlot =
    phase === "loading" && loadingProgress < 0.22
      ? "wake"
      : phase === "loading"
        ? "loading"
        : phase === "story"
          ? "story"
          : "gate";

  playProfessionalCatClip(cat, clipSlot);
  cat.userData.mixer?.update(delta);

  holder.scale.set(
    baseScale.x * (1 + breath * 0.45),
    baseScale.y * (1 + breath + loadingLift * 0.25),
    baseScale.z * (1 + breath * 0.35)
  );

  holder.rotation.set(
    baseRotation.x + storyQuiet,
    baseRotation.y + loadingLift * 0.2,
    baseRotation.z + breath * 1.3 + loadingLift
  );
}

function playProfessionalCatClip(cat, clipSlot) {
  const nextAction = findProfessionalCatAction(cat, clipSlot);

  if (!nextAction || cat.userData.activeAction === nextAction) {
    return;
  }

  nextAction.enabled = true;
  nextAction.reset();
  nextAction.fadeIn(0.35);
  nextAction.play();

  if (cat.userData.activeAction) {
    cat.userData.activeAction.fadeOut(0.35);
  }

  cat.userData.activeAction = nextAction;
  cat.userData.activeClip = nextAction.getClip().name;
}

function findProfessionalCatAction(cat, clipSlot) {
  const actions = cat.userData.actions || {};
  const candidates = [
    ...(cat.userData.clipCandidates?.[clipSlot] || []),
    ...(cat.userData.clipCandidates?.gate || [])
  ];
  const exact = candidates.map((name) => actions[name]).find(Boolean);

  if (exact) {
    return exact;
  }

  const normalizedCandidates = candidates.map(normalizeClipName);
  const entry = Object.entries(actions).find(([name]) =>
    normalizedCandidates.includes(normalizeClipName(name))
  );

  return entry?.[1] || Object.values(actions)[0] || null;
}

function normalizeClipName(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

function disposeObjectTree(object) {
  if (!object) {
    return;
  }

  object.traverse?.((child) => {
    if (child.geometry) {
      child.geometry.dispose();
    }

    if (child.material) {
      const materials = Array.isArray(child.material)
        ? child.material
        : [child.material];
      materials.forEach(disposeMaterial);
    }
  });
}

function disposeMaterial(material) {
  Object.values(material).forEach((value) => {
    if (value?.isTexture) {
      value.dispose();
    }
  });
  material.dispose?.();
}

function init() {
  soundscape = new Soundscape();
  moriaDoorGuide = createMoriaDoorGuide(document.querySelector("#moriaDoorGuide"));
  const particleTextCanvas = document.querySelector("#particleText");
  if (particleTextCanvas) {
    particleHeadline = new MaskParticleField(
      particleTextCanvas,
      {
        colorMode: "title",
        drawMask: drawGatePhraseMask,
        maxDesktop: 28000,
        maxMobile: 12000,
        sampleDesktop: 2,
        sampleMobile: 3,
        pointDesktop: 2.45,
        pointMobile: 2.85,
        returnIdle: 0.026,
        returnActive: 0.0028,
        friction: 0.953,
        maxSpeed: 18,
        mouseFollowRadiusDesktop: 210,
        mouseFollowRadiusMobile: 145,
        trailTubeDesktop: 188,
        trailTubeMobile: 128,
        mousePull: 3.4,
        pathEdgeDesktop: 58,
        pathEdgeMobile: 36,
        pathTargetPull: 0.035,
        pathTargetCap: 0.06,
        pathFollow: 2.05,
        pathOrbit: 1.05,
        headPush: 1.35,
        sidePush: 0.48,
        noise: 0.048,
        initialScatterDesktop: 0.055,
        initialScatterMobile: 0.075
      }
    );
  }
  moriaDoorParticles = new MaskParticleField(
    document.querySelector("#moriaDoorCanvas"),
    {
      colorMode: "door",
      drawMask: drawMoriaDoorMask,
      maxDesktop: 190000,
      maxMobile: 64000,
      sampleDesktop: 1,
      sampleMobile: 2,
      pointDesktop: 1.75,
      pointMobile: 2.25,
      returnIdle: 0.024,
      returnActive: 0.0025,
      friction: 0.954,
      maxSpeed: 18,
      mouseFollowRadiusDesktop: 230,
      mouseFollowRadiusMobile: 160,
      trailTubeDesktop: 210,
      trailTubeMobile: 140,
      mousePull: 3.8,
      pathEdgeDesktop: 68,
      pathEdgeMobile: 46,
      pathTargetPull: 0.038,
      pathTargetCap: 0.066,
      pathFollow: 2.25,
      pathOrbit: 1.18,
      headPush: 1.55,
      sidePush: 0.56,
      noise: 0.052,
      initialScatterDesktop: 0.006,
      initialScatterMobile: 0.012
    }
  );
  heartParticleField = new MaskParticleField(
    document.querySelector("#heartParticles"),
    {
      autostart: false,
      colorMode: "heart",
      drawMask: drawHeartMask,
      maxDesktop: 76000,
      maxMobile: 28000,
      sampleDesktop: 1,
      sampleMobile: 2,
      pointDesktop: 2.25,
      pointMobile: 2.75,
      returnIdle: 0.038,
      returnActive: 0.004,
      friction: 0.942,
      mouseFollowRadiusDesktop: 220,
      mouseFollowRadiusMobile: 150,
      trailTubeDesktop: 190,
      trailTubeMobile: 120,
      mousePull: 3.7,
      initialScatterDesktop: 0.42,
      initialScatterMobile: 0.34
    }
  );
  threeWorld = new PixelWorld(document.querySelector("#three-canvas"));
  threeWorld.start();

  renderStory();
  setupSpotifyDock();
  bindVoiceGate();
  bindAdventureBook();
  bindStoryNavigation();
  bindShoppingPlayer();
  bindStoryObserver();
  bindStoryProgress();
  bindEpicVoyage();
  updateSetupStatus();

  const params = new URLSearchParams(window.location.search);
  if (window.location.hostname === "localhost" && params.get("preview") === "story") {
    window.setTimeout(() => {
      revealStoryPreview();
    }, 500);
  }
}

init();

function revealStoryPreview() {
  const params = new URLSearchParams(window.location.search);
  const previewChapter = clamp(Number(params.get("chapter") ?? 1), 1, STORY_LAST_INDEX + 1);
  const forcedScene = params.has("scene")
    ? clamp(Number(params.get("scene") ?? 1), 1, STORY_LAST_INDEX + 1)
    : null;
  const sceneIndex = (forcedScene ?? previewChapter) - 1;
  app.className = "app phase-story";
  app.dataset.storyIndex = String(sceneIndex);
  voiceGate.hidden = true;
  loadingScene.hidden = true;
  story.hidden = false;
  soundToggle.hidden = false;
  storyRail.hidden = false;
  catCaption.hidden = false;
  threeWorld.setPhase("story");
  threeWorld.setStoryIndex(sceneIndex);
  threeWorld.setStoryProgress(sceneIndex);
  threeWorld.snapToPhase();
  particleHeadline.stop();
  catCaption.textContent =
    storyData.catCaptions[sceneIndex] ?? storyData.catCaptions[0];
  if (forcedScene) {
    return;
  }
  requestAnimationFrame(() => {
    document
      .querySelector(`#chapter-${previewChapter}`)
      ?.scrollIntoView({ block: "start" });
    window.setTimeout(() => {
      threeWorld.setStoryIndex(previewChapter - 1);
      threeWorld.setStoryProgress(previewChapter - 1);
    }, 120);
  });
}
