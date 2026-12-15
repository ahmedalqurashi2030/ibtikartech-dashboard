import { bindVerticalChoices } from "./vertical-choices.js";

(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    $$ = (s) => Array.from(document.querySelectorAll(s));
  const data = {
    identity: [
      "أساس بصري متماسك.",
      "عناصر متناسقة تمنح العلامة شخصية يمكن استخدامها بوضوح.",
    ],
    digital: [
      "حضور رقمي متسق.",
      "نفس اللغة البصرية عبر الموقع والمتجر والقنوات الرقمية.",
    ],
    print: [
      "هوية تمتد إلى الواقع.",
      "تطبيقات للتغليف والمطبوعات تعزز التعرف على العلامة.",
    ],
  };
  const buttons = $$("[data-brand]");
  function choose(k) {
    buttons.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.brand === k)),
    );
    $$("#brand-art [data-art]").forEach((g) =>
      g.classList.toggle("active", g.dataset.art === k),
    );
    $("#brand-title").textContent = data[k][0];
    $("#brand-desc").textContent = data[k][1];
  }
  bindVerticalChoices(buttons, (button) => choose(button.dataset.brand));
})();
