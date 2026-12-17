import { useEffect, useLayoutEffect, useRef, useState } from "react";
import galleryFiles from "virtual:gallery";
import verses from "./data/verses-list.json";
import * as copy from "./copy.js";

const pub = (file) => `${import.meta.env.BASE_URL}${file}`;

const chapelIcon = pub("images/chapel.png");
const bookIcon = pub("images/book.png");
const altarIcon = pub("images/altar.png");
const cupIcon = pub("images/cup.png");
const emailLink = pub("images/email.jpg");
const vkLink = pub("images/vk.jpg");
const rutubeLink = pub("images/rt.jpg");
const youtubeLink = pub("images/yt.jpg");
const svetBg = pub("images/svet.jpg");
const aboutBg = pub("images/self.jpg");
const heroBg = pub("images/cross.jpg");
const pastorPhoto = pub("images/pastor.jpg");

const GALLERY = galleryFiles.map((photo) => pub(photo.full));

const MAP_URL = copy.mapUrl;

const SCRIPT_URL = import.meta.env.VITE_GAS_URL;
const MIN_NOTE_AGE_MS = 3000;
const NOTE_KINDS = copy.noteKinds;

async function requestToken() {
  if (!SCRIPT_URL) throw new Error("send failed");
  const response = await fetch(SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ issue: "token" }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.token) throw new Error("send failed");
  return data.token;
}

const DEVICE_KEY = "note-device";

function isDeviceId(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id || "");
}

function randomDeviceId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const rand = Math.floor(Math.random() * 16);
    const value = ch === "x" ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

let sessionDeviceId = "";

function deviceId() {
  try {
    const stored = localStorage.getItem(DEVICE_KEY) || "";
    if (isDeviceId(stored)) return stored;
  } catch {
    // хранилище браузера недоступно, id останется на эту вкладку
  }
  if (!sessionDeviceId) sessionDeviceId = randomDeviceId();
  try {
    localStorage.setItem(DEVICE_KEY, sessionDeviceId);
  } catch {
    // приватный режим: лимит действует до закрытия вкладки
  }
  return sessionDeviceId;
}

async function sendNote(name, contact, message, kind, fax, token) {
  if (!SCRIPT_URL) throw new Error("send failed");
  const response = await fetch(SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      name,
      contact,
      message,
      kind,
      fax,
      token,
      device: deviceId(),
    }),
  });
  const data = await response.json().catch(() => null);
  if (response.ok && data?.ok) return;
  const error = new Error("send failed");
  error.reason = data?.reason || "bad";
  throw error;
}

function CrossMark({ className }) {
  return (
    <svg className={className} viewBox="0 0 20 32" aria-hidden="true">
      <path d="M10 1v30M6 6.2h8M1.6 12.2h16.8M4.6 22h10.8" />
    </svg>
  );
}

const SHARE_TITLE = copy.shareTitle;
const SHARE_TEXT = copy.shareText;

function nextVerseIndex() {
  const key = "verse-index";

  try {
    const raw = sessionStorage.getItem(key);
    const saved = raw === null ? NaN : Number(raw);
    const index = Number.isInteger(saved) ? (saved + 1) % verses.length : 0;
    sessionStorage.setItem(key, String(index));
    return index;
  } catch {
    return Math.floor(Math.random() * verses.length);
  }
}

const VERSE = verses[nextVerseIndex()];

function getShareUrl() {
  const canonical = document.querySelector('link[rel="canonical"]')?.href;
  return canonical || window.location.href.split("#")[0];
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // пробуем fallback ниже
    }
  }

  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.cssText = "position:fixed;top:-1000px;opacity:0";
  document.body.appendChild(area);
  area.select();
  area.setSelectionRange(0, area.value.length);

  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

function ShareButton({ onBeforeShare }) {
  const [status, setStatus] = useState("idle");
  const [url, setUrl] = useState("");
  const timerRef = useRef(0);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  function announce(next) {
    setStatus(next);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setStatus("idle"), 2600);
  }

  async function onClick() {
    onBeforeShare?.();
    window.clearTimeout(timerRef.current);
    setStatus("idle");

    const shareUrl = getShareUrl();

    if (navigator.share) {
      try {
        // Вызываем сразу в обработчике клика: так сохраняется жест пользователя.
        // Успех системного окна никак не подсвечиваем — сайт не знает, что произошло дальше.
        await navigator.share({ title: SHARE_TITLE, text: SHARE_TEXT, url: shareUrl });
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }

    setUrl(shareUrl);
    const ok = await copyText(shareUrl);
    announce(ok ? "copied" : "error");
  }

  return (
    <div className="share-header-wrap">
      {status === "copied" && (
        <span className="share-done" role="status" aria-label="Ссылка скопирована">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 10.6 8.1 14.7 16 6.6" />
          </svg>
        </span>
      )}

      <button
        className="share-header"
        type="button"
        onClick={onClick}
        aria-label="Поделиться"
      >
        <span className="share-header-text">Поделиться</span>
        <svg className="share-header-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 15V3m0 0L8 7m4-4 4 4M5 13v6h14v-6" />
        </svg>
      </button>

      {status === "error" && (
        <div className="share-error" role="status">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 5 15 15M15 5 5 15" />
          </svg>
          <input
            className="share-fallback"
            readOnly
            value={url}
            onFocus={(event) => event.target.select()}
            aria-label="Адрес сайта для копирования"
          />
        </div>
      )}
    </div>
  );
}

