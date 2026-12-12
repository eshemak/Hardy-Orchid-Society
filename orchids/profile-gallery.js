(() => {
  let observer;
  function sizeIntro() {
    observer?.disconnect();
    const content = document.querySelector(".orchid-profile-intro .intro-panel__content");
    const image = document.querySelector(".orchid-profile-intro .intro-panel__image");
    if (!content || !image) return;
    const resize = () => { image.style.height = `${content.getBoundingClientRect().height}px`; };
    observer = new ResizeObserver(resize);
    observer.observe(content);
    resize();
  }
  sizeIntro();
  document.addEventListener("identification-content-updated", sizeIntro);

  const lightbox = document.getElementById("lightbox");
  const image = document.getElementById("lb-img");
  const caption = document.getElementById("lb-caption");
  const closeButton = document.getElementById("lb-close");
  const previousButton = document.getElementById("lb-prev");
  const nextButton = document.getElementById("lb-next");
  let items = [];
  let currentIndex = 0;
  let returnFocusTo = null;

  function show(index) {
    if (!items.length) return;
    currentIndex = (index + items.length) % items.length;
    const item = items[currentIndex];
    image.src = item.getAttribute("href");
    image.alt = item.dataset.caption || "";
    caption.replaceChildren(document.createTextNode(item.dataset.caption || ""));
    if (item.dataset.credit) {
      caption.append(document.createElement("br"));
      const credit = document.createElement("span");
      credit.className = "credit";
      credit.textContent = item.dataset.credit;
      caption.append(credit);
    }
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  function hide() {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    image.removeAttribute("src");
    if (returnFocusTo?.isConnected) returnFocusTo.focus();
  }
  document.addEventListener("click", (event) => {
    const link = event.target.closest("#gallery a[data-index]");
    if (!link || event.defaultPrevented) return;
    event.preventDefault();
    items = Array.from(document.querySelectorAll("#gallery a[data-index]"));
    returnFocusTo = link;
    show(items.indexOf(link));
    closeButton.focus();
  });
  closeButton.addEventListener("click", hide);
  previousButton.addEventListener("click", () => show(currentIndex - 1));
  nextButton.addEventListener("click", () => show(currentIndex + 1));
  lightbox.addEventListener("click", (event) => { if (event.target === lightbox) hide(); });
  document.addEventListener("keydown", (event) => {
    if (!lightbox.classList.contains("open")) return;
    if (event.key === "Escape") hide();
    if (event.key === "ArrowLeft") show(currentIndex - 1);
    if (event.key === "ArrowRight") show(currentIndex + 1);
    if (event.key === "Tab") {
      const firstButton = closeButton;
      const lastButton = nextButton;
      if (event.shiftKey && document.activeElement === firstButton) {
        event.preventDefault();
        lastButton.focus();
      } else if (!event.shiftKey && document.activeElement === lastButton) {
        event.preventDefault();
        firstButton.focus();
      }
    }
  });
})();
