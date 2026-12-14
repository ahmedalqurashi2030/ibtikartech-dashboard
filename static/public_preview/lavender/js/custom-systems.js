(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    $$ = (s) => Array.from(document.querySelectorAll(s)),
    reduce = matchMedia("(prefers-reduced-motion:reduce)");
  const data = {
    order: {
      title: "من الطلب إلى التنفيذ.",
      desc: "يُستقبل حدث الطلب ثم يُتحقق منه، ويُسجّل ويُرسل إشعار للفريق وفق القواعد المحددة.",
      nodes: ["طلب جديد", "تحقق من البيانات", "تسجيل الطلب", "إشعار الفريق"],
      result: "تقليل إدخال الطلبات يدويًا.",
    },
    lead: {
      title: "من الاستفسار إلى المتابعة.",
      desc: "تُراجع بيانات الاستفسار، ثم تُنشأ متابعة للعميل ويُخطر المسؤول عنها.",
      nodes: [
        "نموذج تواصل",
        "تحقق من البيانات",
        "إنشاء سجل عميل",
        "إشعار المبيعات",
      ],
      result: "تنظيم متابعة الاستفسارات وتقليل فقدانها.",
    },
    stock: {
      title: "من تغيّر الكمية إلى المزامنة.",
      desc: "يُقرأ تغيير الكمية من المصدر، ويُتحقق من قواعد المزامنة ثم تُحدّث السجلات ذات الصلة.",
      nodes: [
        "تغيّر الكمية",
        "تحقق من التغيير",
        "تحديث السجل",
        "تأكيد المزامنة",
      ],
      result: "تقليل اختلاف الكميات بين الأنظمة المتصلة.",
    },
  };
  const buttons = $$("[data-scenario]"),
    nodes = $$("[data-step]"),
    wires = $$(".network .wire");
  let selected = "order",
    runId = 0;
  function choose(k) {
    selected = k;
    runId++;
    const d = data[k];
    buttons.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.scenario === k)),
    );
    $("#scenario-title").textContent = d.title;
    $("#scenario-desc").textContent = d.desc;
    $("#scenario-result").textContent = d.result;
    d.nodes.forEach((n, i) => ($("#node" + i).textContent = n));
    nodes.forEach((n) => n.classList.remove("done"));
    wires.forEach((w) => w.classList.remove("active"));
    $("#sim-state").textContent = "جاهز للتجربة";
    $("#live-status").textContent = "اختر التشغيل لمشاهدة المراحل الأربع.";
  }
  buttons.forEach((b, i) => {
    b.addEventListener("click", () => choose(b.dataset.scenario));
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
      choose(buttons[j].dataset.scenario);
    });
  });
  $("#run-sim").addEventListener("click", async () => {
    const token = ++runId;
    nodes.forEach((n) => n.classList.remove("done"));
    wires.forEach((w) => w.classList.remove("active"));
    $("#sim-state").textContent = "جاري المحاكاة";
    for (let i = 0; i < nodes.length; i++) {
      if (token !== runId) return;
      nodes[i].classList.add("done");
      if (i > 0) wires[i - 1].classList.add("active");
      $("#live-status").textContent =
        "المرحلة " + (i + 1) + " من 4: " + data[selected].nodes[i];
      if (!reduce.matches) await new Promise((r) => setTimeout(r, 350));
    }
    if (token !== runId) return;
    $("#sim-state").textContent = "اكتملت المحاكاة";
    $("#live-status").textContent = "اكتملت المراحل الأربع في المثال التوضيحي.";
  });
})();