const LINK_ICONS = {
  email: emailLink,
  vk: vkLink,
  rutube: rutubeLink,
  youtube: youtubeLink,
};

const LINKS = copy.links.map((item) => ({ ...item, icon: LINK_ICONS[item.id] }));

const INSIDE_ICONS = [chapelIcon, bookIcon, altarIcon, cupIcon];

const INSIDE = copy.inside.map((item, index) => ({
  ...item,
  icon: INSIDE_ICONS[index],
}));

const VISIT = copy.visit;

function useReducedMotion() {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduce(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  return reduce;
}

function AboutCarousel({ photos }) {
  const count = photos.length;
  const reduce = useReducedMotion();
  const galleryRef = useRef(null);
  const trackRef = useRef(null);
  const indexRef = useRef(null);
  const offsetRef = useRef(0);
  const metricsRef = useRef({ stride: 0, loop: 0 });
  const shownRef = useRef(-1);
  const holdRef = useRef({ hover: false, focus: false, drag: false, visible: false });
  const reduceRef = useRef(reduce);
  const pointerRef = useRef(null);
  const placedRef = useRef(false);
  const apiRef = useRef({
    sync() {},
    apply() {},
    stride() {
      return 0;
    },
  });
  const [copies, setCopies] = useState(2);
  reduceRef.current = reduce;

  useEffect(() => {
    const stage = galleryRef.current;
    const track = trackRef.current;
    if (!stage || !track || count < 1) return undefined;

    let raf = 0;
    let last = 0;
    let running = false;

    const measure = () => {
      const card = track.querySelector(".about-card");
      const viewport = stage.querySelector(".about-viewport");
      if (!card || !viewport) return;
      const styles = getComputedStyle(track);
      const gap = Number.parseFloat(styles.columnGap || styles.gap) || 0;
      const stride = card.offsetWidth + gap;
      const loop = stride * count;
      metricsRef.current = { stride, loop };
      if (!placedRef.current && stride > 0) {
        offsetRef.current = stride * 0.45;
        placedRef.current = true;
      }
      const need = loop > 0 ? Math.max(2, Math.ceil(viewport.clientWidth / loop) + 1) : 2;
      setCopies((prev) => (prev === need ? prev : need));
    };

    const apply = () => {
      const { stride, loop } = metricsRef.current;
      if (!(loop > 0)) return;
      offsetRef.current = ((offsetRef.current % loop) + loop) % loop;
      track.style.transform = `translate3d(${-offsetRef.current}px,0,0)`;
      const viewport = stage.querySelector(".about-viewport");
      if (!viewport || !indexRef.current || !(stride > 0)) return;
      const center = offsetRef.current + viewport.clientWidth / 2;
      const index = ((Math.floor(center / stride) % count) + count) % count;
      if (index !== shownRef.current) {
        shownRef.current = index;
        indexRef.current.textContent = `${index + 1} — ${count}`;
      }
    };

    const tick = (now) => {
      const dt = last ? Math.min(48, now - last) : 16;
      last = now;
      const { stride } = metricsRef.current;
      if (stride > 0) {
        offsetRef.current += (stride / 5200) * dt;
        apply();
      }
      raf = requestAnimationFrame(tick);
    };

    const sync = () => {
      const hold = holdRef.current;
      const play =
        !reduceRef.current && hold.visible && !hold.hover && !hold.focus && !hold.drag && count > 1;
      if (play && !running) {
        running = true;
        last = 0;
        raf = requestAnimationFrame(tick);
      } else if (!play && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    };

    apiRef.current = { sync, apply, stride: () => metricsRef.current.stride };
    measure();
    apply();

    const resize = new ResizeObserver(() => {
      measure();
      apply();
    });
    resize.observe(stage);

    const seen = new IntersectionObserver(([entry]) => {
      holdRef.current.visible = Boolean(entry?.isIntersecting);
      sync();
    });
    seen.observe(stage);

    const onWheel = (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      offsetRef.current += event.deltaX;
      apply();
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    sync();

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      resize.disconnect();
      seen.disconnect();
      stage.removeEventListener("wheel", onWheel);
      apiRef.current = {
        sync() {},
        apply() {},
        stride() {
          return 0;
        },
      };
    };
  }, [count, copies]);

  useEffect(() => {
    reduceRef.current = reduce;
    apiRef.current.sync();
  }, [reduce]);

  function shift(cards) {
    const stride = apiRef.current.stride();
    if (!stride) return;
    offsetRef.current += cards * stride;
    apiRef.current.apply();
  }

  function onPointerDown(event) {
    if (event.button !== 0) return;
    pointerRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      origin: offsetRef.current,
      dragging: event.pointerType === "mouse",
    };
    if (event.pointerType === "mouse") {
      event.currentTarget.setPointerCapture(event.pointerId);
      holdRef.current.drag = true;
      apiRef.current.sync();
    }
  }

  function onPointerMove(event) {
    const point = pointerRef.current;
    if (!point || point.id !== event.pointerId) return;
    const dx = event.clientX - point.x;
    const dy = event.clientY - point.y;
    if (!point.dragging) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        pointerRef.current = null;
        return;
      }
      point.dragging = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      holdRef.current.drag = true;
      apiRef.current.sync();
    }
    offsetRef.current = point.origin - dx;
    apiRef.current.apply();
  }

  function onPointerUp(event) {
    const point = pointerRef.current;
    if (!point || point.id !== event.pointerId) return;
    pointerRef.current = null;
    if (!point.dragging) return;
    holdRef.current.drag = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    apiRef.current.sync();
  }

  return (
    <div
      className="about-gallery"
      ref={galleryRef}
      role="region"
      aria-roledescription="карусель"
      aria-label="Фотографии храма"
      tabIndex={0}
      onMouseEnter={() => {
        holdRef.current.hover = true;
        apiRef.current.sync();
      }}
      onMouseLeave={() => {
        holdRef.current.hover = false;
        apiRef.current.sync();
      }}
      onFocus={(event) => {
        if (!event.currentTarget.matches(":focus-visible")) return;
        holdRef.current.focus = true;
        apiRef.current.sync();
      }}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        holdRef.current.focus = false;
        apiRef.current.sync();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          shift(1);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          shift(-1);
        } else if (event.key === "Home") {
          event.preventDefault();
          offsetRef.current = 0;
          apiRef.current.apply();
        } else if (event.key === "End") {
          event.preventDefault();
          offsetRef.current = apiRef.current.stride() * Math.max(0, count - 1);
          apiRef.current.apply();
        }
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className="about-stage">
        <div className="about-viewport">
          <div className="about-track" ref={trackRef}>
            {Array.from({ length: copies }, (_, copy) =>
              photos.map((src, index) => (
                <div className="about-card" key={`${copy}-${index}`}>
                  <img src={src} alt="" draggable="false" />
                </div>
              )),
            )}
          </div>
        </div>
        <p className="about-index" ref={indexRef} aria-hidden="true">
          1 — {count}
        </p>
      </div>
    </div>
  );
}

