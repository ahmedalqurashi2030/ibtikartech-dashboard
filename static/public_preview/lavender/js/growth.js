import { bindVerticalChoices } from "./vertical-choices.js";

(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    $$ = (s) => Array.from(document.querySelectorAll(s));
  const data = {
    reach: {
      title: "ابدأ بفهم ظهورك.",
      desc: "افحص فهرسة الصفحات واستعلامات البحث ومدى توافق المحتوى مع احتياج الجمهور.",
      metric: "مرات الظهور والنقرات من البحث",
      next: "المخرج المقترح: أولويات تحسين الصفحات وقابلية اكتشافها.",
      nodes: ["reach"],
    },
    engage: {
      title: "اكتشف موضع التعثر.",
      desc: "افحص صفحات الدخول وتجربة الهاتف ومسار الطلب أو الشراء قبل افتراض أن المشكلة من الإعلان.",
      metric: "معدل إتمام الإجراء المطلوب وفق تعريف متفق عليه",
      next: "المخرج المقترح: فرضيات تحسين رحلة العميل وأولويات اختبارها.",
      nodes: ["engage", "convert"],
    },
    measure: {
      title: "اجعل القياس نقطة البداية.",
      desc: "راجع إعداد الأحداث ومصادر الزيارات وتحقق من تسجيل الإجراءات المهمة قبل تفسير الأداء.",
      metric: "سلامة تسجيل الأحداث ومصادر الزيارات",
      next: "المخرج المقترح: خطة قياس واختبار للأحداث ذات الصلة.",
      nodes: ["reach", "engage", "convert"],
    },
  };
  const buttons = $$("[data-growth]");
  function choose(k) {
    const d = data[k];
    buttons.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.growth === k)),
    );
    $("#growth-title").textContent = d.title;
    $("#growth-desc").textContent = d.desc;
    $("#growth-metric").textContent = d.metric;
    $("#growth-next").textContent = d.next;
    $$("[data-node]").forEach((g) =>
      g.classList.toggle("dim", !d.nodes.includes(g.dataset.node)),
    );
  }
  bindVerticalChoices(buttons, (button) => choose(button.dataset.growth));
  choose("reach");
})();
