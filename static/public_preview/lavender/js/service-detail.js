/* Shared Lavender service interactions, migrated from existing tested behaviors. */
(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hero = document.querySelector('[data-service-commerce-hero]');
  const mainImage = document.querySelector('[data-service-gallery-main]');
  const galleryButtons = [...document.querySelectorAll('[data-service-gallery-src]')];

  document.querySelector('.service-decision-nav:not([aria-label])')?.setAttribute('aria-label','دليل قرار الخدمة');
  document.querySelectorAll('.related-nav:not([aria-label])').forEach((nav) => nav.setAttribute('aria-label','خدمات ومسارات مرتبطة'));

  if (hero && mainImage && window.matchMedia('(pointer:fine)').matches && !reducedMotion) {
    hero.addEventListener('pointermove', (event) => {
      const rect = hero.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      hero.style.setProperty('--mx', `${x * 100}%`);
      hero.style.setProperty('--my', `${y * 100}%`);
      mainImage.style.setProperty('--tilt-x', `${(x - .5) * 5}deg`);
      mainImage.style.setProperty('--tilt-y', `${(y - .5) * -4}deg`);
    });
    hero.addEventListener('pointerleave', () => {
      hero.style.setProperty('--mx', '50%');
      hero.style.setProperty('--my', '35%');
      mainImage.style.setProperty('--tilt-x', '0deg');
      mainImage.style.setProperty('--tilt-y', '0deg');
    });
  }

  const activateGallery = (button) => {
    if (!button || !mainImage) return;
    const src = button.dataset.serviceGallerySrc;
    const alt = button.dataset.serviceGalleryAlt || '';
    if (!src) return;
    mainImage.style.opacity = '.25';
    window.setTimeout(() => {
      mainImage.src = src;
      mainImage.alt = alt;
      mainImage.style.opacity = '1';
    }, reducedMotion ? 0 : 120);
    galleryButtons.forEach((item) => {
      const active = item === button;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
  };

  galleryButtons.forEach((button, index) => {
    button.setAttribute('aria-pressed', String(button.classList.contains('is-active')));
    button.addEventListener('click', () => activateGallery(button));
    button.addEventListener('keydown', (event) => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      let next = index;
      if (event.key === 'ArrowLeft') next = (index + 1) % galleryButtons.length;
      if (event.key === 'ArrowRight') next = (index - 1 + galleryButtons.length) % galleryButtons.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = galleryButtons.length - 1;
      galleryButtons[next]?.focus();
      activateGallery(galleryButtons[next]);
    });
  });

  const tabs = [...document.querySelectorAll('[data-service-decision-tab]')];
  const panels = [...document.querySelectorAll('[data-service-decision-panel]')];
  const tablist = document.querySelector('[data-service-decision-tabs]');

  const activateTab = (key, focus = false) => {
    tabs.forEach((tab, index) => {
      const active = tab.dataset.serviceDecisionTab === key;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (!tab.id) tab.id = `service-decision-tab-${index + 1}`;
      const panel = panels.find((item) => item.dataset.serviceDecisionPanel === tab.dataset.serviceDecisionTab);
      if (panel) {
        if (!panel.id) panel.id = `service-decision-panel-${index + 1}`;
        tab.setAttribute('aria-controls', panel.id);
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', tab.id);
        panel.tabIndex = 0;
        panel.hidden = !active;
      }
      if (active && focus) tab.focus();
    });
  };

  if (tablist && tabs.length) {
    const nav = tablist.closest('nav');
    if (nav) nav.hidden = false;
    tablist.setAttribute('role', 'tablist');
    if (!tablist.hasAttribute('aria-label')) tablist.setAttribute('aria-label','تفاصيل الخدمة');
    tabs.forEach((tab) => {
      tab.setAttribute('role', 'tab');
      tab.addEventListener('click', () => activateTab(tab.dataset.serviceDecisionTab));
    });
    tablist.addEventListener('keydown', (event) => {
      const current = tabs.indexOf(document.activeElement);
      if (current < 0 || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      let next = current;
      if (event.key === 'ArrowLeft') next = (current + 1) % tabs.length;
      if (event.key === 'ArrowRight') next = (current - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      activateTab(tabs[next].dataset.serviceDecisionTab, true);
      tabs[next].scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
    });
    activateTab(tabs.find((tab) => tab.classList.contains('is-active'))?.dataset.serviceDecisionTab || tabs[0].dataset.serviceDecisionTab);
  }

  document.querySelectorAll('[data-open-service-tab]').forEach((link) => {
    link.addEventListener('click', () => activateTab(link.dataset.openServiceTab));
  });

  const scopeToggle = document.querySelector('[data-service-scope-toggle]');
  if (scopeToggle) {
    scopeToggle.hidden = false;
    document.querySelectorAll('[data-service-scope-extra]').forEach(item => { item.hidden = true; });
  }
  scopeToggle?.addEventListener('click', () => {
    const expanded = scopeToggle.getAttribute('aria-expanded') === 'true';
    document.querySelectorAll('[data-service-scope-extra]').forEach((item) => { item.hidden = expanded; });
    scopeToggle.setAttribute('aria-expanded', String(!expanded));
    scopeToggle.textContent = expanded ? 'عرض النطاق الكامل' : 'إخفاء التفاصيل الإضافية';
  });

  const hotspots = [...document.querySelectorAll('[data-storefront-hotspot]')];
  const anatomyTitle = document.querySelector('[data-storefront-anatomy-title]');
  const anatomyText = document.querySelector('[data-storefront-anatomy-text]');
  const anatomyList = document.querySelector('[data-storefront-anatomy-list]');
  const anatomyData = {
    header: { title: 'الهيدر والتنقل', text: 'نراجع وضوح الشعار والبحث والتصنيفات والإجراءات الرئيسية حتى لا تستهلك الواجهة أول ثواني العميل في البحث عن الطريق.', points: ['وضوح التنقل','البحث والوصول','أولوية الإجراءات'] },
    hero: { title: 'Hero والرسالة', text: 'نحوّل أول مساحة في المتجر من بنر تجميلي إلى رسالة مرتبطة بالعلامة والمنتج والهدف، مع CTA واضح وغير مزدحم.', points: ['الرسالة والقيمة','الصور والبنرات','CTA واحد واضح'] },
    sections: { title: 'الأقسام والمجموعات', text: 'نعيد ترتيب الأقسام بحسب رحلة الاكتشاف بدل تكديس مكونات الثيم، ونضبط المسافات والإيقاع البصري بين الكتل.', points: ['تسلسل الأقسام','المسافات والهرمية','عرض المجموعات'] },
    cards: { title: 'بطاقات المنتجات', text: 'نضبط الصورة والعنوان والسعر والإجراء لتبدو البطاقات جزءًا من هوية العلامة وتظل سهلة القراءة على الجوال.', points: ['نسبة الصور','وضوح السعر','CTA وحالات البطاقة'] }
  };

  const activateHotspot = (button) => {
    const data = anatomyData[button?.dataset.storefrontHotspot];
    if (!data || !anatomyTitle || !anatomyText || !anatomyList) return;
    hotspots.forEach((item) => {
      const active = item === button;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    anatomyTitle.textContent = data.title;
    anatomyText.textContent = data.text;
    anatomyList.replaceChildren(...data.points.map(point => { const li = document.createElement('li'); li.textContent = point; return li; }));
  };

  hotspots.forEach((button) => button.addEventListener('click', () => activateHotspot(button)));
  if (hotspots[0]) activateHotspot(hotspots[0]);
})();

/*
 * Ibtikar Tech — Service Primitives JS
 * Shared, progressive-enhancement interactions for service pages.
 * Decision tabs intentionally remain owned by commerce-service-detail.js.
 */

(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const initInlineNavigation = (root) => {
    const links = [...root.querySelectorAll('.service-page-nav a, .commerce-category-nav a')]
      .filter((link) => link.hash && link.origin === window.location.origin && link.pathname === window.location.pathname);
    if (!links.length || !('IntersectionObserver' in window)) return;

    const targets = links
      .map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))))
      .filter(Boolean);
    if (!targets.length) return;

    const observer = new IntersectionObserver((entries) => {
      const visible = entries.find((entry) => entry.isIntersecting);
      if (!visible) return;

      links.forEach((link) => {
        const active = link.hash === `#${visible.target.id}`;
        link.classList.toggle('is-active', active);
        if (active) {
          link.setAttribute('aria-current', 'location');
          link.scrollIntoView({
            behavior: reducedMotion.matches ? 'auto' : 'smooth',
            block: 'nearest',
            inline: 'center',
          });
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }, {
      root: null,
      rootMargin: '-20% 0px -60% 0px',
      threshold: 0,
    });

    targets.forEach((target) => observer.observe(target));
  };

  const initStickyCta = (root) => {
    const stickyCta = root.querySelector('.service-sticky-cta');
    const pageCta = root.querySelector('.page-cta');
    const heroActions = root.querySelector('.service-commerce-actions, .platform-actions');
    if (!stickyCta || !pageCta || !heroActions || stickyCta.dataset.svcReady === 'true') return;

    stickyCta.dataset.svcReady = 'true';
    let frameRequested = false;

    const setVisible = (visible) => {
      stickyCta.classList.toggle('is-visible', visible);
      stickyCta.setAttribute('aria-hidden', String(!visible));
      stickyCta.toggleAttribute('inert', !visible);
      document.body.classList.toggle('service-sticky-cta-visible', visible);
    };

    const checkVisibility = () => {
      frameRequested = false;
      const heroPassed = heroActions.getBoundingClientRect().bottom < 0;
      const finalCtaBelowViewport = pageCta.getBoundingClientRect().top > window.innerHeight;
      setVisible(heroPassed && finalCtaBelowViewport);
    };

    const requestCheck = () => {
      if (frameRequested) return;
      frameRequested = true;
      window.requestAnimationFrame(checkVisibility);
    };

    window.addEventListener('scroll', requestCheck, { passive: true });
    window.addEventListener('resize', requestCheck, { passive: true });
    checkVisibility();
  };

  const initHotspots = (root) => {
    const hotspots = [...root.querySelectorAll('.service-hotspot')];
    if (!hotspots.length) return;

    const infoFor = (hotspot) => {
      const controlledId = hotspot.getAttribute('aria-controls');
      return controlledId ? document.getElementById(controlledId) : hotspot.nextElementSibling;
    };

    const setExpanded = (hotspot, expanded) => {
      const info = infoFor(hotspot);
      hotspot.setAttribute('aria-expanded', String(expanded));
      if (info?.classList.contains('service-hotspot-info')) info.hidden = !expanded;
    };

    const closeAll = (except = null) => {
      hotspots.forEach((hotspot) => {
        if (hotspot !== except) setExpanded(hotspot, false);
      });
    };

    hotspots.forEach((hotspot, index) => {
      if (hotspot.dataset.svcReady === 'true') return;
      hotspot.dataset.svcReady = 'true';
      hotspot.type = 'button';

      const info = infoFor(hotspot);
      if (info?.classList.contains('service-hotspot-info')) {
        if (!info.id) info.id = `service-hotspot-info-${index + 1}`;
        hotspot.setAttribute('aria-controls', info.id);
        info.hidden = hotspot.getAttribute('aria-expanded') !== 'true';
      }

      hotspot.addEventListener('click', (event) => {
        event.stopPropagation();
        const shouldExpand = hotspot.getAttribute('aria-expanded') !== 'true';
        closeAll(hotspot);
        setExpanded(hotspot, shouldExpand);
      });

      hotspot.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;
        setExpanded(hotspot, false);
        hotspot.focus();
      });
    });

    if (document.body.dataset.svcHotspotDismissReady !== 'true') {
      document.body.dataset.svcHotspotDismissReady = 'true';
      document.addEventListener('click', (event) => {
        if (!event.target.closest('.service-anatomy-layout')) closeAll();
      });
    }
  };

  const initFaqs = (root) => {
    const faqs = [...root.querySelectorAll('details.service-faq-item')];
    faqs.forEach((faq) => {
      if (faq.dataset.ibtDisclosureReady === 'true' || faq.dataset.svcReady === 'true') return;
      faq.dataset.svcReady = 'true';
      faq.addEventListener('toggle', () => {
        if (!faq.open) return;
        faqs.forEach((otherFaq) => {
          if (otherFaq !== faq) otherFaq.open = false;
        });
      });
    });
  };

  const init = (root = document) => {
    initInlineNavigation(root);
    initStickyCta(root);
    initHotspots(root);
    initFaqs(root);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => init(), { once: true });
  } else {
    init();
  }

  document.addEventListener('htmx:afterSwap', (event) => init(event.target));
})();