function Ornament() {
  return (
    <div className="ornament-bar">
      <img src={pub("ornament.png")} alt="" />
    </div>
  );
}

function useFooterScroll() {
  useEffect(() => {
    const query = window.matchMedia(
      "(orientation: landscape) and (min-width: 761px) and (max-height: 1024px)",
    );
    const footer = document.querySelector(".footer");
    if (!footer) return undefined;
    const root = document.documentElement;
    const screens = [...document.querySelectorAll(".screen:not(.footer)")];
    let holding = false;
    let frame = 0;

    const apply = () => {
      if (!query.matches) {
        holding = false;
        root.style.scrollSnapType = "";
        return;
      }
      const top = footer.getBoundingClientRect().top;
      const height = window.innerHeight;
      const aligned = screens.some(
        (screen) => Math.abs(screen.getBoundingClientRect().top) <= 3,
      );
      if (!holding && top < height - 1) holding = true;
      else if (holding && top >= height - 1 && aligned) holding = false;
      root.style.scrollSnapType = holding ? "none" : "";
    };

    const onChange = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(apply);
    };

    apply();
    window.addEventListener("scroll", onChange, { passive: true });
    window.addEventListener("resize", onChange);
    query.addEventListener("change", onChange);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onChange);
      window.removeEventListener("resize", onChange);
      query.removeEventListener("change", onChange);
      root.style.scrollSnapType = "";
    };
  }, []);
}

function useReveal() {
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll("[data-reveal]"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      nodes.forEach((node) => node.classList.add("is-in"));
      return undefined;
    }
    const show = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("is-in");
        });
      },
      { threshold: 0 },
    );
    const hide = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) entry.target.classList.remove("is-in");
        });
      },
      { threshold: 0, rootMargin: "120px 0px 180px 0px" },
    );
    nodes.forEach((node) => {
      show.observe(node);
      hide.observe(node);
    });
    return () => {
      show.disconnect();
      hide.disconnect();
    };
  }, []);
}

const PREVIEW_LONG = 2400;
const READING_LONG = 5200;

