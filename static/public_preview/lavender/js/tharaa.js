(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    $$ = (s) => Array.from(document.querySelectorAll(s));
  const viewport = matchMedia("(max-width: 700px)");
  let device = viewport.matches ? "mobile" : "desktop";
  let manual = false;
  function preview() {
    $$("[data-device]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.device === device)),
    );
    const frame = $(".preview-device");
    frame.dataset.deviceView = device;
    const source = frame.querySelector("[data-mobile-source]");
    source.media = manual ? (device === "mobile" ? "all" : "not all") : "(max-width: 700px)";
    const image = frame.querySelector("img");
    image.alt = device === "mobile" ? "لقطة متجر ثراء التجريبي على الهاتف" : "لقطة متجر ثراء التجريبي على الكمبيوتر";
    frame.scrollTo({ top: 0, behavior: "instant" });
  }
  $$("[data-device]").forEach((b) =>
    b.addEventListener("click", () => {
      manual = true;
      device = b.dataset.device;
      preview();
    }),
  );
  viewport.addEventListener("change", () => {
    if (!manual) {
      device = viewport.matches ? "mobile" : "desktop";
      preview();
    }
  });
  const galleryCards = $$(".component-card"),
    groupButtons = $$("[data-kind-filter]"),
    moreButton = $("#gallery-more"),
    dialog = $(".component-dialog");
  let group = "الكل",
    expanded = false,
    lastCard = null;
  function renderGallery() {
    const matching = galleryCards.filter(
      (c) => group === "الكل" || c.dataset.group === group,
    );
    const cap = group === "الكل" && !expanded ? 9 : matching.length;
    galleryCards.forEach(
      (c) => (c.hidden = !matching.slice(0, cap).includes(c)),
    );
    groupButtons.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.kindFilter === group)),
    );
    $("#gallery-status").textContent =
      "عرض " +
      Math.min(cap, matching.length) +
      " من " +
      matching.length +
      " مكوّنًا توضيحيًا";
    moreButton.hidden = group !== "الكل" || expanded;
    moreButton.textContent = "عرض جميع المكونات (" + galleryCards.length + ")";
  }
  groupButtons.forEach((b) =>
    b.addEventListener("click", () => {
      group = b.dataset.kindFilter;
      expanded = false;
      renderGallery();
    }),
  );
  moreButton.addEventListener("click", () => {
    expanded = true;
    renderGallery();
    galleryCards[9]?.focus({ preventScroll: true });
  });
  galleryCards.forEach((c) =>
    c.addEventListener("click", () => {
      lastCard = c;
      $("#component-dialog-image").src = c.querySelector("img").src;
      $("#component-dialog-image").alt =
        "تصور لمكوّن " + c.querySelector("strong").textContent;
      $("#component-dialog-title").textContent =
        c.querySelector("strong").textContent;
      $("#component-dialog-description").textContent = c.querySelector(
        ".component-text > span",
      ).textContent;
      dialog.showModal();
      $(".component-close").focus();
    }),
  );
  $(".component-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        dialog.close();
    }
  });
  dialog.addEventListener("close", () =>
    lastCard?.focus({ preventScroll: true }),
  );
  renderGallery();
  preview();
})();
