(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    $$ = (s) => Array.from(document.querySelectorAll(s)),
    reduce = matchMedia("(prefers-reduced-motion:reduce)");
  const modes = {
    corporate: {
      title: "من التعريف إلى التواصل.",
      desc: "صفحات تعرّف بالشركة وتشرح خدماتها، وتقود الزائر إلى وسيلة تواصل واضحة.",
      measure: "طلبات التواصل ذات الصلة بالنشاط",
      brand: "مَدار.",
      nav: "عن الشركة · خدماتنا · تواصل",
      headline: "آفاق أبعد.",
      copy: "اكتشف ما نقدمه لأعمالك.",
      cta: "استكشف خدماتنا",
      blocks: ["عن الشركة", "الخدمات", "التواصل"],
    },
    landing: {
      title: "من الحملة إلى طلب الخدمة.",
      desc: "رسالة مركزة ومزايا واضحة وإجراء واحد، لتسهيل الانتقال من الإعلان إلى الطلب.",
      measure: "نسبة إتمام الإجراء المطلوب",
      brand: "انطلاقة.",
      nav: "المزايا · تواصل",
      headline: "خطوتك تبدأ هنا.",
      copy: "حل واحد لهدف واضح.",
      cta: "اطلب الخدمة",
      blocks: ["المزايا", "الخطوة التالية"],
    },
    platform: {
      title: "من الإجراء اليدوي إلى تجربة رقمية.",
      desc: "وظائف ومحتوى وصلاحيات تُبنى وفق رحلة المستخدم والعمليات المطلوبة.",
      measure: "نسبة إتمام المهمة أو الوقت المستغرق فيها",
      brand: "وصل.",
      nav: "الرئيسية · الأدوات · الحساب",
      headline: "كل شيء في مكانه.",
      copy: "تجربة منظمة للأعمال.",
      cta: "استكشف الأدوات",
      blocks: ["المحتوى", "الأدوات", "الإدارة"],
    },
  };
  const modeButtons = $$("[data-mode-pick]"),
    deviceButtons = $$("[data-device]");
  function setMode(k) {
    const d = modes[k];
    modeButtons.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.modePick === k)),
    );
    $(".mock-view").dataset.mode = k;
    [
      ["mode-title", d.title],
      ["mode-desc", d.desc],
      ["mode-measure", d.measure],
      ["mock-brand", d.brand],
      ["mock-nav", d.nav],
      ["mock-title", d.headline],
      ["mock-desc", d.copy],
      ["mock-cta", d.cta],
    ].forEach(([id, v]) => (document.getElementById(id).textContent = v));
    $("#mock-strips").replaceChildren(
      ...d.blocks.map((v) => {
        const el = document.createElement("div");
        el.append(document.createElement("i"), document.createTextNode(v));
        return el;
      }),
    );
    if (!reduce.matches)
      $("#device-preview").animate(
        [
          { opacity: 0.45, transform: "translateY(5px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 320, easing: "ease-out" },
      );
  }
  modeButtons.forEach((b) =>
    b.addEventListener("click", () => setMode(b.dataset.modePick)),
  );
  deviceButtons.forEach((b) =>
    b.addEventListener("click", () => {
      deviceButtons.forEach((x) =>
        x.setAttribute("aria-pressed", String(x === b)),
      );
      $("#device-preview").classList.toggle(
        "phone",
        b.dataset.device === "phone",
      );
    }),
  );
})();