function fitScale(width, height, longestCap) {
  const cssWidth = Math.min(window.innerWidth || 390, 1080);
  const pixels = cssWidth * Math.min(window.devicePixelRatio || 1, 2);
  let scale = pixels / width;
  const longest = Math.max(width, height) * scale;
  if (longest > longestCap) scale *= longestCap / longest;
  return Math.max(scale, 0.5);
}

function readingScale(width, height) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const view = Math.max(window.innerWidth || 390, window.innerHeight || 700);
  let scale = (view * dpr * 2.2) / width;
  const longest = Math.max(width, height) * scale;
  if (longest > READING_LONG) scale *= READING_LONG / longest;
  return Math.max(scale, 1);
}

function seamCut(canvas) {
  const context = canvas.getContext("2d");
  const { width, height } = canvas;
  const top = Math.floor(height * 0.46);
  const bottom = Math.ceil(height * 0.54);
  if (!context || bottom - top < 2 || width < 8) return null;
  const image = context.getImageData(0, top, width, bottom - top);
  const samples = 80;
  let best = 0;
  let cut = -1;
  for (let y = 0; y < image.height; y += 1) {
    let white = 0;
    for (let sample = 0; sample < samples; sample += 1) {
      const x = Math.min(width - 1, Math.floor(((sample + 0.5) * width) / samples));
      const index = (y * width + x) * 4;
      const lum = image.data[index] * 0.3 + image.data[index + 1] * 0.59 + image.data[index + 2] * 0.11;
      if (lum > 235) white += 1;
    }
    if (white > best) {
      best = white;
      cut = top + y;
    }
  }
  if (best / samples < 0.92 || cut < 8 || height - cut < 8) return null;
  return cut;
}

function cropCanvas(source, top, height) {
  const canvas = window.document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = height;
  canvas.getContext("2d").drawImage(source, 0, top, source.width, height, 0, 0, source.width, height);
  return canvas;
}

function canvasBlob(canvas, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

async function paintPage(page, pageNumber) {
  const base = page.getViewport({ scale: 1 });
  let scale = fitScale(base.width, base.height, PREVIEW_LONG);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const viewport = page.getViewport({ scale });
    const canvas = window.document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const canvasContext = canvas.getContext("2d");
    if (!canvasContext) {
      scale *= 0.6;
      continue;
    }
    await page.render({ canvasContext, viewport }).promise;
    const cut = seamCut(canvas);
    const pieces = cut
      ? [
        { canvas: cropCanvas(canvas, 0, cut), crop: { y: 0, height: cut / canvas.height } },
        { canvas: cropCanvas(canvas, cut, canvas.height - cut), crop: { y: cut / canvas.height, height: 1 - cut / canvas.height } },
      ]
      : [{ canvas, crop: { y: 0, height: 1 } }];
    if (cut) {
      canvas.width = 0;
      canvas.height = 0;
    }
    const sheets = [];
    let failed = false;
    for (const piece of pieces) {
      const kind = piece.canvas.width >= piece.canvas.height * 0.95 ? "spread" : "page";
      const blob = await canvasBlob(piece.canvas, 0.86);
      piece.canvas.width = 0;
      piece.canvas.height = 0;
      if (!blob) {
        failed = true;
        break;
      }
      sheets.push({
        src: URL.createObjectURL(blob),
        kind,
        pageNumber,
        crop: piece.crop,
      });
    }
    if (!failed && sheets.length) return sheets;
    sheets.forEach((sheet) => URL.revokeObjectURL(sheet.src));
    scale *= 0.6;
  }
  throw new Error("canvas");
}

async function paintReading(page, crop) {
  const base = page.getViewport({ scale: 1 });
  const cropWidth = base.width;
  const cropHeight = base.height * crop.height;
  let scale = readingScale(cropWidth, cropHeight);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const viewport = page.getViewport({ scale });
    const offsetY = Math.round(viewport.height * crop.y);
    const height = Math.max(1, Math.round(viewport.height * crop.height));
    const canvas = window.document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = height;
    const canvasContext = canvas.getContext("2d");
    if (!canvasContext) {
      scale *= 0.6;
      continue;
    }
    await page.render({
      canvasContext,
      viewport,
      transform: [1, 0, 0, 1, 0, -offsetY],
    }).promise;
    const blob = await canvasBlob(canvas, 0.92);
    canvas.width = 0;
    canvas.height = 0;
    if (blob) return URL.createObjectURL(blob);
    scale *= 0.6;
  }
  throw new Error("canvas");
}

let issueCache = null;
let issueDocument = null;
const readingCache = new Map();

