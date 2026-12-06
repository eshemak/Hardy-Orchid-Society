    const introContent = document.querySelector(".orchid-profile-intro .intro-panel__content");
    const introImage = document.querySelector(".orchid-profile-intro .intro-panel__image");
    if (introContent && introImage) {
      const matchIntroImageHeight = () => {
        introImage.style.height = `${introContent.getBoundingClientRect().height}px`;
      };
      new ResizeObserver(matchIntroImageHeight).observe(introContent);
      matchIntroImageHeight();
    }

    (() => {
      const links = Array.from(document.querySelectorAll("#gallery a[data-index]"));
      const items = links.map((link) => ({
        src: link.getAttribute("href"),
        caption: link.dataset.caption || "",
        credit: link.dataset.credit || ""
      }));
      const lightbox = document.getElementById("lightbox");
      const image = document.getElementById("lb-img");
      const caption = document.getElementById("lb-caption");
      const closeButton = document.getElementById("lb-close");
      const previousButton = document.getElementById("lb-prev");
      const nextButton = document.getElementById("lb-next");
      let currentIndex = 0;
      let returnFocusTo = null;

      function show(index) {
        currentIndex = (index + items.length) % items.length;
        const item = items[currentIndex];
        image.src = item.src;
        image.alt = item.caption;
        caption.replaceChildren(document.createTextNode(item.caption));
        if (item.credit) {
          caption.append(document.createElement("br"));
          const credit = document.createElement("span");
          credit.className = "credit";
          credit.textContent = item.credit;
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
        if (returnFocusTo) returnFocusTo.focus();
      }

      links.forEach((link) => {
        link.addEventListener("click", (event) => {
          event.preventDefault();
          returnFocusTo = link;
          show(Number(link.dataset.index));
          closeButton.focus();
        });
      });

      closeButton.addEventListener("click", hide);
      previousButton.addEventListener("click", () => show(currentIndex - 1));
      nextButton.addEventListener("click", () => show(currentIndex + 1));

      lightbox.addEventListener("click", (event) => {
        if (event.target === lightbox) hide();
      });

      document.addEventListener("keydown", (event) => {
        if (!lightbox.classList.contains("open")) return;
        if (event.key === "Escape") hide();
        if (event.key === "ArrowLeft") show(currentIndex - 1);
        if (event.key === "ArrowRight") show(currentIndex + 1);
        if (event.key === "Tab") {
          const buttons = [closeButton, previousButton, nextButton];
          const firstButton = buttons[0];
          const lastButton = buttons[buttons.length - 1];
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
