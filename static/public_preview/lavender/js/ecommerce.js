(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    $$ = (s) => Array.from(document.querySelectorAll(s)),
    reduce = matchMedia("(prefers-reduced-motion:reduce)");
  const rail = $("#service-rail"),
    cards = $$(".service-card"),
    prev = $("#prev"),
    next = $("#next");
  const summaries = {
    new: "ابدأ بتحديد هوية متجرك وتنظيم المنتجات ومسار التسوق.",
    existing:
      "راجع واجهتك الحالية واختر التخصيص أو إعادة التصميم أو الدعم حسب احتياجك.",
    improve: "ركز على صفحة المنتج وتجربة الشراء والفرص التي تكشفها البيانات.",
  };
  let stage = "new";
  const shown = () => cards.filter((x) => !x.hidden);
  function setStage(k) {
    stage = k;
    $$("[data-stage-pick]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.stagePick === k)),
    );
    $("#stage-summary").textContent = summaries[k];
  }
  $$("[data-stage-pick]").forEach(
    (b) => (b.onclick = () => setStage(b.dataset.stagePick)),
  );
  function applyFilter(k) {
    cards.forEach((c) => (c.hidden = !!k && c.dataset.stage !== k));
    $("#all-services").hidden = !k;
    rail.scrollLeft = 0;
    $("#rail-count").textContent = shown().length + " خدمات";
    requestAnimationFrame(() => {
      railState();
    });
  }
  $("#stage-link").addEventListener("click", () => applyFilter(stage));
  $("#all-services").onclick = () => applyFilter("");
  function railState() {
    const max = Math.max(0, rail.scrollWidth - rail.clientWidth),
      offset = Math.abs(rail.scrollLeft);
    prev.disabled = offset < 3;
    next.disabled = offset >= max - 3;
    const dots = $(".rail-dots");
    const pages = Math.max(
      1,
      Math.ceil((max + rail.clientWidth) / rail.clientWidth),
    );
    const index = max ? Math.round((offset / max) * (pages - 1)) : 0;
    dots.replaceChildren(
      ...Array.from({ length: pages }, (_, i) => {
        const el = document.createElement("span");
        el.className = i === index ? "on" : "";
        return el;
      }),
    );
  }
  function move(dir) {
    const first = shown()[0];
    if (first)
      rail.scrollBy({
        left:
          dir *
          (first.getBoundingClientRect().width +
            parseFloat(getComputedStyle(rail).columnGap)),
        behavior: reduce.matches ? "auto" : "smooth",
      });
  }
  prev.onclick = () => move(1);
  next.onclick = () => move(-1);
  rail.addEventListener("scroll", railState, { passive: true });
  rail.addEventListener("keydown", (e) => {
    if (e.target === rail && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      move(e.key === "ArrowLeft" ? -1 : 1);
    }
  });
  const journeys = {
    discover: [
      "العثور على المنتج بسهولة.",
      "تصنيفات واضحة وبطاقات منتجات مفهومة، تساعد العميل على استكشاف الخيارات دون تعقيد.",
    ],
    product: [
      "اتخاذ القرار بثقة.",
      "صور واضحة، خيارات مفهومة، سعر ومعلومات شراء بارزة تساعد العميل على تقييم المنتج.",
    ],
    cart: [
      "مراجعة الطلب دون ارتباك.",
      "وضوح الكمية والسعر الإجمالي والإجراءات، مع سهولة تعديل محتويات السلة.",
    ],
    checkout: [
      "إكمال الطلب بوضوح.",
      "نراجع ما تتيحه المنصة من خطوات الدفع والشحن والمعلومات، دون تجاوز حدود التخصيص.",
    ],
  };
  $$("[data-journey]").forEach(
    (b) =>
      (b.onclick = () => {
        const k = b.dataset.journey;
        $$("[data-journey]").forEach((x) =>
          x.setAttribute("aria-pressed", String(x === b)),
        );
        $$("[data-scene]").forEach((x) =>
          x.classList.toggle("active", x.dataset.scene === k),
        );
        $("#journey-title").textContent = journeys[k][0];
        $("#journey-desc").textContent = journeys[k][1];
      }),
  );
  railState();
  new ResizeObserver(railState).observe(rail);
})();