function usePdfIssue() {
  const [state, setState] = useState(
    issueCache ? { ready: true, pages: issueCache } : { ready: false, pages: null },
  );

  useEffect(() => {
    if (issueCache) return undefined;
    let cancel = false;
    let documentTask;
    const urls = [];
    (async () => {
      try {
        const response = await fetch(pub("data/issue.pdf"));
        if (!response.ok) throw new Error("missing");
        const data = await response.arrayBuffer();
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        const workerModule = await import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(workerModule.default, window.location.href).href;
        if (cancel) return;
        documentTask = pdfjs.getDocument({
          data,
          isOffscreenCanvasSupported: false,
          isImageDecoderSupported: false,
        });
        const pdf = await documentTask.promise;
        if (cancel) return;
        issueDocument = pdf;
        const pages = [];
        for (let number = 1; number <= pdf.numPages; number += 1) {
          if (cancel) return;
          const page = await pdf.getPage(number);
          const sheets = await paintPage(page, number);
          sheets.forEach((sheet) => {
            urls.push(sheet.src);
            pages.push(sheet);
          });
          if (!cancel) setState({ ready: true, pages: pages.slice() });
        }
        if (!cancel) issueCache = pages.slice();
      } catch {
        if (!cancel) setState({ ready: true, pages: null });
      }
    })();
    return () => {
      cancel = true;
      if (!issueCache) {
        issueDocument = null;
        documentTask?.destroy();
        urls.forEach((url) => URL.revokeObjectURL(url));
      }
    };
  }, []);

  return state;
}

function SheetButton({ sheet, label, onZoom }) {
  return (
    <button className="pdf-zoom-hit" type="button" onClick={() => onZoom(sheet)} aria-label={label}>
      <img className="pdf-sheet" src={sheet.src} alt="" />
    </button>
  );
}

function PdfPaper({ pages, onZoom }) {
  const sheets = [];
  const loose = [];
  const flush = () => {
    if (!loose.length) return;
    const list = loose.length % 2 === 0 ? loose.splice(0) : [...loose.splice(0), null];
    for (let index = 0; index < list.length; index += 2) {
      sheets.push({ kind: "pair", pages: [list[index], list[index + 1]] });
    }
  };
  pages.forEach((sheet) => {
    if (sheet.kind === "spread") {
      flush();
      sheets.push(sheet);
      return;
    }
    loose.push(sheet);
  });
  flush();

  return sheets.map((sheet, spreadIndex) => (
    sheet.kind === "spread" ? (
      <div className="paper-spread" key={spreadIndex}>
        <article className="paper-page pdf-page pdf-spread">
          <SheetButton sheet={sheet} label="Увеличить разворот" onZoom={onZoom} />
        </article>
      </div>
    ) : (
      <div className="paper-spread" key={spreadIndex}>
        {sheet.pages.map((page, side) => {
          const folio = spreadIndex * 2 + side + 1;
          return (
            <article className="paper-page pdf-page" key={folio}>
              {page ? <SheetButton sheet={page} label="Увеличить страницу" onZoom={onZoom} /> : null}
              <p className={`paper-folio${side === 1 ? " paper-folio-right" : ""}`}>{folio}</p>
            </article>
          );
        })}
      </div>
    )
  ));
}