/* Product-page-only interactions. Shared gallery, decision tabs and scope
 * behavior are owned by commerce-service-detail.js so every commerce service
 * page follows one interaction contract. */
(() => {
  const hotspotCopy = {
    gallery: [
      'معرض الصور',
      'المشكلة: الصور لا تشرح التفاصيل. التعديل: ترتيب الصور وتحديد الأولوية. سبب القرار: العميل يحتاج فهم المنتج بصريًا قبل متابعة الخيارات.'
    ],
    options: [
      'خيارات المنتج',
      'المشكلة: الخيارات مربكة. التعديل: تجميع المقاسات والألوان وحالات عدم التوفر بصورة أسهل للفهم.'
    ],
    trust: [
      'عناصر الثقة',
      'المشكلة: السياسات بعيدة. التعديل: تقريب معلومات الشحن والاستبدال والضمان من قرار الشراء.'
    ],
    cta: [
      'زر الإضافة للسلة',
      'المشكلة: الإجراء الأساسي ينافس عناصر أخرى. التعديل: منحه أولوية ومساحة وحالة واضحة.'
    ]
  };

  const hotspotInfo = document.querySelector('.hotspot-info');
  const hotspotTitle = hotspotInfo?.querySelector('[data-product-hotspot-title]');
  const hotspotText = hotspotInfo?.querySelector('[data-product-hotspot-text]');
  const hotspots = [...document.querySelectorAll('.hotspot')];

  const activateHotspot = (activeButton) => {
    const data = hotspotCopy[activeButton.dataset.id];
    if (!data || !hotspotTitle || !hotspotText) return;

    hotspots.forEach((button) => {
      button.setAttribute('aria-pressed', String(button === activeButton));
    });
    hotspotTitle.textContent = data[0];
    hotspotText.textContent = data[1];
  };

  hotspots.forEach((button) => {
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    if (hotspotInfo?.id) button.setAttribute('aria-controls', hotspotInfo.id);
    button.addEventListener('click', () => activateHotspot(button));
  });
  if (hotspots[0]) activateHotspot(hotspots[0]);

  const sticky = document.querySelector('.sticky-service-cta');
  const hero = document.querySelector('.service-commerce-hero');
  const finalCta = document.querySelector('#service-contact');
  const mobileViewport = window.matchMedia('(max-width: 680px)');
  let frameRequested = false;

  const updateSticky = () => {
    frameRequested = false;
    if (!sticky || !hero || !finalCta) return;

    const shouldShow = mobileViewport.matches
      && hero.getBoundingClientRect().bottom < 0
      && finalCta.getBoundingClientRect().top > window.innerHeight;

    sticky.classList.toggle('is-visible', shouldShow);
    sticky.setAttribute('aria-hidden', String(!shouldShow));
    sticky.toggleAttribute('inert', !shouldShow);
    document.body.classList.toggle('product-sticky-cta-visible', shouldShow);
  };

  const requestStickyUpdate = () => {
    if (frameRequested) return;
    frameRequested = true;
    window.requestAnimationFrame(updateSticky);
  };

  if (sticky && hero && finalCta) {
    window.addEventListener('scroll', requestStickyUpdate, { passive: true });
    window.addEventListener('resize', requestStickyUpdate, { passive: true });
    mobileViewport.addEventListener?.('change', requestStickyUpdate);
    requestStickyUpdate();
  }
})();
