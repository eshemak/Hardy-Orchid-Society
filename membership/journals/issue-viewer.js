import * as pdfjs from "./pdfjs/legacy/build/pdf.min.mjs";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("./pdfjs/legacy/build/pdf.worker.min.mjs", import.meta.url).href;

const reader = document.getElementById("issue-reader");
const status = document.getElementById("reader-status");
const controls = document.getElementById("reader-controls");
const container = document.getElementById("page-container");
const canvas = document.getElementById("page-canvas");
const pageInput = document.getElementById("page-number");
const pageCount = document.getElementById("page-count");
const previous = document.getElementById("previous-page");
const next = document.getElementById("next-page");
const zoomIn = document.getElementById("zoom-in");
const zoomOut = document.getElementById("zoom-out");
let documentPdf;
let currentPage = 1;
let zoom = 1;
let renderTask;
let renderId = 0;

function requestedPage() {
  const hash = /^#page-(\d+)$/.exec(window.location.hash);
  return hash ? hash[1] : new URLSearchParams(window.location.search).get("page");
}

function updateControls() {
  pageInput.value = currentPage;
  previous.disabled = currentPage === 1;
  next.disabled = currentPage === documentPdf.numPages;
  zoomOut.disabled = zoom <= 1;
  zoomIn.disabled = zoom >= 2.5;
}

async function renderPage() {
  const id = ++renderId;
  const previousTask = renderTask;
  if (previousTask) previousTask.cancel();
  updateControls();
  status.textContent = `Loading page ${currentPage} of ${documentPdf.numPages}…`;
  try {
    if (previousTask) {
      try {
        await previousTask.promise;
      } catch (error) {
        if (error.name !== "RenderingCancelledException") throw error;
      }
    }
    if (id !== renderId) return;
    if (renderTask === previousTask) renderTask = null;
    const page = await documentPdf.getPage(currentPage);
    if (id !== renderId) return;
    const original = page.getViewport({ scale: 1 });
    const scale = (container.clientWidth / original.width) * zoom;
    const viewport = page.getViewport({ scale });
    const pixelScale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(16000000 / (viewport.width * viewport.height)));
    canvas.width = Math.ceil(viewport.width * pixelScale);
    canvas.height = Math.ceil(viewport.height * pixelScale);
    canvas.style.width = `${viewport.width}px`;
    canvas.style.height = `${viewport.height}px`;
    canvas.setAttribute("aria-label", `Page ${currentPage} of ${documentPdf.numPages}`);
    renderTask = page.render({
      canvasContext: canvas.getContext("2d"),
      viewport,
      transform: [pixelScale, 0, 0, pixelScale, 0, 0]
    });
    await renderTask.promise;
    if (id !== renderId) return;
    renderTask = null;
    status.textContent = `Page ${currentPage} of ${documentPdf.numPages}.`;
  } catch (error) {
    if (id !== renderId) return;
    renderTask = null;
    console.error("Could not display the journal page:", error);
    status.textContent = "This page could not be displayed. Please try again or download the PDF.";
  }
}

function goToPage(page) {
  if (!Number.isInteger(page) || page < 1 || page > documentPdf.numPages) {
    status.textContent = `Choose a page from 1 to ${documentPdf.numPages}.`;
    pageInput.value = currentPage;
    return;
  }
  currentPage = page;
  history.replaceState(null, "", `#page-${page}`);
  renderPage();
}

try {
  documentPdf = await pdfjs.getDocument({
    url: reader.dataset.pdf,
    isEvalSupported: false,
    cMapUrl: new URL("./pdfjs/cmaps/", import.meta.url).href,
    cMapPacked: true,
    standardFontDataUrl: new URL("./pdfjs/standard_fonts/", import.meta.url).href
  }).promise;
  pageInput.max = documentPdf.numPages;
  pageCount.textContent = `of ${documentPdf.numPages}`;
  const page = requestedPage();
  let invalidPage = false;
  if (page !== null && /^[1-9]\d*$/.test(page) && Number(page) <= documentPdf.numPages) {
    currentPage = Number(page);
  } else if (page !== null) {
    invalidPage = true;
  }
  controls.hidden = false;
  previous.addEventListener("click", () => goToPage(currentPage - 1));
  next.addEventListener("click", () => goToPage(currentPage + 1));
  document.getElementById("page-form").addEventListener("submit", (event) => {
    event.preventDefault();
    goToPage(Number(pageInput.value));
  });
  zoomIn.addEventListener("click", () => {
    zoom = Math.min(2.5, zoom + 0.25);
    renderPage();
  });
  zoomOut.addEventListener("click", () => {
    zoom = Math.max(1, zoom - 0.25);
    renderPage();
  });
  window.addEventListener("hashchange", () => {
    const page = requestedPage();
    if (page !== null && /^[1-9]\d*$/.test(page)) goToPage(Number(page));
  });
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(renderPage, 150);
  });
  await renderPage();
  if (invalidPage && status.textContent === `Page 1 of ${documentPdf.numPages}.`) {
    status.textContent = `Page not found. Showing page 1 of ${documentPdf.numPages}.`;
  }
} catch (error) {
  console.error("Could not load the journal PDF:", error);
  status.textContent = "The issue could not be displayed. Please try again or download the PDF.";
}