function Newspaper({ onClose }) {
  const stackRef = useRef(null);
  const zoomToken = useRef(0);
  const { ready, pages } = usePdfIssue();
  const [zoom, setZoom] = useState(null);
  const [zoomFactor, setZoomFactor] = useState(1.75);
  const [zoomPixels, setZoomPixels] = useState(0);

  async function openZoom(sheet) {
    const token = zoomToken.current + 1;
    zoomToken.current = token;
    const key = `${sheet.pageNumber}:${sheet.crop.y.toFixed(4)}:${sheet.crop.height.toFixed(4)}`;
    setZoomFactor(1.75);
    setZoomPixels(0);
    setZoom({ src: readingCache.get(key) || sheet.src, reading: readingCache.has(key) });
    if (readingCache.has(key) || !issueDocument) return;
    try {
      const page = await issueDocument.getPage(sheet.pageNumber);
      const src = await paintReading(page, sheet.crop);
      readingCache.set(key, src);
      if (zoomToken.current === token) setZoom({ src, reading: true });
    } catch {
      if (zoomToken.current === token) setZoom((current) => current);
    }
  }

  function closeZoom() {
    zoomToken.current += 1;
    setZoom(null);
  }

  useEffect(() => {
    if (!zoom) return undefined;
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      event.preventDefault();
      closeZoom();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [zoom]);

  useLayoutEffect(() => {
    const stack = stackRef.current;
    if (!stack) return undefined;
    const pages = () => [...stack.querySelectorAll(".paper-page")];
    const equalize = () => {
      const nodes = pages();
      nodes.forEach((page) => {
        page.style.minHeight = "";
      });
      if (window.matchMedia("(max-width: 760px)").matches) return;
      const tallest = nodes.reduce((max, page) => Math.max(max, page.getBoundingClientRect().height), 0);
      const height = `${Math.ceil(tallest)}px`;
      nodes.forEach((page) => {
        page.style.minHeight = height;
      });
    };

    equalize();
    const images = [...stack.querySelectorAll("img")];
    images.forEach((image) => image.addEventListener("load", equalize));
    images.forEach((image) => image.addEventListener("error", equalize));
    window.addEventListener("resize", equalize);
    document.fonts?.ready.then(equalize);
    return () => {
      images.forEach((image) => image.removeEventListener("load", equalize));
      images.forEach((image) => image.removeEventListener("error", equalize));
      window.removeEventListener("resize", equalize);
    };
  }, [ready, pages]);

  const zoomWidth = Math.round(Math.max(280, (typeof window !== "undefined" ? window.innerWidth : 390) - 32) * zoomFactor);

  return (
    <div className="paper-view" role="dialog" aria-modal="true" aria-label="Наша газета">
      {!zoom && <p className="paper-hint">Нажмите на разворот, чтобы читать</p>}
      <button className="paper-close" type="button" onClick={onClose}>
        Закрыть
      </button>
      {!ready && (
        <div className="paper-loader" role="status" aria-live="polite">
          <div className="paper-loader-book" aria-hidden="true">
            <span className="paper-loader-leaf" />
          </div>
          <p>Открываем выпуск</p>
        </div>
      )}
      <div className="paper-scroll" onClick={onClose}>
        <div className="paper-stack" ref={stackRef} onClick={(event) => event.stopPropagation()}>
        {ready && pages?.length ? <PdfPaper pages={pages} onZoom={openZoom} /> : ready && (
          <div className="paper-spread">
            <article className="paper-page paper-notice">
              <p>Ведутся технические работы.</p>
              <p>Приносим наши извинения.</p>
            </article>
          </div>
        )}
        </div>
      </div>
      {zoom && (
        <div className="paper-zoom" role="dialog" aria-label="Увеличенный разворот">
          <div className="paper-zoom-bar">
            <button className="paper-close paper-zoom-back" type="button" onClick={closeZoom}>
              К выпуску
            </button>
            <div className="paper-zoom-tools">
              <button className="paper-close" type="button" onClick={() => setZoomFactor((value) => Math.max(1, Math.round((value - 0.25) * 100) / 100))} aria-label="Меньше">
                −
              </button>
              <button className="paper-close" type="button" onClick={() => setZoomFactor((value) => Math.min(3, Math.round((value + 0.25) * 100) / 100))} aria-label="Больше">
                +
              </button>
              <button className="paper-close" type="button" onClick={onClose}>
                Закрыть
              </button>
            </div>
          </div>
          <div className="paper-zoom-scroll">
            <img
              src={zoom.src}
              alt=""
              style={{ width: `${zoomPixels ? Math.min(zoomWidth, zoomPixels) : zoomWidth}px` }}
              onLoad={(event) => setZoomPixels(event.currentTarget.naturalWidth)}
            />
            {!zoom.reading && <p className="paper-zoom-status">Делаем чётче</p>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [menu, setMenu] = useState(false);
  const [paper, setPaper] = useState(false);
  const [formState, setFormState] = useState("idle");
  const openedRef = useRef(Date.now());
  const tokenRef = useRef("");
  useReveal();
  useFooterScroll();

  useEffect(() => {
    let cancel = false;
    requestToken()
      .then((token) => {
        if (!cancel) tokenRef.current = token;
      })
      .catch(() => {});
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = menu || paper ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menu, paper]);

  useEffect(() => {
    if (!paper) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setPaper(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paper]);

  const closeMenu = () => setMenu(false);

  async function onSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = form.name.value.trim();
    const contact = form.contact.value.trim();
    const message = form.message.value.trim();
    const kind = form.kind.value;
    const fax = form.fax.value.trim();
    if (!NOTE_KINDS.some((item) => item.id === kind) || !name || !message) {
      if (!name) form.name.value = "";
      if (!message) form.message.value = "";
      form.reportValidity();
      return;
    }
    if (fax) {
      form.reset();
      setFormState("sent");
      return;
    }
    if (Date.now() - openedRef.current < MIN_NOTE_AGE_MS) {
      setFormState("wait");
      return;
    }
    setFormState("sending");
    try {
      let token = tokenRef.current;
      if (!token) {
        try {
          token = await requestToken();
          tokenRef.current = token;
        } catch {
          token = "";
        }
      }
      await sendNote(name, contact, message, kind, fax, token);
      form.reset();
      setFormState("sent");
    } catch (error) {
      if (error?.reason === "soon") {
        setFormState("wait");
      } else if (error?.reason === "rate") {
        setFormState("limited");
      } else if (error?.reason === "device") {
        setFormState("device");
      } else {
        tokenRef.current = "";
        requestToken()
          .then((token) => {
            tokenRef.current = token;
          })
          .catch(() => {});
        setFormState("error");
      }
    }
  }

  return (
    <>
      {paper && <Newspaper onClose={() => setPaper(false)} />}
      <section className="screen hero" id="top">
        <div
          className="hero-photo"
          style={{ backgroundImage: `url(${heroBg})` }}
          aria-hidden="true"
        />
        <header className="header">
          <div className="header-inner" data-reveal>
            <a className="brand" href="#top" onClick={closeMenu}>
              <CrossMark className="brand-cross" />
              <span>се стою у двери и стучу...</span>
            </a>
            <button
              className={`menu-toggle${menu ? " is-open" : ""}`}
              type="button"
              aria-expanded={menu}
              aria-label={menu ? "Закрыть меню" : "Открыть меню"}
              onClick={() => setMenu((open) => !open)}
            >
              <span />
              <span />
              <span />
            </button>
            <nav className={`nav${menu ? " is-open" : ""}`}>
              <button
                className="nav-paper"
                type="button"
                onClick={() => {
                  closeMenu();
                  setPaper(true);
                }}
              >
                Наша газета
              </button>
              <a href="#visit" onClick={closeMenu}>
                Богослужения
              </a>
              <a href="#about" onClick={closeMenu}>
                Певческая группа
              </a>
              <a href="#contacts" onClick={closeMenu}>
                Контакты
              </a>
            </nav>
            <ShareButton onBeforeShare={closeMenu} />
          </div>
        </header>

        <div className="hero-stage">
          <div className="hero-left" data-reveal>
            <p className="hero-kicker">
              {copy.heroKicker[0]}
              <br />
              {copy.heroKicker[1]}
            </p>
            <h1>
              {copy.heroTitle.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h1>
          </div>
          <div className="hero-gap" aria-hidden="true" />
          <p className="hero-call" data-reveal>
            {copy.heroCall[0]}
            <br />
            {copy.heroCall[1]}
            <br />
            {copy.heroCall[2]}
          </p>
        </div>
        <Ornament />
      </section>

      <section className="links" aria-label="Ссылки">
        <div className="links-row" data-reveal>
          {LINKS.map((item) => (
            <a
              className="link-item"
              key={item.label}
              href={item.href}
              {...(item.href.startsWith("http")
                ? { target: "_blank", rel: "noreferrer" }
                : {})}
            >
              <span className={`link-badge link-badge-${item.id}`}>
                <img src={item.icon} alt="" />
              </span>
              <span className="link-text">
                <span className="link-label">{item.label}</span>
                <span className="link-arrow" aria-hidden="true" />
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className={`screen about${GALLERY.length ? " has-gallery" : ""}`} id="about">
        <div className="about-story">
          <div
            className="about-bg"
            style={{ backgroundImage: `url(${aboutBg})` }}
            aria-hidden="true"
          />
        </div>
        {GALLERY.length > 0 && (
          <div className="about-gallery-wrap" data-reveal>
            <AboutCarousel photos={GALLERY} />
          </div>
        )}
        <div className="about-copy" data-reveal>
          <p className="kicker">{copy.aboutKicker}</p>
          {copy.about.map((paragraph) => (
            <p className="about-lead" key={paragraph}>
              {paragraph}
            </p>
          ))}
        </div>
      </section>

      <section className="screen inside" id="inside">
        <div
          className="inside-bg"
          style={{ backgroundImage: `url(${pub("pastor-bg.jpg")})` }}
          aria-hidden="true"
        />
        <div className="wrap inside-layout" data-reveal>
          <p className="kicker center">{copy.insideKicker}</p>
          <h2>
            {copy.insideTitle.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </h2>
          <div className="inside-grid">
            {INSIDE.map((item) => (
              <article key={item.title}>
                <div className="inside-icon">
                  <img src={item.icon} alt="" />
                </div>
                <p className="inside-kicker">{item.kicker}</p>
                <h3>{item.title}</h3>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="screen pastor" id="pastor">
        <div
          className="pastor-photo"
          data-reveal="photo"
          role="img"
          aria-label={copy.pastorAria}
          style={{ backgroundImage: `url(${pastorPhoto})` }}
        />
        <div className="pastor-body" data-reveal>
          <p className="kicker">{copy.pastorKicker}</p>
          <h2>{copy.pastorName}</h2>
          <p className="role">{copy.pastorRole}</p>
          {copy.pastor.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <blockquote>
            <CrossMark className="quote-cross" />
            <div>
              <p>
                {copy.pastorVerse.lines[0]}
                <br />
                {copy.pastorVerse.lines[1]}
              </p>
              <cite>{copy.pastorVerse.cite}</cite>
            </div>
          </blockquote>
        </div>
      </section>

      <section className="screen visit" id="visit">
        <div className="wrap visit-layout" data-reveal>
          <p className="kicker">{copy.visitKicker}</p>
          <h2>{copy.visitTitle}</h2>
          <ol>
            {VISIT.map((step, index) => (
              <li key={step.title}>
                <span>{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
          <figure className="visit-verse">
            <blockquote className="visit-verse-text">{VERSE.text}</blockquote>
            <figcaption className="visit-verse-ref">— {VERSE.reference}</figcaption>
          </figure>
        </div>
      </section>

      <section className="screen contacts" id="contacts">
        <div
          className="contacts-bg"
          style={{ backgroundImage: `url(${svetBg})` }}
          aria-hidden="true"
        />
        <div className="wrap contacts-grid" data-reveal>
          <p className="kicker">{copy.contactsKicker}</p>
          <h2>
            {copy.contactsTitle[0]}
            <br />
            {copy.contactsTitle[1]}
            <span className="contacts-time">{copy.contactsTime}</span>
          </h2>
          <div className="contact-blocks">
            <div className="contact-block">
              <p className="contact-label">{copy.addressLabel}</p>
              <p>
                {copy.addressLines[0]}
                <br />
                {copy.addressLines[1]}
              </p>
            </div>
            <div className="contact-block">
              <p className="contact-label">{copy.emailLabel}</p>
              <p>
                <a href={`mailto:${copy.email}`}>{copy.email}</a>
              </p>
            </div>
            <div className="contact-block">
              <p className="contact-label">{copy.hoursLabel}</p>
              <p>{copy.hours}</p>
            </div>
            <a
              className="gold-button map-button"
              href={MAP_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              {copy.mapLabel}
            </a>
          </div>
          <form className="card" id="write" onSubmit={onSubmit}>
            <h2>Написать в храм</h2>
            {formState === "sent" ? (
              <div className="form-success" role="status">
                <CrossMark className="form-success-cross" />
                <p>Ваше сообщение отправлено</p>
              </div>
            ) : (
              <>
                <label>
                  <span className="sr">Вид сообщения</span>
                  <select name="kind" defaultValue="" required>
                    <option value="" disabled>
                      Вид сообщения
                    </option>
                    {NOTE_KINDS.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="sr">Ваше имя</span>
                  <input
                    name="name"
                    placeholder="Ваше имя"
                    autoComplete="name"
                    maxLength={200}
                    required
                  />
                </label>
                <label>
                  <span className="sr">Ваш телефон или почта (по желанию)</span>
                  <input
                    name="contact"
                    placeholder="Ваш телефон или почта (по желанию)"
                    autoComplete="off"
                    maxLength={200}
                  />
                </label>
                <label>
                  <span className="sr">Ваше сообщение или записка</span>
                  <textarea
                    name="message"
                    placeholder="Ваше сообщение или записка"
                    rows={4}
                    maxLength={5000}
                    required
                  />
                </label>
                <label className="hp-field" aria-hidden="true">
                  <span>Факс</span>
                  <input name="fax" tabIndex={-1} autoComplete="off" defaultValue="" />
                </label>
                <div className="form-actions">
                  <button className="gold-button" type="submit" disabled={formState === "sending"}>
                    {formState === "sending" ? "Отправляем…" : "Отправить"}
                  </button>
                  {formState === "wait" && (
                    <p className="form-note is-error">
                      Подождите несколько секунд и отправьте ещё раз.
                    </p>
                  )}
                  {formState === "limited" && (
                    <p className="form-note is-error">
                      Сейчас много сообщений. Напишите чуть позже.
                    </p>
                  )}
                  {formState === "device" && (
                    <p className="form-note is-error">
                      С этого устройства уже отправлено несколько сообщений сегодня.
                      Напишите завтра или на почту храма.
                    </p>
                  )}
                  {formState === "error" && (
                    <p className="form-note is-error">
                      Не удалось отправить. Попробуйте ещё раз.
                    </p>
                  )}
                </div>
              </>
            )}
          </form>
        </div>
      </section>

      <footer className="screen footer">
        <Ornament />
        <div className="wrap footer-main" data-reveal>
          <div className="footer-grid">
            <div>
              <p className="footer-brand">
                <span className="light">{copy.heroTitle[0]}</span>{" "}
                <span>{copy.heroTitle[1]}</span>
              </p>
              <p className="footer-brand second">{copy.heroTitle[2]}</p>
            </div>
            <div>
              <h2>{copy.servicesTitle}</h2>
              <ul>
                {copy.services.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h2>{copy.parishTitle}</h2>
              <ul>
                {copy.parish.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h2>{copy.contactsKicker}</h2>
              <ul>
                <li>
                  {copy.footerAddress[0]}
                  <br />
                  {copy.footerAddress[1]}
                </li>
                <li>
                  <a href={`mailto:${copy.email}`}>{copy.email}</a>
                </li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <p>© {new Date().getFullYear()} {copy.footerName}</p>
            <p className="motto">{copy.footerMotto}</p>
          </div>
        </div>
      </footer>
    </>
  );
}
