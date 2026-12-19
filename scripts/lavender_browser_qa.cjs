const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const base = process.env.BASE_URL || 'http://127.0.0.1:8000';
const catalogDetailSlugs = ['corporate','landing','platform','brand-new','brand-refresh','brand-content','analytics','conversion','api','automation','custom-dashboard'];
const routes = [
 '/', '/services/', '/ecommerce/', '/websites/', '/brand-content/', '/growth/',
 '/custom-systems/', '/tharaa/', '/portfolio/', '/knowledge/', '/about/', '/contact/',
 '/request/', '/knowledge/store-launch/', '/knowledge/product-page/',
 '/knowledge/store-redesign/', '/knowledge/ecommerce-cost-saudi/',
 '/knowledge/website-cost-saudi/', '/knowledge/automation-first/',
 '/services/store-launch/', '/services/storefront-customization/',
 '/services/store-redesign/', '/services/product-page-optimization/',
 '/services/ecommerce-growth/', '/services/ecommerce-support/', '/services/seo/',
 ...catalogDetailSlugs.map(slug => `/services/${slug}/`), '/404/'
];
(async () => {
 const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] });
 try {
  for (const width of [1440, 390]) {
   const page = await browser.newPage({ viewport: { width, height: 900 } });
   const errors = [];
   page.on('pageerror', error => errors.push(error.message));
   page.on('response', response => {
    if (response.url().startsWith(base + '/static/') && response.status() >= 400) errors.push(response.url());
    if (response.url().includes('/static/public_preview/assets/')) errors.push('Retired asset requested: ' + response.url());
   });
   for (const route of routes) {
    const response = await page.goto(base + route, {waitUntil: 'load'});
    assert.equal(response.status(), route === '/404/' ? 404 : 200, route);
    assert.equal(await page.locator('body').getAttribute('data-frontend'), 'lavender', route);
    assert.equal(await page.locator('main#main-content').count(), 1, route);
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl', route);
    assert.equal(await page.locator('link[rel=canonical]').count(), 1, route);
    const bottomNav = page.locator('.mobile-nav');
    assert.equal(await bottomNav.count(), 1, route);
    assert.equal(await bottomNav.isVisible(), width <= 700, route);
    assert.equal(await bottomNav.locator(':scope > a, :scope > button').count(), 5, route);
    const activeHref = route === '/' ? '/' : route === '/tharaa/' ? '/tharaa/' : ['/contact/', '/request/'].includes(route) ? '/contact/' : (route.startsWith('/services/') || ['/ecommerce/', '/websites/', '/brand-content/', '/growth/', '/custom-systems/'].includes(route)) ? '/services/' : null;
    const current = bottomNav.locator('[aria-current]');
    assert.equal(await current.count(), activeHref ? 1 : 0, route);
    if (activeHref) assert.equal(await current.getAttribute('href'), activeHref, route);
    if (width <= 700) {
     assert.equal(await bottomNav.evaluate(el => getComputedStyle(el).position), 'fixed', route);
     await page.waitForFunction(() => {
      const nav = document.querySelector('.mobile-nav');
      return parseFloat(getComputedStyle(document.body).paddingBottom) >= nav.offsetHeight;
     });
    }
    assert.equal(await page.locator('.header .progress').count(), 0, route);
    const headerSurface = await page.locator('.header').evaluate(el => {
     const style = getComputedStyle(el);
     return { background: style.backgroundColor, border: style.borderBottomWidth, height: el.offsetHeight };
    });
    assert.equal(headerSurface.background, 'rgba(0, 0, 0, 0)', route);
    assert.equal(headerSurface.border, '0px', route);
    assert.equal(await page.locator('.experience').evaluate(el => Math.round(el.getBoundingClientRect().top)), 0, route);
    const tokens = await page.evaluate(() => {
     const style = getComputedStyle(document.documentElement);
     return ['--color-white', '--radius-dialog', '--size-control', '--shadow-dialog', '--duration-ui'].map(name => style.getPropertyValue(name).trim());
    });
    assert.deepEqual(tokens, ['#fff', '20px', '48px', '0 24px 85px #100c3045', '0.2s'], route);
    assert.equal(await page.locator('#site-menu').evaluate(el => getComputedStyle(el).borderTopLeftRadius), width <= 700 ? '17px' : '20px', route);
    const hasAtmosphere = ['/', '/services/', '/ecommerce/', '/websites/', '/brand-content/', '/growth/', '/custom-systems/', '/tharaa/', '/about/', '/contact/', '/request/'].includes(route);
    assert.equal(await page.locator('.atmosphere').count(), Number(hasAtmosphere), route);
    if (hasAtmosphere) {
     await page.waitForFunction(() => {
      const image = document.querySelector('.atmosphere .wave');
      return image.complete && image.naturalWidth > 1;
     });
    }
    if (['/websites/', '/brand-content/', '/growth/', '/custom-systems/'].includes(route)) {
     await page.waitForFunction(() => {
      const experience = document.querySelector('.experience');
      const height = experience.style.getPropertyValue('--hero-height');
      return height && getComputedStyle(experience).getPropertyValue('--service-hero-midpoint').includes(height);
     });
    }
   }
   await page.goto(base + '/');
   await page.waitForFunction(() => {
    const wave = document.querySelector('.atmosphere .wave');
    return wave.currentSrc.includes('img-804fd62dd456bd47') && wave.complete && wave.naturalWidth > 1;
   });
   assert.equal(await page.locator('#cap img[data-src]').count(), 4);
   await page.locator('#cap [data-tab="web"]').click();
   assert.equal(await page.locator('#cap [data-art="web"]').getAttribute('data-src'), null);
   await page.waitForFunction(() => document.querySelector('#cap [data-art="web"]').currentSrc.includes('hero-websites'));
   // The homepage must render the real Tharaa screenshots, not the old SVG shop.
   const homeFrame = page.locator('#home-tharaa-device');
   const homeImage = homeFrame.locator('img');
   async function assertHomePreview(device) {
    await homeImage.scrollIntoViewIfNeeded();
    await page.waitForFunction(expected => {
     const image = document.querySelector('#home-tharaa-device img');
     return image.complete && image.naturalWidth > 0 && image.currentSrc.includes(expected);
    }, device === 'mobile' ? 'tharaa-mobile-640.webp' : 'tharaa-desktop-');
    assert.equal(await homeFrame.getAttribute('data-device-view'), device);
    assert.equal(await page.locator(`#product [data-device="${device}"]`).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#product [data-device][aria-pressed="true"]').count(), 1);
    assert.equal(await homeFrame.evaluate(el => el.classList.contains('mobile')), device === 'mobile');
    assert.ok(await homeFrame.evaluate(el => {
     const image = el.querySelector('img');
     return el.scrollWidth <= el.clientWidth + 1 && image.getBoundingClientRect().width <= el.clientWidth + 1;
    }), 'Screenshot must fit its device frame');
    assert.ok(await page.locator('#product').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
   }
   assert.equal(await page.locator('#product .shopgrid, #product .preview-note').count(), 0);
   await assertHomePreview(width <= 700 ? 'mobile' : 'desktop');
   await page.setViewportSize({width: width <= 700 ? 1440 : 390, height: 900});
   await assertHomePreview(width <= 700 ? 'desktop' : 'mobile');
   await page.setViewportSize({width, height: 900});
   await assertHomePreview(width <= 700 ? 'mobile' : 'desktop');
   await page.locator('#product [data-device="mobile"]').click();
   await assertHomePreview('mobile');
   await page.locator('#product [data-device="desktop"]').press('Enter');
   await assertHomePreview('desktop');
   await page.setViewportSize({width: width <= 700 ? 1440 : 390, height: 900});
   await assertHomePreview('desktop');
   await page.setViewportSize({width, height: 900});
   await assertHomePreview('desktop');
   await page.evaluate(() => window.scrollTo({top: 0, behavior: 'instant'}));
   await page.evaluate(() => window.scrollTo({top: document.documentElement.scrollHeight, behavior: 'instant'}));
   await page.waitForFunction(() => document.querySelector('.header').classList.contains('is-past-hero'));
   assert.equal(await page.locator('.header').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(17, 19, 43)');
   await page.evaluate(() => window.scrollTo({top: 0, behavior: 'instant'}));
   await page.waitForFunction(() => !document.querySelector('.header').classList.contains('is-past-hero'));
   await page.locator('.menu-toggle').click();
   await page.locator('#site-menu[open]').waitFor();
   await page.keyboard.press('Escape');
   await page.locator('#site-menu[open]').waitFor({state:'hidden'});
   assert.equal(await page.locator('.menu-toggle').evaluate(el => el === document.activeElement), true);
   if (width <= 700) {
    const bottomToggle = page.locator('.mobile-nav-menu');
    await bottomToggle.click();
    await page.locator('#site-menu[open]').waitFor();
    assert.equal(await bottomToggle.getAttribute('aria-expanded'), 'true');
    assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'), 'true');
    await page.locator('.menu-close').click();
    await page.locator('#site-menu[open]').waitFor({state:'hidden'});
    await page.waitForFunction(() => document.querySelector('.mobile-nav-menu').getAttribute('aria-expanded') === 'false');
    assert.equal(await bottomToggle.evaluate(el => el === document.activeElement), true);
    await page.evaluate(() => window.scrollTo({top: document.documentElement.scrollHeight, behavior: 'instant'}));
    const footerClear = await page.evaluate(() => document.querySelector('.footer').getBoundingClientRect().bottom <= document.querySelector('.mobile-nav').getBoundingClientRect().top + 1);
    assert.equal(footerClear, true, 'Footer must clear the fixed mobile navigation');
    await page.locator('.mobile-nav a[href="/services/"]').click();
    await page.waitForURL(base + '/services/');
   }
   await page.goto(base + '/services/');
   assert.equal(await page.locator('[data-spot]').count(), 18);
   await page.locator('[data-spot]').first().click();
   await page.locator('#service-spotlight[open]').waitFor();
   assert.equal(await page.locator('link[href*="spotlight-dialog.css"]').count(), 1);
   assert.equal(await page.locator('#service-spotlight').evaluate(el => getComputedStyle(el).display), 'flex');
   assert.match(await page.locator('#spot-cta').getAttribute('href'), /(?:\/request\/\?service=|https:\/\/wa\.me\/)/);
   const detailHref = await page.locator('#spot-details').getAttribute('href');
   assert.match(detailHref, /\/services\/[^/]+\/$/);
   assert.equal(await page.locator('#spot-details').isVisible(), true);
   assert.equal((await page.request.get(new URL(detailHref, base).href)).status(), 200);
   await page.locator('.spot-close').click();
   await page.locator('#service-spotlight[open]').waitFor({state:'hidden'});
   // Verify consistent compact cards and both preview actions across every category.
   for (const route of ['/ecommerce/', '/websites/', '/brand-content/', '/growth/', '/custom-systems/']) {
    await page.goto(base + route);
    const card = page.locator('.spot-card.service-card').first();
    assert.equal(await card.evaluate(el => getComputedStyle(el).borderTopLeftRadius), '12px');
    const trigger = card.locator('[data-spot]');
    const requestHref = await trigger.getAttribute('data-request-href');
    const detailsHref = await trigger.getAttribute('href');
    await trigger.click();
    await page.locator('#service-spotlight[open]').waitFor();
    assert.equal(new URL(await page.locator('#spot-cta').getAttribute('href'), base).href, new URL(requestHref, base).href);
    assert.equal(new URL(await page.locator('#spot-details').getAttribute('href'), base).href, new URL(detailsHref, base).href);
    assert.equal(await page.locator('#spot-details').isVisible(), true);
    await page.keyboard.press('Escape');
    await page.locator('#service-spotlight[open]').waitFor({state:'hidden'});
    assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
   }
   await page.goto(base + '/ecommerce/');
   const delivery = page.locator('#scope.delivery-section');
   assert.equal(await delivery.count(), 1);
   assert.equal(await delivery.locator('.delivery-item').count(), 8);
   assert.equal(await delivery.locator('.delivery-art').count(), 8);
   assert.equal(await delivery.locator('h3').count(), 8);
   assert.equal(await delivery.locator('.delivery-note').count(), 1);
   assert.equal(await page.locator('.scope-grid').count(), 0);
   assert.ok(await delivery.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
   const wide = await delivery.locator('.delivery-item--platform').boundingBox();
   const small = await delivery.locator('.delivery-item--payment').boundingBox();
   assert.ok(wide && small && (width <= 700 ? Math.abs(wide.width-small.width) < 2 : wide.width > small.width));
   // The same vertical interaction is used by the three similar service labs.
   for (const [route, selector] of [
    ['/brand-content/', '[data-brand]'],
    ['/growth/', '[data-growth]'],
    ['/custom-systems/', '[data-scenario]']
   ]) {
    await page.goto(base + route);
    const choices = page.locator(selector);
    assert.ok(await choices.count() >= 3);
    await choices.first().click();
    await choices.first().press('ArrowDown');
    assert.equal(await choices.nth(1).getAttribute('aria-pressed'), 'true');
    await choices.nth(1).press('End');
    assert.equal(await choices.last().getAttribute('aria-pressed'), 'true');
    await choices.last().press('Home');
    assert.equal(await choices.first().getAttribute('aria-pressed'), 'true');
    await choices.first().press('ArrowUp');
    assert.equal(await choices.last().getAttribute('aria-pressed'), 'true');
    assert.equal(await choices.last().evaluate(el => el === document.activeElement), true);
   }
   await page.goto(base + '/knowledge/');
   const before = await page.locator('[data-article-card]:visible').count();
   await page.locator('[data-article-filter="commerce"]').click();
   assert.ok(await page.locator('[data-article-card]:visible').count() < before);
   await page.locator('[data-article-search]').fill('zz-no-article-match-zz');
   assert.equal(await page.locator('[data-article-card]:visible').count(), 0);
   assert.ok(await page.locator('[data-article-empty]').isVisible());
   await page.locator('[data-article-reset]').click();
   assert.equal(await page.locator('[data-article-card]:visible').count(), before);
   assert.equal(await page.locator('.featured-article').count(), 0);
   assert.ok(await page.locator('.editorial-art').isVisible());
   await page.goto(base + '/services/product-page-optimization/');
   await page.locator('[data-service-decision-tab="scope"]').click();
   await page.locator('[data-service-decision-panel="scope"]').waitFor();
   await page.locator('[data-service-scope-toggle]').click();
   assert.equal(await page.locator('[data-service-scope-extra]:visible').count(), 2);
   const thumb = page.locator('[data-service-gallery-src]').last();
   await thumb.click();
   await page.waitForFunction(src => document.querySelector('[data-service-gallery-main]').getAttribute('src') === src, await thumb.getAttribute('data-service-gallery-src'));
   await page.goto(base + '/tharaa/');
   await page.waitForFunction(expected => document.querySelector('#tharaa-device img').currentSrc.includes(expected), width <= 700 ? 'tharaa-mobile-640.webp' : 'tharaa-desktop-');
   await page.locator('[data-device="mobile"]').click();
   assert.equal(await page.locator('#tharaa-device').getAttribute('data-device-view'), 'mobile');
   await page.waitForFunction(() => document.querySelector('#tharaa-device img').currentSrc.includes('tharaa-mobile-640.webp'));
   await page.locator('[data-device="desktop"]').click();
   assert.equal(await page.locator('#tharaa-device').getAttribute('data-device-view'), 'desktop');
   await page.waitForFunction(() => document.querySelector('#tharaa-device img').currentSrc.includes('tharaa-desktop-'));
   // Exercise the component gallery itself, not only the device preview.
   const cards = page.locator('.component-card');
   const total = await cards.count();
   assert.ok(total > 9, 'component library must contain more than nine examples');
   await page.waitForFunction(() => [...document.querySelectorAll('.component-card')].filter(card => !card.hidden).length === 9);
   const groupFilter = page.locator('[data-kind-filter]').nth(1);
   const group = await groupFilter.getAttribute('data-kind-filter');
   await groupFilter.click();
   assert.equal(await groupFilter.getAttribute('aria-pressed'), 'true');
   const shown = await page.locator('.component-card:visible').evaluateAll(elements => elements.map(el => el.dataset.group));
   assert.ok(shown.length > 0 && shown.every(value => value === group), 'category filter must show matching cards only');
   await page.locator('.component-card:visible').first().click();
   await page.locator('.component-dialog[open]').waitFor();
   assert.ok((await page.locator('#component-dialog-title').textContent()).trim());
   await page.waitForFunction(() => {const image = document.querySelector('#component-dialog-image'); return image.complete && image.naturalWidth > 0;});
   await page.keyboard.press('Escape');
   await page.locator('.component-dialog[open]').waitFor({state:'hidden'});
   assert.equal(await page.locator('.component-card:visible').first().evaluate(el => el === document.activeElement), true);
   await page.locator('[data-kind-filter]').first().click();
   assert.equal(await page.locator('.component-card:visible').count(), 9);
   await page.locator('#gallery-more').click();
   assert.equal(await page.locator('.component-card:visible').count(), total);
   assert.equal(await page.locator('#gallery-more').isVisible(), false);
   await page.goto(base + '/request/?service=store-launch');
   assert.equal(await page.locator('#quote-service').inputValue(), 'store-launch');
   await page.locator('#quote-name').fill('اختبار محلي');
   await page.locator('#quote-phone').fill('0501234567');
   await page.locator('#quote-panel-1 [data-step-next]').click();
   await page.locator('#quote-goal').selectOption({label:'إطلاق متجر'});
   await page.locator('#quote-stage').selectOption({label:'فكرة جديدة'});
   await page.locator('#quote-panel-2 [data-step-next]').click();
   await page.locator('#quote-details').fill('اختبار واجهة محلي في بيئة CI، ليس طلب عميل.');
   const response = page.waitForResponse(r => r.url() === base + '/contact/' && r.request().method() === 'POST');
   await page.locator('#quote-form button[type=submit]').click();
   const submitted = await response;
   assert.equal(submitted.status(), 201);
   assert.match((await submitted.json()).reference, /^IBT-/);
   await page.locator('.form-message.is-success').waitFor();
   assert.deepEqual(errors, []);
   await page.close();
  }
  console.log(`Verified ${routes.length} active routes at both viewport widths and key interactions.`);
 } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
