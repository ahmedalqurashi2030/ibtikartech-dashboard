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
  buttons.forEach((b, i) => {
    b.addEventListener("click", () => choose(b.dataset.brand));
    b.addEventListener("keydown", (e) => {
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      const j =
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? buttons.length - 1
            : (i + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) %
              buttons.length;
      buttons[j].focus();
      choose(buttons[j].dataset.brand);
    });
  });
})();
