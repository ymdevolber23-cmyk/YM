(() => {
  'use strict';
  const t = (source) => window.ymTranslate ? window.ymTranslate(source) : source;

  // Phase 7: GA4 setup. Only page views and the explicit, non-personal interaction events below are sent.
  const gaMeasurementId = 'G-9LYCW4ZQ6G';
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', gaMeasurementId);
  const gaScript = document.createElement('script');
  gaScript.async = true;
  gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaMeasurementId)}`;
  document.head.append(gaScript);

  // Track only meaningful interactions; never include form values or answers.
  const trackEvent = (name, parameters = {}) => {
    const safeParameters = { page: document.body.dataset.page || window.location.pathname.split('/').pop(), ...parameters };
    const detail = { name, parameters: safeParameters };
    document.dispatchEvent(new CustomEvent('ym:analytics-event', { detail }));
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, safeParameters);
      return;
    }
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: name, ...safeParameters });
  };

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    let destination;
    try { destination = new URL(link.href, window.location.href); } catch { return; }
    if (destination.hostname === 'wa.me' || destination.hostname === 'api.whatsapp.com') {
      trackEvent('whatsapp_click');
    }
    if (link.matches('.projects a[target="_blank"]')) {
      const projectNumber = link.closest('.project')?.querySelector('.project-no')?.textContent.trim();
      trackEvent('demo_open', projectNumber ? { demo_id: `project_${projectNumber}` } : {});
    }
  });

  const menu = document.querySelector('.menu');
  const nav = document.querySelector('.nav');
  if (menu && nav) {
    menu.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(isOpen));
      menu.setAttribute('aria-label', isOpen ? 'إغلاق القائمة' : 'فتح القائمة');
      menu.textContent = isOpen ? '×' : '☰';
    });
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('open');
        menu.setAttribute('aria-expanded', 'false');
        menu.setAttribute('aria-label', 'فتح القائمة');
        menu.textContent = '☰';
      });
    });
  }

  document.querySelectorAll('[data-year]').forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });

  // Phase 4: prepare a lead brief in the browser; nothing is stored or sent automatically.
  const leadForm = document.querySelector('[data-ym-lead-form]');
  if (leadForm) {
    const preview = document.querySelector('[data-brief-preview]');
    const briefText = document.querySelector('[data-brief-text]');
    const briefStatus = document.querySelector('[data-brief-status]');
    const copyButton = document.querySelector('[data-copy-brief]');
    const whatsappLink = document.querySelector('[data-brief-whatsapp]');
    const emailLink = document.querySelector('[data-brief-email]');
    const fillSampleButton = document.querySelector('[data-fill-brief]');
    let firstInteractionAt = null;
    let briefStartTracked = false;
    const markInteraction = () => {
      if (firstInteractionAt === null) firstInteractionAt = performance.now();
      if (!briefStartTracked) {
        briefStartTracked = true;
        trackEvent('brief_start');
      }
    };
    if (fillSampleButton) {
      fillSampleButton.addEventListener('click', () => {
        leadForm.elements.name.value = 'شركة النور';
        leadForm.elements.activity.value = 'تجارة أو متجر';
        leadForm.elements.problem.value = 'تنظيم طلبات العملاء ومتابعتها';
        leadForm.elements.current_solution.value = 'استقبال الطلبات عبر رسائل متفرقة وجداول';
        leadForm.elements.budget.value = 'ما زلت أحدد الميزانية';
        leadForm.elements.timeline.value = 'خلال شهر';
        markInteraction();
        leadForm.elements.name.focus();
      });
    }
    leadForm.addEventListener('focusin', markInteraction);
    leadForm.addEventListener('input', markInteraction);
    leadForm.addEventListener('change', markInteraction);

    leadForm.addEventListener('submit', (event) => {
      event.preventDefault();
      markInteraction();
      const data = new FormData(leadForm);
      const elapsedSeconds = Math.max(0, Math.round((performance.now() - firstInteractionAt) / 1000));
      const formattedTime = `${Math.floor(elapsedSeconds / 60)} ${t('دقيقة')} ${t('و')} ${elapsedSeconds % 60} ${t('ثانية')}`;
      const lines = [
        t('مرحبًا YM، أود مناقشة مشروع أو احتياج رقمي.'),
        `${t('الاسم أو الشركة')}: ${data.get('name') || ''}`,
        `${t('طبيعة النشاط')}: ${data.get('activity') || ''}`,
        `${t('المشكلة أو النتيجة المطلوبة')}: ${data.get('problem') || ''}`,
        `${t('طريقة التعامل الحالية')}: ${data.get('current_solution') || ''}`,
        `${t('الميزانية التقريبية')}: ${data.get('budget') || ''}`,
        `${t('موعد البدء المتوقع')}: ${data.get('timeline') || ''}`,
        `${t('زمن إعداد الملخص')}: ${formattedTime}`,
      ];
      const brief = lines.join('\n');
      briefText.textContent = brief;
      whatsappLink.href = `https://wa.me/201107977823?text=${encodeURIComponent(brief)}`;
      emailLink.href = `mailto:?subject=${encodeURIComponent(t('ملخص مشروع إلى YM'))}&body=${encodeURIComponent(brief)}`;
      preview.hidden = false;
      briefStatus.textContent = t('تم تجهيز الملخص على هذا الجهاز. راجعه واختر نسخًا أو فتح قناة التواصل لإرساله بنفسك.');
      preview.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      briefText.focus({ preventScroll: true });
      document.dispatchEvent(new CustomEvent('ym:brief-generated', {
        detail: { elapsedSeconds },
      }));
    });

    copyButton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(briefText.textContent);
        briefStatus.textContent = t('نُسخ الملخص إلى الحافظة.');
      } catch {
        const selection = document.createRange();
        selection.selectNodeContents(briefText);
        const browserSelection = window.getSelection();
        browserSelection.removeAllRanges();
        browserSelection.addRange(selection);
        briefStatus.textContent = t('تعذّر النسخ التلقائي؛ تم تحديد النص. انسخه باستخدام Ctrl+C أو أمر النسخ في جهازك.');
      }
    });
  }

  // Phase 3: live KPI scenario calculator, using only user-entered local values.
  const kpiForm = document.querySelector('[data-kpi-form]');
  if (kpiForm) {
    const money = () => new Intl.NumberFormat(document.documentElement.lang || 'ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 });
    const currentOutput = document.querySelector('[data-kpi-current-output]');
    const targetOutput = document.querySelector('[data-kpi-target-output]');
    const deltaOutput = document.querySelector('[data-kpi-delta-output]');
    const updateKpi = () => {
      const values = new FormData(kpiForm);
      const leads = Number(values.get('leads')) || 0;
      const currentRate = Number(values.get('current')) || 0;
      const targetRate = Number(values.get('target')) || 0;
      const orderValue = Number(values.get('order')) || 0;
      const current = leads * (currentRate / 100) * orderValue;
      const target = leads * (targetRate / 100) * orderValue;
      currentOutput.textContent = money().format(current);
      targetOutput.textContent = money().format(target);
      deltaOutput.textContent = `${target - current >= 0 ? '+' : '−'}${money().format(Math.abs(target - current))}`;
    };
    kpiForm.addEventListener('input', updateKpi);
    kpiForm.addEventListener('change', updateKpi);
    document.addEventListener('ym:content-updated', updateKpi);
    updateKpi();
  }

  // The estimator displays published USD starting prices from pricing.html, never a quote.
  const serviceSelect = document.querySelector('[data-service-select]');
  if (serviceSelect) {
    const priceOutput = document.querySelector('[data-service-price]');
    const scopeOutput = document.querySelector('[data-service-scope]');
    const money = () => new Intl.NumberFormat(document.documentElement.lang || 'ar-EG', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
    const updateEstimate = () => {
      const option = serviceSelect.selectedOptions[0];
      const price = option.dataset.price;
      const extras = [...document.querySelectorAll('[data-scope-extra]:checked')].map((item) => t(item.value));
      priceOutput.textContent = price ? `${t('يبدأ من')} ${money().format(Number(price))}` : t('يُحدّد بعد مراجعة الموقع والمشكلة');
      const note = extras.length
        ? `${t('احتياجات إضافية للمراجعة:')} ${extras.join('، ')}. ${t('لا تُضاف تكلفة تلقائيًا؛ تُناقش ضمن تحديد النطاق.')}`
        : t('السعر النهائي يتحدد بعد مراجعة المتطلبات والاتفاق على النطاق.');
      scopeOutput.textContent = note;
    };
    serviceSelect.addEventListener('change', updateEstimate);
    document.querySelectorAll('[data-scope-extra]').forEach((checkbox) => checkbox.addEventListener('change', updateEstimate));
    document.addEventListener('ym:content-updated', updateEstimate);
    updateEstimate();
  }

  // A local, disposable task board with pointer drag-and-drop and keyboard-accessible controls.
  const taskBoard = document.querySelector('[data-task-board]');
  const taskForm = document.querySelector('[data-task-form]');
  if (taskBoard && taskForm) {
    const statusNames = { todo: 'قائمة المهام', doing: 'قيد التنفيذ', done: 'مكتمل' };
    let nextTaskId = 1;
    let draggedTaskId = null;
    const updateCounts = () => {
      taskBoard.querySelectorAll('[data-task-column]').forEach((column) => {
        column.querySelector('[data-task-count]').textContent = String(column.querySelectorAll('.task-card').length);
      });
    };
    const makeTask = (title, status = 'todo') => {
      const card = document.createElement('article');
      const id = `ym-task-${nextTaskId++}`;
      card.className = 'task-card';
      card.dataset.taskId = id;
      card.draggable = true;
      const text = document.createElement('p');
      text.textContent = title;
      const moveButton = document.createElement('button');
      moveButton.type = 'button';
      moveButton.dataset.taskNext = '';
      const nextStatus = status === 'todo' ? 'doing' : status === 'doing' ? 'done' : 'todo';
      moveButton.textContent = `${t('انقل إلى')} ${t(statusNames[nextStatus])}`;
      moveButton.setAttribute('aria-label', `${t('انقل إلى')} ${title} ${t(statusNames[nextStatus])}`);
      card.append(text, moveButton);
      taskBoard.querySelector(`[data-task-list="${status}"]`).append(card);
    };
    const placeTask = (card, status) => {
      if (!card || !statusNames[status]) return;
      taskBoard.querySelector(`[data-task-list="${status}"]`).append(card);
      const nextStatus = status === 'todo' ? 'doing' : status === 'doing' ? 'done' : 'todo';
      const button = card.querySelector('[data-task-next]');
      button.textContent = `${t('انقل إلى')} ${t(statusNames[nextStatus])}`;
      button.setAttribute('aria-label', `${t('انقل إلى')} ${card.querySelector('p').textContent} ${t(statusNames[nextStatus])}`);
      updateCounts();
    };

    makeTask('تجميع احتياجات العميل', 'todo');
    makeTask('مراجعة نطاق الحل', 'doing');
    makeTask('تسليم ملخص الخطوة التالية', 'done');
    updateCounts();
    document.addEventListener('ym:content-updated', () => {
      taskBoard.querySelectorAll('.task-card').forEach((card) => {
        const status = card.parentElement.dataset.dropZone;
        const nextStatus = status === 'todo' ? 'doing' : status === 'doing' ? 'done' : 'todo';
        const button = card.querySelector('[data-task-next]');
        if (button) {
          button.textContent = `${t('انقل إلى')} ${t(statusNames[nextStatus])}`;
          button.setAttribute('aria-label', `${t('انقل إلى')} ${card.querySelector('p').textContent} ${t(statusNames[nextStatus])}`);
        }
      });
    });

    taskForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const field = taskForm.elements.task;
      const title = field.value.trim();
      if (!title) return;
      makeTask(title);
      taskForm.reset();
      updateCounts();
      field.focus();
    });

    taskBoard.addEventListener('click', (event) => {
      const button = event.target.closest('[data-task-next]');
      if (!button) return;
      const card = button.closest('.task-card');
      const currentStatus = card.parentElement.dataset.dropZone;
      const nextStatus = currentStatus === 'todo' ? 'doing' : currentStatus === 'doing' ? 'done' : 'todo';
      placeTask(card, nextStatus);
      button.focus();
    });

    taskBoard.addEventListener('dragstart', (event) => {
      const card = event.target.closest('.task-card');
      if (!card) return;
      draggedTaskId = card.dataset.taskId;
      card.classList.add('dragging');
      event.dataTransfer.setData('text/plain', draggedTaskId);
      event.dataTransfer.effectAllowed = 'move';
    });
    taskBoard.addEventListener('dragend', (event) => {
      event.target.closest('.task-card')?.classList.remove('dragging');
      taskBoard.querySelectorAll('.task-list').forEach((zone) => zone.classList.remove('drag-over'));
      draggedTaskId = null;
    });
    taskBoard.querySelectorAll('[data-drop-zone]').forEach((zone) => {
      zone.addEventListener('dragover', (event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        zone.classList.add('drag-over');
      });
      zone.addEventListener('dragleave', (event) => {
        if (!zone.contains(event.relatedTarget)) zone.classList.remove('drag-over');
      });
      zone.addEventListener('drop', (event) => {
        event.preventDefault();
        zone.classList.remove('drag-over');
        const id = event.dataTransfer.getData('text/plain') || draggedTaskId;
        const card = [...taskBoard.querySelectorAll('.task-card')].find((item) => item.dataset.taskId === id);
        placeTask(card, zone.dataset.dropZone);
      });
    });
  }

  // Existing Solution Finder (kept unchanged).
  const finder = document.querySelector('[data-solution-finder]');
  if (!finder) return;

  const form = finder.querySelector('[data-solver-form]');
  const steps = [...finder.querySelectorAll('[data-step]')];
  const nextButton = finder.querySelector('[data-solver-next]');
  const backButton = finder.querySelector('[data-solver-back]');
  const progressText = finder.querySelector('[data-solver-progress]');
  const progressBar = finder.querySelector('[data-solver-bar]');
  const result = finder.querySelector('[data-solver-result]');
  const resultTitle = finder.querySelector('[data-solver-result-title]');
  const resultText = finder.querySelector('[data-solver-result-text]');
  const restartButton = finder.querySelector('[data-solver-restart]');
  let currentStep = 0;
  let finderStarted = false;

  form.addEventListener('change', (event) => {
    if (event.target.matches('input[type="radio"]') && !finderStarted) {
      finderStarted = true;
      trackEvent('solution_finder_start');
    }
  });

  const recommendations = {
    presence: {
      title: 'ابدأ بصفحة هبوط أو موقع تعريفي',
      text: 'نقطة البداية الأنسب هي حضور رقمي واضح يشرح نشاطك ويجعل التواصل مع العملاء أسهل، مع نطاق صغير يمكن تطويره لاحقًا.',
    },
    operations: {
      title: 'ابدأ بلوحة تحكم أو نموذج تشغيل',
      text: 'يبدو أن أكبر فرصة هي تنظيم الطلبات أو البيانات أو الفريق في واجهة واحدة بدل الاعتماد على ملفات وقنوات متفرقة.',
    },
    commerce: {
      title: 'ابدأ بمسار مبيعات رقمي واضح',
      text: 'نقترح ترتيب عرض المنتجات أو الخدمات واستقبال الطلبات أولًا، ثم تحديد ما يحتاج إلى متجر أو أدوات تشغيل أوسع.',
    },
    education: {
      title: 'ابدأ بمنصة محتوى أو صفحة تعريف مركزة',
      text: 'يمكن البدء بواجهة توضّح المحتوى أو البرنامج، ثم إضافة إدارة المستخدمين والتقدم حسب حجم الاستخدام الفعلي.',
    },
  };

  const getAnswers = () => Object.fromEntries(new FormData(form).entries());

  const chooseRecommendation = (answers) => {
    if (answers.activity === 'commerce') return recommendations.commerce;
    if (answers.activity === 'education') return recommendations.education;
    if (answers.stage === 'manual' || answers.users === 'medium' || answers.users === 'large' || answers.volume === 'high' || answers.volume === 'very-high') return recommendations.operations;
    return recommendations.presence;
  };

  const renderStep = () => {
    steps.forEach((step, index) => {
      step.hidden = index !== currentStep;
    });
    const number = currentStep + 1;
    progressText.textContent = `${t('السؤال')} ${number} ${t('من')} ${steps.length}`;
    progressBar.style.width = `${(number / steps.length) * 100}%`;
    backButton.hidden = currentStep === 0;
    nextButton.textContent = currentStep === steps.length - 1 ? t('اعرض الاقتراح') : t('التالي');
  };

  const showResult = () => {
    const recommendation = chooseRecommendation(getAnswers());
    trackEvent('solution_finder_complete');
    resultTitle.textContent = t(recommendation.title);
    resultText.textContent = t(recommendation.text);
    form.hidden = true;
    finder.querySelector('.solver-progress').hidden = true;
    result.hidden = false;
  };

  nextButton.addEventListener('click', () => {
    const currentAnswer = steps[currentStep].querySelector('input:checked');
    if (!currentAnswer) {
      steps[currentStep].querySelector('input')?.focus();
      return;
    }
    if (currentStep === steps.length - 1) {
      showResult();
      return;
    }
    currentStep += 1;
    renderStep();
    steps[currentStep].querySelector('input')?.focus();
  });

  backButton.addEventListener('click', () => {
    if (currentStep === 0) return;
    currentStep -= 1;
    renderStep();
    steps[currentStep].querySelector('input')?.focus();
  });

  restartButton.addEventListener('click', () => {
    form.reset();
    currentStep = 0;
    finderStarted = false;
    form.hidden = false;
    finder.querySelector('.solver-progress').hidden = false;
    result.hidden = true;
    renderStep();
    steps[0].querySelector('input')?.focus();
  });

  document.addEventListener('ym:content-updated', () => {
    renderStep();
    if (!result.hidden) showResult();
  });
  renderStep();
})();

