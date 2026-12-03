(() => {
  'use strict';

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
    const markInteraction = () => {
      if (firstInteractionAt === null) firstInteractionAt = performance.now();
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
      const formattedTime = `${Math.floor(elapsedSeconds / 60)} دقيقة و${elapsedSeconds % 60} ثانية`;
      const lines = [
        'مرحبًا YM، أود مناقشة مشروع أو احتياج رقمي.',
        `الاسم أو الشركة: ${data.get('name') || ''}`,
        `طبيعة النشاط: ${data.get('activity') || ''}`,
        `المشكلة أو النتيجة المطلوبة: ${data.get('problem') || ''}`,
        `طريقة التعامل الحالية: ${data.get('current_solution') || ''}`,
        `الميزانية التقريبية: ${data.get('budget') || ''}`,
        `موعد البدء المتوقع: ${data.get('timeline') || ''}`,
        `زمن إعداد الملخص: ${formattedTime}`,
      ];
      const brief = lines.join('\n');
      briefText.textContent = brief;
      whatsappLink.href = `https://wa.me/201107977823?text=${encodeURIComponent(brief)}`;
      emailLink.href = `mailto:?subject=${encodeURIComponent('ملخص مشروع إلى YM')}&body=${encodeURIComponent(brief)}`;
      preview.hidden = false;
      briefStatus.textContent = 'تم تجهيز الملخص على هذا الجهاز. راجعه واختر نسخًا أو فتح قناة التواصل لإرساله بنفسك.';
      preview.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      briefText.focus({ preventScroll: true });
      document.dispatchEvent(new CustomEvent('ym:brief-generated', {
        detail: { elapsedSeconds },
      }));
    });

    copyButton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(briefText.textContent);
        briefStatus.textContent = 'نُسخ الملخص إلى الحافظة.';
      } catch {
        const selection = document.createRange();
        selection.selectNodeContents(briefText);
        const browserSelection = window.getSelection();
        browserSelection.removeAllRanges();
        browserSelection.addRange(selection);
        briefStatus.textContent = 'تعذّر النسخ التلقائي؛ تم تحديد النص. انسخه باستخدام Ctrl+C أو أمر النسخ في جهازك.';
      }
    });
  }

  // Phase 3: live KPI scenario calculator, using only user-entered local values.
  const kpiForm = document.querySelector('[data-kpi-form]');
  if (kpiForm) {
    const money = new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 });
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
      currentOutput.textContent = money.format(current);
      targetOutput.textContent = money.format(target);
      deltaOutput.textContent = `${target - current >= 0 ? '+' : '−'}${money.format(Math.abs(target - current))}`;
    };
    kpiForm.addEventListener('input', updateKpi);
    kpiForm.addEventListener('change', updateKpi);
    updateKpi();
  }

  // The estimator displays the published starting prices from pricing.html, never a quote.
  const serviceSelect = document.querySelector('[data-service-select]');
  if (serviceSelect) {
    const priceOutput = document.querySelector('[data-service-price]');
    const scopeOutput = document.querySelector('[data-service-scope]');
    const money = new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 });
    const updateEstimate = () => {
      const option = serviceSelect.selectedOptions[0];
      const price = option.dataset.price;
      const extras = [...document.querySelectorAll('[data-scope-extra]:checked')].map((item) => item.value);
      priceOutput.textContent = price ? `يبدأ من ${money.format(Number(price))}` : 'يُحدّد بعد مراجعة الموقع والمشكلة';
      const note = extras.length
        ? `احتياجات إضافية للمراجعة: ${extras.join('، ')}. لا تُضاف تكلفة تلقائيًا؛ تُناقش ضمن تحديد النطاق.`
        : 'السعر النهائي يتحدد بعد مراجعة المتطلبات والاتفاق على النطاق.';
      scopeOutput.textContent = note;
    };
    serviceSelect.addEventListener('change', updateEstimate);
    document.querySelectorAll('[data-scope-extra]').forEach((checkbox) => checkbox.addEventListener('change', updateEstimate));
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
      moveButton.textContent = `انقل إلى ${statusNames[nextStatus]}`;
      moveButton.setAttribute('aria-label', `انقل المهمة: ${title} إلى ${statusNames[nextStatus]}`);
      card.append(text, moveButton);
      taskBoard.querySelector(`[data-task-list="${status}"]`).append(card);
    };
    const placeTask = (card, status) => {
      if (!card || !statusNames[status]) return;
      taskBoard.querySelector(`[data-task-list="${status}"]`).append(card);
      const nextStatus = status === 'todo' ? 'doing' : status === 'doing' ? 'done' : 'todo';
      const button = card.querySelector('[data-task-next]');
      button.textContent = `انقل إلى ${statusNames[nextStatus]}`;
      button.setAttribute('aria-label', `انقل المهمة: ${card.querySelector('p').textContent} إلى ${statusNames[nextStatus]}`);
      updateCounts();
    };

    makeTask('تجميع احتياجات العميل', 'todo');
    makeTask('مراجعة نطاق الحل', 'doing');
    makeTask('تسليم ملخص الخطوة التالية', 'done');
    updateCounts();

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
    progressText.textContent = `السؤال ${number} من ${steps.length}`;
    progressBar.style.width = `${(number / steps.length) * 100}%`;
    backButton.hidden = currentStep === 0;
    nextButton.textContent = currentStep === steps.length - 1 ? 'اعرض الاقتراح' : 'التالي';
  };

  const showResult = () => {
    const recommendation = chooseRecommendation(getAnswers());
    resultTitle.textContent = recommendation.title;
    resultText.textContent = recommendation.text;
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
    form.hidden = false;
    finder.querySelector('.solver-progress').hidden = false;
    result.hidden = true;
    renderStep();
    steps[0].querySelector('input')?.focus();
  });

  renderStep();
})();


