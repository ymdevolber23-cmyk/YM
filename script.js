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

  const leadForm = document.querySelector('[data-ym-lead-form]');
  if (leadForm) {
    leadForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(leadForm);
      const lines = [
        'مرحبًا YM، أريد مناقشة مشروع جديد.',
        `الاسم: ${data.get('name') || ''}`,
        `الخدمة: ${data.get('service') || ''}`,
        `الميزانية التقريبية: ${data.get('budget') || ''}`,
        `المدة المستهدفة: ${data.get('timeline') || ''}`,
        `التفاصيل: ${data.get('details') || ''}`,
      ];
      const url = `https://wa.me/201107977823?text=${encodeURIComponent(lines.join('\n'))}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    });
  }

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
