import * as pdfjs from "./pdfjs/legacy/build/pdf.min.mjs";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("./pdfjs/legacy/build/pdf.worker.min.mjs", import.meta.url).href;

const reader = document.getElementById("issue-reader");
const status = document.getElementById("reader-status");
const controls = document.getElementById("reader-controls");
const container = document.getElementById("page-container");
const pageList = document.getElementById("page-list");
const pageInput = document.getElementById("page-number");
const pageCount = document.getElementById("page-count");
const previous = document.getElementById("previous-page");
const next = document.getElementById("next-page");
const zoomIn = document.getElementById("zoom-in");
const zoomOut = document.getElementById("zoom-out");
const pages = [];
let documentPdf;
let currentPage = 1;
let zoom = 1;
let observer;

function requestedPage() {
  const hash = /^#page-(\d+)$/.exec(window.location.hash);
  return hash ? hash[1] : new URLSearchParams(window.location.search).get("page");
}

function updateControls() {
  if (document.activeElement !== pageInput) pageInput.value = currentPage;
  previous.disabled = currentPage === 1;
  next.disabled = currentPage === documentPdf.numPages;
  zoomOut.disabled = zoom <= 1;
  zoomIn.disabled = zoom >= 2.5;
}

function releasePage(state) {
  state.version++;
  if (state.task) state.task.cancel();
  state.task = null;
  if (state.canvas) state.canvas.remove();
  state.canvas = null;
}

async function renderPage(state) {
  if (state.canvas || state.failed) return;
  const version = ++state.version;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", `Page ${state.number} of ${documentPdf.numPages}`);
  state.canvas = canvas;
  state.element.append(canvas);
  try {
    const base = state.page.getViewport({ scale: 1 });
    const viewport = state.page.getViewport({ scale: state.element.clientWidth / base.width });
    const pixelScale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(16000000 / (viewport.width * viewport.height)));
    canvas.width = Math.ceil(viewport.width * pixelScale);
    canvas.height = Math.ceil(viewport.height * pixelScale);
    const task = state.page.render({
      canvasContext: canvas.getContext("2d"),
      viewport,
      transform: [pixelScale, 0, 0, pixelScale, 0, 0]
    });
    state.task = task;
    await task.promise;
    if (version === state.version) state.task = null;
  } catch (error) {
    if (version !== state.version) return;
    state.task = null;
    state.canvas = null;
    canvas.remove();
    state.failed = true;
    console.error(`Could not display page ${state.number}:`, error);
    status.textContent = `Page ${state.number} could not be displayed.`;
    const message = document.createElement("div");
    message.className = "pdf-page-error";
    message.textContent = `Page ${state.number} could not be displayed. `;
    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "Retry";
    retry.addEventListener("click", () => {
      state.failed = false;
      message.remove();
      renderPage(state);
    });
    message.append(retry);
    state.element.append(message);
  } finally {
    if (version !== state.version) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
}

function refreshVisiblePages() {
  const bounds = container.getBoundingClientRect();
  for (const state of pages) {
    const rect = state.element.getBoundingClientRect();
    if (rect.bottom >= bounds.top - 500 && rect.top <= bounds.bottom + 500) {
      renderPage(state);
    } else {
      releasePage(state);
    }
  }
}

function updateVisiblePage() {
  const bounds = container.getBoundingClientRect();
  const position = bounds.top + Math.min(bounds.height * 0.2, 100);
  let visible = pages[0];
  for (const state of pages) {
    if (state.element.getBoundingClientRect().top <= position) visible = state;
    else break;
  }
  if (container.scrollHeight - container.clientHeight - container.scrollTop <= 2) {
    visible = pages[pages.length - 1];
  }
  if (visible.number !== currentPage) {
    currentPage = visible.number;
    history.replaceState(null, "", `#page-${currentPage}`);
  }
  updateControls();
  status.textContent = `Page ${currentPage} of ${documentPdf.numPages}.`;
  if (!observer) refreshVisiblePages();
}