// Phase 5/6: theme, accessible language switcher, and limited offline shell.
(() => {
  'use strict';
  const root = document.documentElement;
  const themeButton = document.querySelector('[data-theme-toggle]');
  const themeColor = document.querySelector('[data-theme-color]');
  const languageMenu = document.querySelector('.language-menu');
  const languageLabel = document.querySelector('[data-current-language]');
  const languageButtons = [...document.querySelectorAll('[data-language]')];
  const supported = ['ar', 'en', 'fr', 'zh', 'de', 'es', 'fa', 'tr'];
  const directionFor = (lang) => ['ar', 'fa'].includes(lang) ? 'rtl' : 'ltr';
  const browserLanguage = (navigator.language || 'ar').slice(0, 2).toLowerCase();

  const updateThemeButton = () => {
    const dark = root.dataset.theme !== 'light';
    if (themeButton) {
      themeButton.textContent = dark ? 'الوضع الفاتح' : 'الوضع الداكن';
      themeButton.setAttribute('aria-pressed', String(dark));
    }
    if (themeColor) themeColor.content = dark ? '#05070B' : '#ffffff';
  };
  const setTheme = (theme) => {
    root.dataset.theme = theme === 'light' ? 'light' : 'dark';
    try { localStorage.setItem('ym-theme', root.dataset.theme); } catch (error) { /* private mode */ }
    updateThemeButton();
  };
  themeButton?.addEventListener('click', () => setTheme(root.dataset.theme === 'light' ? 'dark' : 'light'));
  updateThemeButton();

  const applyLanguage = async (lang, persist = true) => {
    const selected = supported.includes(lang) ? lang : 'ar';
    try {
      const response = await fetch(`${selected}.json`);
      const strings = await response.json();
      root.lang = selected;
      root.dir = directionFor(selected);
      document.body.dir = root.dir;
      languageLabel && (languageLabel.textContent = selected.toUpperCase());
      document.title = selected === 'ar' ? document.title : `YM | ${strings.name}`;
      languageButtons.forEach((button) => button.setAttribute('aria-current', String(button.dataset.language === selected)));
      // Shared chrome is intentionally translated without replacing page-specific content.
      const navLinks = document.querySelectorAll('.nav a');
      const navKeys = ['nav_home', 'nav_about', 'nav_services', 'nav_portfolio', 'nav_pricing', 'nav_contact'];
      navLinks.forEach((link, index) => { if (strings[navKeys[index]]) link.textContent = strings[navKeys[index]]; });
      const contactLink = document.querySelector('.topline a');
      if (contactLink && strings.contact) contactLink.textContent = strings.contact;
      if (persist) { try { localStorage.setItem('ym-language', selected); } catch (error) { /* private mode */ } }
    } catch (error) { /* Keep Arabic fallback when a translation file is unavailable. */ }
  };
  languageButtons.forEach((button) => button.addEventListener('click', () => {
    applyLanguage(button.dataset.language);
    if (languageMenu) languageMenu.open = false;
  }));
  languageMenu?.addEventListener('keydown', (event) => { if (event.key === 'Escape') { languageMenu.open = false; languageMenu.querySelector('summary').focus(); } });
  let storedLanguage = 'ar';
  try { storedLanguage = localStorage.getItem('ym-language') || (supported.includes(browserLanguage) ? browserLanguage : 'ar'); } catch (error) { storedLanguage = 'ar'; }
  applyLanguage(storedLanguage, false);

  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
})();
