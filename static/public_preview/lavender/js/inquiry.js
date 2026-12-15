/* Lavender inquiry runtime: real Django submission only, no legacy visual or mock form code. */
const qs = (selector, scope = document) => scope.querySelector(selector);
const qsa = (selector, scope = document) => [...scope.querySelectorAll(selector)];

function initForms() {
  const cfg = window.IBTIKAR_CONFIG || {};
  const honeypot = cfg.forms?.honeypotField || 'ibt_website';

  qsa('[data-ibt-form]').forEach((form) => {
    const state = qs('[data-form-state]', form);
    const submit = qs('button[type="submit"]', form);
    let started = false;
    let submitting = false;

    const applyServerErrors = (errors = {}) => {
      let firstField = null;
      let firstMessage = '';
      Object.entries(errors).forEach(([name, items]) => {
        const field = qsa('[name]', form).find((candidate) => candidate.name === name);
        if (field) {
          field.setAttribute('aria-invalid', 'true');
          if (!firstField) firstField = field;
        }
        if (!firstMessage && items?.[0]?.message) firstMessage = items[0].message;
      });
      if (firstField) {
        form.dispatchEvent(new CustomEvent('ibtikar:focus-field', {
          detail: { field: firstField }
        }));
        requestAnimationFrame(() => firstField.focus({ preventScroll: true }));
      }
      return firstMessage;
    };

    form.addEventListener('input', (event) => {
      if (event.target?.matches?.('[aria-invalid="true"]')) {
        event.target.removeAttribute('aria-invalid');
      }
      if (started) return;
      started = true;
      window.IBTIKAR_ANALYTICS?.track(cfg.events?.formStart || 'form_start', { form: form.id || form.name });
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submitting) return;
      const hp = qs(`[name="${honeypot}"]`, form);
      if (hp?.value) return;

      if (!form.checkValidity()) {
        const invalid = qs(':invalid', form);
        if (invalid) {
          form.dispatchEvent(new CustomEvent('ibtikar:focus-field', { detail: { field: invalid } }));
          invalid.reportValidity();
        }
        if (state) {
          state.className = 'form-message is-error';
          state.textContent = 'يرجى إكمال الحقول المطلوبة قبل المتابعة.';
        }
        window.IBTIKAR_ANALYTICS?.track(cfg.events?.formError || 'form_error', { form: form.id });
        return;
      }

      const endpoint = form.dataset.submitEndpoint;
      if (!endpoint) {
        if (state) {
          state.className = 'form-message is-error';
          state.textContent = 'تعذر تحديد قناة إرسال الطلب. يرجى إعادة تحميل الصفحة.';
        }
        return;
      }
      submitting = true;
      form.setAttribute('aria-busy', 'true');
      qsa('[aria-invalid="true"]', form).forEach((field) => field.removeAttribute('aria-invalid'));
      if (state) state.removeAttribute('role');
      if (submit) {
        submit.disabled = true;
        submit.dataset.originalText = submit.textContent;
        submit.textContent = 'جار الإرسال...';
      }
      if (state) {
        state.className = 'form-message is-loading';
        state.textContent = 'يتم إرسال الطلب بأمان...';
      }

      {
        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            body: new FormData(form),
            headers: { Accept: 'application/json' },
            credentials: 'same-origin'
          });
          const result = await response.json();
          if (!response.ok || !result.ok) {
            const submissionError = new Error(result.message || 'تعذر إرسال الطلب.');
            submissionError.fieldErrors = result.errors || {};
            throw submissionError;
          }
          if (state) {
            state.className = 'form-message is-success';
            state.textContent = `${result.message} رقم المرجع: ${result.reference}`;
          }
          window.IBTIKAR_ANALYTICS?.track(
            cfg.events?.inquirySubmitted || form.dataset.successEvent || 'inquiry_submitted',
            { form: form.id, reference: result.reference }
          );
          form.dispatchEvent(new CustomEvent('ibtikar:form-submitted', { bubbles: true, detail: result }));
          form.reset();
          started = false;
        } catch (error) {
          const fieldMessage = applyServerErrors(error.fieldErrors);
          if (state) {
            state.className = 'form-message is-error';
            state.setAttribute('role', 'alert');
            state.textContent = fieldMessage || error.message || 'تعذر إرسال الطلب الآن. حاول مرة أخرى.';
          }
          window.IBTIKAR_ANALYTICS?.track(cfg.events?.formError || 'form_error', { form: form.id });
        } finally {
          submitting = false;
          form.removeAttribute('aria-busy');
          if (submit) {
            submit.disabled = false;
            submit.textContent = submit.dataset.originalText || 'إرسال';
          }
        }
        return;
      }


    });
  });
}

function initContactSteps() {
  const wrap = qs('[data-form-steps]');
  if (!wrap) return;
  const steps = qsa('[data-step]', wrap);
  const panels = qsa('[data-step-panel]', wrap);
  const nextBtns = qsa('[data-step-next]', wrap);
  const prevBtns = qsa('[data-step-prev]', wrap);
  let current = 0;

  function showStep(index, focus = false) {
    current = Math.max(0, Math.min(index, panels.length - 1));
    panels.forEach((panel, i) => {
      const active = i === current;
      panel.hidden = !active;
      panel.setAttribute('aria-hidden', String(!active));
    });
    steps.forEach((step, i) => {
      const active = i === current;
      step.classList.toggle('is-active', active);
      if (active) step.setAttribute('aria-current', 'step'); else step.removeAttribute('aria-current');
    });
    if (focus) panels[current]?.querySelector('input:not([type="hidden"]),select,textarea,button')?.focus({ preventScroll: true });
  }

  nextBtns.forEach((btn) => btn.addEventListener('click', () => {
    const panel = panels[current];
    const fields = qsa('input,select,textarea', panel).filter((el) => el.willValidate);
    if (!fields.every((el) => el.checkValidity())) {
      panel.querySelector(':invalid')?.reportValidity();
      return;
    }
    showStep(current + 1, true);
  }));

  prevBtns.forEach((btn) => btn.addEventListener('click', () => showStep(current - 1, true)));
  wrap.addEventListener('ibtikar:focus-field', (event) => {
    const field = event.detail?.field;
    const target = panels.findIndex((panel) => panel.contains(field));
    if (target >= 0) showStep(target);
  });
  wrap.addEventListener('reset', () => showStep(0));
  showStep(0);
}


initContactSteps();
initForms();