function goToPage(page) {
  if (!Number.isInteger(page) || page < 1 || page > documentPdf.numPages) {
    status.textContent = `Choose a page from 1 to ${documentPdf.numPages}.`;
    pageInput.value = currentPage;
    return;
  }
  currentPage = page;
  const target = pages[page - 1].element;
  container.scrollTop += target.getBoundingClientRect().top - container.getBoundingClientRect().top - 1;
  history.replaceState(null, "", `#page-${page}`);
  updateControls();
  status.textContent = `Page ${page} of ${documentPdf.numPages}.`;
  if (!observer) refreshVisiblePages();
}

function refreshRendering() {
  if (observer) observer.disconnect();
  for (const state of pages) releasePage(state);
  pageList.style.width = `${zoom * 100}%`;
  if (observer) for (const state of pages) observer.observe(state.element);
  goToPage(currentPage);
}

if (!pageList && document.getElementById("page-canvas")) {
  const updatedUrl = new URL(window.location.href);
  if (updatedUrl.searchParams.get("reader") === "2") {
    status.textContent = "The reader could not be updated. Please refresh the page or download the PDF.";
  } else {
    updatedUrl.searchParams.set("reader", "2");
    window.location.replace(updatedUrl.href);
  }
} else try {
  documentPdf = await pdfjs.getDocument({
    url: reader.dataset.pdf,
    isEvalSupported: false,
    cMapUrl: new URL("./pdfjs/cmaps/", import.meta.url).href,
    cMapPacked: true,
    standardFontDataUrl: new URL("./pdfjs/standard_fonts/", import.meta.url).href
  }).promise;
  const pdfPages = await Promise.all(
    Array.from({ length: documentPdf.numPages }, (_, index) => documentPdf.getPage(index + 1))
  );
  pdfPages.forEach((page, index) => {
    const element = document.createElement("div");
    const base = page.getViewport({ scale: 1 });
    element.className = "pdf-page";
    element.id = `page-${index + 1}`;
    element.style.aspectRatio = `${base.width} / ${base.height}`;
    pageList.append(element);
    pages.push({ page, element, number: index + 1, canvas: null, task: null, version: 0, failed: false });
  });
  pageInput.max = documentPdf.numPages;
  pageCount.textContent = `of ${documentPdf.numPages}`;
  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const state = pages[Number(entry.target.id.slice(5)) - 1];
        if (entry.isIntersecting) renderPage(state);
        else releasePage(state);
      }
    }, { root: container, rootMargin: "500px" });
    for (const state of pages) observer.observe(state.element);
  }
  controls.hidden = false;
  container.addEventListener("scroll", updateVisiblePage, { passive: true });
  previous.addEventListener("click", () => goToPage(currentPage - 1));
  next.addEventListener("click", () => goToPage(currentPage + 1));
  document.getElementById("page-form").addEventListener("submit", (event) => {
    event.preventDefault();
    goToPage(Number(pageInput.value));
  });
  zoomIn.addEventListener("click", () => {
    zoom = Math.min(2.5, zoom + 0.25);
    refreshRendering();
  });
  zoomOut.addEventListener("click", () => {
    zoom = Math.max(1, zoom - 0.25);
    refreshRendering();
  });
  window.addEventListener("hashchange", () => {
    const page = requestedPage();
    if (page !== null && /^[1-9]\d*$/.test(page)) goToPage(Number(page));
  });
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(refreshRendering, 150);
  });
  const page = requestedPage();
  if (page !== null && /^[1-9]\d*$/.test(page) && Number(page) <= documentPdf.numPages) {
    goToPage(Number(page));
  } else {
    goToPage(1);
    if (page !== null) status.textContent = `Page not found. Showing page 1 of ${documentPdf.numPages}.`;
  }
} catch (error) {
  console.error("Could not load the journal PDF:", error);
  status.textContent = "The issue could not be displayed. Please try again or download the PDF.";
}