// Phase 5/6: complete page translation, accessible language controls, and offline shell.
(() => {
  'use strict';
  const root = document.documentElement;
  const languageMenu = document.querySelector('.language-menu');
  const languageButtons = [...document.querySelectorAll('[data-language]')];
  const themeButton = document.querySelector('[data-theme-toggle]');
  const themeColor = document.querySelector('[data-theme-color]');
  const themeLogos = [...document.querySelectorAll('[data-theme-logo]')];
  const supported = ['ar', 'en', 'fr', 'zh', 'de', 'es', 'fa', 'tr'];
  const languages = {
    ar: { name: 'العربية', code: 'AR', dir: 'rtl' },
    en: { name: 'English', code: 'EN', dir: 'ltr' },
    fr: { name: 'Français', code: 'FR', dir: 'ltr' },
    zh: { name: '中文', code: 'ZH', dir: 'ltr' },
    de: { name: 'Deutsch', code: 'DE', dir: 'ltr' },
    es: { name: 'Español', code: 'ES', dir: 'ltr' },
    fa: { name: 'فارسی', code: 'FA', dir: 'rtl' },
    tr: { name: 'Türkçe', code: 'TR', dir: 'ltr' },
  };
  let dictionaries = null;
  let activeLanguage = 'ar';
  const pageTitleSource = document.title;
  const textSources = new WeakMap();
  const attributeSources = new WeakMap();
  const translatableAttributes = ['aria-label', 'title', 'placeholder', 'alt', 'content'];
  const ignoredTags = new Set(['SCRIPT', 'STYLE']);

  const isTranslatableText = (node) => {
    const parent = node.parentElement;
    if (!parent || ignoredTags.has(parent.tagName) || parent.closest('.language-options')) return false;
    const value = node.nodeValue.trim();
    return Boolean(value) && value !== '☰' && value !== '⌄' && value !== '×' && !/^[0-9©]+$/.test(value);
  };
  const captureSources = () => {
    const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (isTranslatableText(node) && !textSources.has(node)) textSources.set(node, node.nodeValue.trim());
    }
    document.querySelectorAll('*').forEach((element) => {
      translatableAttributes.forEach((attribute) => {
        const value = element.getAttribute(attribute);
        if (value && !value.startsWith('#') && value !== 'width=device-width, initial-scale=1') {
          const source = attributeSources.get(element) || {};
          source[attribute] = value;
          attributeSources.set(element, source);
        }
      });
    });
  };
  const translateNode = (node, dictionary) => {
    const source = textSources.get(node);
    if (!source) return;
    const translated = dictionary?.[source];
    if (typeof translated !== 'string') return;
    const leading = node.nodeValue.match(/^\s*/)?.[0] || '';
    const trailing = node.nodeValue.match(/\s*$/)?.[0] || '';
    node.nodeValue = `${leading}${translated}${trailing}`;
  };
  const translateAttributes = (dictionary) => {
    attributeSources.forEach?.(() => {});
    document.querySelectorAll('*').forEach((element) => {
      const sources = attributeSources.get(element);
      if (!sources) return;
      Object.entries(sources).forEach(([attribute, source]) => {
        if (dictionary?.[source]) element.setAttribute(attribute, dictionary[source]);
      });
    });
  };
  let isApplyingTranslation = false;
  const translatePage = (dictionary) => {
    if (isApplyingTranslation) return;
    isApplyingTranslation = true;
    const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) translateNode(node, dictionary);
    translateAttributes(dictionary);
    isApplyingTranslation = false;
  };
  const updateLanguageControl = (lang) => {
    const info = languages[lang];
    const name = document.querySelector('[data-current-language]');
    const code = document.querySelector('[data-current-code]');
    if (name) name.textContent = info.name;
    if (code) code.textContent = info.code;
    languageButtons.forEach((button) => button.setAttribute('aria-current', String(button.dataset.language === lang)));
  };
  const updateThemeButton = () => {
    const dark = root.dataset.theme !== 'light';
    const dictionary = dictionaries?.[activeLanguage] || {};
    if (themeButton) {
      const source = dark ? 'الوضع الفاتح' : 'الوضع الداكن';
      themeButton.textContent = dictionary[source] || source;
      themeButton.setAttribute('aria-pressed', String(dark));
    }
    if (themeColor) themeColor.content = dark ? '#05070B' : '#ffffff';
    themeLogos.forEach((logo) => {
      const source = dark ? logo.dataset.logoDark : logo.dataset.logoLight;
      if (source && logo.getAttribute('src') !== source) logo.src = source;
    });
  };
  const setTheme = (theme) => {
    root.dataset.theme = theme === 'light' ? 'light' : 'dark';
    try { localStorage.setItem('ym-theme', root.dataset.theme); } catch (error) { /* private mode */ }
    updateThemeButton();
  };
  themeButton?.addEventListener('click', () => setTheme(root.dataset.theme === 'light' ? 'dark' : 'light'));

  const refreshLanguage = () => {
    if (dictionaries) {
      captureSources();
      translatePage(dictionaries[activeLanguage] || {});
      updateThemeButton();
    }
  };
  window.ymRefreshLanguage = refreshLanguage;
  const applyLanguage = (lang, persist = true) => {
    const selected = supported.includes(lang) ? lang : 'ar';
    activeLanguage = selected;
    const dictionary = dictionaries?.[selected] || {};
    root.lang = selected;
    root.dir = languages[selected].dir;
    document.body.dir = languages[selected].dir;
    translatePage(dictionary);
    updateLanguageControl(selected);
    updateThemeButton();
    document.title = dictionary[pageTitleSource] || pageTitleSource;
    document.dispatchEvent(new CustomEvent('ym:content-updated'));
    if (persist) { try { localStorage.setItem('ym-language', selected); } catch (error) { /* private mode */ } }
  };

  window.ymTranslate = (source) => dictionaries?.[activeLanguage]?.[source] || source;
  window.ymCurrentLanguage = () => activeLanguage;

  captureSources();
  document.addEventListener('ym:content-updated', refreshLanguage);
  fetch('./translations.json', { cache: 'no-store' })
    .then((response) => response.json())
    .then((data) => {
      dictionaries = data;
      let stored = 'ar';
      try { stored = localStorage.getItem('ym-language') || (supported.includes((navigator.language || '').slice(0, 2)) ? (navigator.language || '').slice(0, 2) : 'ar'); } catch (error) { /* private mode */ }
      applyLanguage(stored, false);
    })
    .catch(() => { dictionaries = { ar: {} }; applyLanguage('ar', false); });

  languageButtons.forEach((button) => button.addEventListener('click', () => {
    applyLanguage(button.dataset.language);
    if (languageMenu) languageMenu.open = false;
  }));
  languageMenu?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { languageMenu.open = false; languageMenu.querySelector('summary')?.focus(); }
  });
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
})();
