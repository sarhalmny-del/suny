(function () {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  const keys = {
    dashboard: ['لوحة التحكم','Dashboard'],
    children: ['أطفالي','My children'],
    'health-records': ['السجل الصحي','Health records'],
    vaccinations: ['التطعيمات','Vaccinations'],
    appointments: ['المواعيد الطبية','Appointments'],
    'health-guides': ['الإرشادات الصحية','Health guides'],
    community: ['المجتمع','Community'],
    notifications: ['الإشعارات','Notifications'],
    growth: ['سجل النمو','Growth'],
    'ai-symptoms': ['تحليل الأعراض بالذكاء الاصطناعي','AI Symptom Analysis'],
    settings: ['إعدادات الحساب','Settings'],
    privacy: ['سياسة الخصوصية','Privacy policy']
  };

  const defaults = {
    children: [
      {name:'ليان',date:'2021-05-12',details:'ملف الطفل'},
      {name:'سلمان',date:'2023-02-20',details:'ملف الطفل'}
    ],
    'health-records': [
      {name:'زيارة طبيب الأطفال',date:'2026-10-20',details:'متابعة دورية'}
    ],
    vaccinations: [
      {name:'الجرعة القادمة',date:'2026-12-01',details:'يرجى مراجعة المختص والجدول المعتمد'}
    ],
    appointments: [
      {name:'موعد متابعة',date:'2026-11-20',details:'عيادة الأطفال'}
    ],
    'health-guides': [
      {name:'التغذية الصحية للأطفال',date:'2026-10-01',details:'إرشادات ومعلومات تثقيفية'}
    ],
    community: [
      {name:'مرحبًا بكم في مجتمع SUNY',date:'2026-11-01',details:'تبادلوا الخبرات باحترام، ولا تشاركوا بيانات الأطفال الخاصة.'}
    ],
    notifications: [
      {name:'تذكير بموعد طبي',date:'2026-11-13',details:'راجعي تقويم المواعيد الطبية.'},
      {name:'مرحبًا بك في SUNY',date:'2026-11-13',details:'ابدئي بإضافة ملف طفلك.'}
    ],
    growth: [
      {name:'قياس الطول والوزن',date:'2026-10-20',details:'أضيفي القياسات لمتابعة النمو.'}
    ],
    symptomRecords: []
  };

  let locale = localStorage.getItem('suny-html-locale') || 'ar';
  let page = 'dashboard';
  let currentUser = localStorage.getItem('suny-html-user') || 'ولي الأمر';
  let records = JSON.parse(localStorage.getItem('suny-html-records') || 'null') || defaults;
  let activeCollection = 'children';
  let healthRecordFilter = 'all';
  let healthGuideFilter = 'all';

  records.aiDevelopment ||= [];
  records.symptomRecords ||= [];
  records.communityPosts ||= [];
  records.vaccinationStatus ||= {};
  let aiSelectedChild = '';

  const developmentSkills = [
    {key:'motor',ar:'المهارات الحركية',en:'Motor skills',icon:'🏃'},
    {key:'language',ar:'المهارات اللغوية',en:'Language skills',icon:'💬'},
    {key:'social',ar:'المهارات الاجتماعية',en:'Social skills',icon:'🤝'},
    {key:'cognitive',ar:'المهارات الإدراكية',en:'Cognitive skills',icon:'🧩'}
  ];

  function childAgeMonths(date) {
    if (!date) return '';
    const birth = new Date(date + 'T12:00:00');
    if (Number.isNaN(birth.getTime())) return '';
    const now = new Date();

    return Math.max(
      0,
      (now.getFullYear()-birth.getFullYear())*12 +
      now.getMonth()-birth.getMonth() -
      (now.getDate()<birth.getDate()?1:0)
    );
  }

  function ageLabel(months) {
    if (months === '' || months == null || !Number.isFinite(Number(months))) return '—';

    const m = Number(months);

    if (locale === 'ar') {
      if (m < 12) return `${m} شهر`;

      const years = Math.floor(m/12);
      const rest = m%12;

      return `${years} سنة${rest ? ` و${rest} شهر` : ''}`;
    }

    return m < 12
      ? `${m} months`
      : `${Math.floor(m/12)} years${m%12 ? ` ${m%12} months` : ''}`;
  }

  function averageScore(item) {
    const values = developmentSkills.map(
      skill => Number(item.skills?.[skill.key] || 0)
    );

    return values.reduce((sum,value)=>sum+value,0) / values.length;
  }

  function progressPercent(value) {
    return Math.max(0,Math.min(100,(Number(value)||0)*20));
  }

  function skillLabel(value) {
    if (locale === 'ar') {
      return value <= 1 ? 'يحتاج دعمًا' :
        value === 2 ? 'بداية اكتساب' :
        value === 3 ? 'يتطور' :
        value === 4 ? 'جيد' : 'مستقل';
    }

    return value <= 1 ? 'Needs support' :
      value === 2 ? 'Emerging' :
      value === 3 ? 'Developing' :
      value === 4 ? 'Good' : 'Independent';
  }

  const activityIdeas = {
    motor: [
      {
        icon:'🧱',
        titleAr:'بناء المكعبات',
        titleEn:'Build with blocks',
        descAr:'شجعي الطفل على تكديس المكعبات وترتيبها ثم هدمها بأمان.',
        descEn:'Encourage stacking and arranging blocks, then safely knocking them down.',
        fitAr:'التوازن والتناسق',
        fitEn:'Balance and coordination'
      },
      {
        icon:'⚽',
        titleAr:'لعبة رمي الكرة',
        titleEn:'Ball play',
        descAr:'تبادلا تمرير كرة خفيفة أو دحرجتها بينكما.',
        descEn:'Take turns rolling or gently tossing a soft ball.',
        fitAr:'الحركة والتناسق',
        fitEn:'Movement and coordination'
      },
      {
        icon:'🎨',
        titleAr:'الرسم والتلوين',
        titleEn:'Drawing and coloring',
        descAr:'استخدمي أوراقًا وألوانًا آمنة مناسبة لعمر الطفل.',
        descEn:'Use paper and age-appropriate, child-safe coloring tools.',
        fitAr:'التحكم باليد',
        fitEn:'Hand control'
      }
    ],

    language: [
      {
        icon:'📚',
        titleAr:'قراءة قصة قصيرة',
        titleEn:'Read a short story',
        descAr:'اقرئي قصة مصورة واطلبي منه تسمية الأشياء أو وصف الصور.',
        descEn:'Read a picture book and invite the child to name or describe things.',
        fitAr:'المفردات والتعبير',
        fitEn:'Vocabulary and expression'
      },
      {
        icon:'🎵',
        titleAr:'الأغاني والتكرار',
        titleEn:'Songs and repetition',
        descAr:'رددا أغنية بسيطة مع كلمات وحركات مناسبة للعمر.',
        descEn:'Repeat a simple song with age-appropriate words and gestures.',
        fitAr:'الاستماع والكلمات',
        fitEn:'Listening and words'
      },
      {
        icon:'🗣️',
        titleAr:'احكِ لي عن يومك',
        titleEn:'Talk about your day',
        descAr:'اطرحي أسئلة بسيطة وانتظري إجابة الطفل دون استعجال.',
        descEn:'Ask simple questions and give the child time to respond.',
        fitAr:'المحادثة',
        fitEn:'Conversation'
      }
    ],

    social: [
      {
        icon:'🧸',
        titleAr:'اللعب التبادلي',
        titleEn:'Take-turn play',
        descAr:'العبي معه لعبة يتناوب فيها كل منكما على الدور.',
        descEn:'Play a simple game where you take turns.',
        fitAr:'انتظار الدور والتفاعل',
        fitEn:'Turn-taking and interaction'
      },
      {
        icon:'🧩',
        titleAr:'حل لعبة معًا',
        titleEn:'Solve a puzzle together',
        descAr:'شاركيه تركيب أحجية بسيطة مع التشجيع والتعاون.',
        descEn:'Work together on a simple puzzle, encouraging cooperation.',
        fitAr:'التعاون والمشاركة',
        fitEn:'Cooperation and sharing'
      },
      {
        icon:'😊',
        titleAr:'تسمية المشاعر',
        titleEn:'Name emotions',
        descAr:'تحدثا عن المشاعر باستخدام صور الوجوه والمواقف اليومية.',
        descEn:'Talk about feelings using faces and everyday situations.',
        fitAr:'فهم المشاعر',
        fitEn:'Understanding emotions'
      }
    ],

    cognitive: [
      {
        icon:'🔺',
        titleAr:'فرز الأشكال والألوان',
        titleEn:'Sort shapes and colors',
        descAr:'اطلبي منه تجميع الأشياء المتشابهة في اللون أو الشكل.',
        descEn:'Invite the child to group objects by color or shape.',
        fitAr:'التصنيف والانتباه',
        fitEn:'Sorting and attention'
      },
      {
        icon:'🧩',
        titleAr:'أحجية مناسبة للعمر',
        titleEn:'Age-appropriate puzzle',
        descAr:'اختاري أحجية بسيطة وشجعيه على تجربة أكثر من طريقة.',
        descEn:'Choose a simple puzzle and encourage trying different approaches.',
        fitAr:'حل المشكلات',
        fitEn:'Problem solving'
      },
      {
        icon:'🔍',
        titleAr:'لعبة البحث',
        titleEn:'Find and discover',
        descAr:'اطلبي منه البحث عن غرض بلون أو شكل معين في الغرفة.',
        descEn:'Ask the child to find an object with a certain color or shape.',
        fitAr:'الذاكرة والانتباه',
        fitEn:'Memory and attention'
      }
    ]
  };

  function getChildAssessments(childName) {
    return (records.aiDevelopment || [])
      .filter(item => item.childName === childName)
      .sort((a,b) => String(a.date).localeCompare(String(b.date)));
  }

  const t = (ar, en) => locale === 'ar' ? ar : en;
  // Translation for default notifications and health records
const recordTranslations = {
  'زيارة طبيب الأطفال': 'Pediatrician visit',
  'متابعة دورية': 'Routine follow-up',

  'تذكير بموعد طبي': 'Medical appointment reminder',
  'راجعي تقويم المواعيد الطبية.': 'Please check the medical appointments calendar.',

  'مرحبًا بك في SUNY': 'Welcome to SUNY',
  'ابدئي بإضافة ملف طفلك.': 'Start by adding your child’s profile.',

  'ملف الطفل': 'Child profile',

  'موعد متابعة': 'Follow-up appointment',
  'عيادة الأطفال': 'Pediatric clinic',

  'الجرعة القادمة': 'Next dose',
  'يرجى مراجعة المختص والجدول المعتمد':
    'Please consult a healthcare professional and follow the recommended schedule.',

  'قياس الطول والوزن': 'Height and weight measurement',
  'أضيفي القياسات لمتابعة النمو.': 'Add measurements to track growth.'
};

function localizedRecordText(item, field) {
  if (!item) return '';

  if (locale === 'ar') {
    return item[field] || '';
  }

  const englishField = `${field}En`;

  if (item[englishField]) {
    return item[englishField];
  }

  const value = item[field] || '';

  return recordTranslations[value] || value;
}

  const save = () =>
    localStorage.setItem('suny-html-records', JSON.stringify(records));

  const title = (key) =>
    keys[key] ? keys[key][locale === 'ar' ? 0 : 1] : key;

  const dateText = (v) =>
    v ? new Date(v + 'T12:00:00').toLocaleDateString(
      locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB'
    ) : '—';

  function applyLanguage() {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';

    $$('[data-ar][data-en]').forEach(el => {
      el.textContent = locale === 'ar' ? el.dataset.ar : el.dataset.en;
    });

    $('#languageButton').innerHTML =
      '◎ <span>' + t('English','العربية') + '</span>';

    $('#workspaceLabel').textContent =
      t('مساحة عائلتك','YOUR FAMILY SPACE');

    $('#crumbLabel').textContent = title(page);
    $('#userName').textContent = currentUser;
    $('#userAvatar').textContent = currentUser.trim().slice(0,1) || 'S';

    render();
  }

  function statsCard(icon, value, label, tone='') {
    return `
      <div class="stat-card">
        <div class="stat-icon ${tone}">${icon}</div>
        <div>
          <div class="stat-value">${value}</div>
          <div class="stat-label">${label}</div>
        </div>
      </div>`;
  }

  function dashboard() {
    const childCount = records.children.length;
    const upcoming = records.vaccinations.length;
    const recCount = records['health-records'].length;
    const unread = records.notifications.length;

    return `
      <div class="page-heading">
        <div>
          <div class="eyebrow">
            ${t('معًا، نعتني بأجمل ما في حياتك','A LITTLE CARE GOES A LONG WAY')}
          </div>
          <h1>${t('لوحة التحكم','Dashboard')}</h1>
        </div>
        <span class="muted" style="font-size:11px">
          ${new Date().toLocaleDateString(locale==='ar'?'ar-SA-u-ca-gregory':'en-GB')}
        </span>
      </div>

      <section class="hero">
        <div class="hero-copy">
          <span class="hero-kicker">
            ♡ ${t('صحتهم، طمأنينتك','Their health, your peace of mind')}
          </span>
          <h1>${t('مرحبًا','Welcome')} ${currentUser.split(' ')[0]} 👋</h1>
          <p>
            ${t(
              'تابع صحة أطفالك ومواعيد تطعيماتهم من مكان واحد',
              'Keep your children’s health and vaccination appointments together in one place.'
            )}
          </p>
          <span class="hero-tag">
            ♧ ${t('خصوصية طفلك أولويتنا','Your child’s privacy comes first')}
          </span>
        </div>
        <div class="hero-art" style="display:grid;place-items:center;font-size:90px;color:#b83272">
          ♡
        </div>
      </section>

      <div class="stats-grid">
        ${statsCard('♧',childCount,t('أطفال مسجلون','Registered children'))}
        ${statsCard('✚',upcoming,t('التطعيمات القادمة','Upcoming vaccinations'),'green')}
        ${statsCard('▤',recCount,t('سجلات صحية','Health records'),'blue')}
        ${statsCard('♧',unread,t('تنبيهات جديدة','New notifications'),'purple')}
      </div>

      <div class="dashboard-grid">
        <div class="stack">
          <section class="card">
            <div class="section-head">
              <h2>♧ ${t('أطفالي','My children')}</h2>
              <button class="text-link" data-page="children">
                ${t('عرض الكل','View all')} ‹
              </button>
            </div>

            <div class="child-cards">
              ${records.children.slice(0,2).map(c=>`
                <div class="child-card">
                  <span class="child-dot"></span>
                  <span class="avatar">${escapeHtml(c.name.slice(0,1))}</span>
                  <h3>${escapeHtml(c.name)}</h3>
                  <p>${escapeHtml(c.details || t('ملف الطفل','Child profile'))}</p>
                  <button class="action-btn secondary" data-page="children">
                    ${t('عرض الملف','View profile')} ↗
                  </button>
                </div>
              `).join('')}

              <button class="add-child-tile" data-add="children">
                <span class="plus-circle">＋</span>
                ${t('إضافة طفل','Add child')}
                <small>${t('خطوة صغيرة، رعاية أكبر','A little profile. A lot of care.')}</small>
              </button>
            </div>
          </section>

          <section class="card">
            <div class="section-head">
              <h2>✚ ${t('التطعيمات القادمة','Upcoming vaccinations')}</h2>
              <button class="text-link" data-page="vaccinations">
                ${t('عرض الكل','View all')} ‹
              </button>
            </div>
            ${table('vaccinations',true)}
          </section>
        </div>

        <div class="stack">
          <section class="card">
            <div class="section-head">
              <h2>♧ ${t('آخر التنبيهات','Recent notifications')}</h2>
              <button class="text-link" data-page="notifications">
                ${t('عرض الكل','View all')}
              </button>
            </div>

            ${records.notifications.slice(0,3).map(n=>`
              <div class="notification-item">
                <span class="notification-icon">♧</span>
                <div>
<strong>${escapeHtml(localizedRecordText(n, 'name'))}</strong>
<p>${escapeHtml(localizedRecordText(n, 'details'))}</p>
                  <small>${dateText(n.date)}</small>
                </div>
              </div>
            `).join('')}
          </section>

          <section class="card">
            <div class="section-head">
              <h2>✧ ${t('مساعد SUNY','SUNY assistant')}</h2>
            </div>
            <p>
              ${t(
                'يمكنك تسجيل أعراض طفلك والحصول على إرشادات أولية بمساعدة الذكاء الاصطناعي.',
                'Record your child’s symptoms and receive preliminary guidance with AI support.'
              )}
            </p>
            <button class="action-btn" data-page="ai-symptoms">
              ${t('تحليل الأعراض','Analyze symptoms')} ←
            </button>
          </section>
        </div>
      </div>`;
  }

  function escapeHtml(value) {    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&':'&amp;',
      '<':'&lt;',
      '>':'&gt;',
      '"':'&quot;',
      "'":'&#039;'
    })[char]);
  }

  function table(collection, compact=false) {
    const list = records[collection] || [];

    if (!list.length) {
      return `
        <div class="empty-state">
          <span>♡</span>
          <p>${t('لا توجد سجلات حتى الآن','No records yet')}</p>
        </div>`;
    }

    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${t('الاسم / العنوان','Name / Title')}</th>
              <th>${t('التاريخ','Date')}</th>
              ${compact ? '' : `<th>${t('التفاصيل','Details')}</th>`}
              ${compact ? '' : `<th>${t('إجراء','Action')}</th>`}
            </tr>
          </thead>
          <tbody>
            ${list.map((item,index)=>`
              <tr>
                <td><strong>${escapeHtml(localizedRecordText(item, 'name'))}</strong></td>
                <td>${dateText(item.date)}</td>
                ${compact ? '' : `<td>${escapeHtml(localizedRecordText(item, 'details') || '—')}</td>`}
                ${compact ? '' : `
                  <td>
                    <button class="delete-btn"
                      data-delete="${collection}"
                      data-index="${index}">
                      ${t('حذف','Delete')}
                    </button>
                  </td>
                `}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function getSymptomRisk(level) {
    const value = String(level || '').toLowerCase();

    if (value.includes('عال') || value.includes('high')) {
      return {
        label:t('مرتفع','High'),
        className:'risk-high',
        width:'100%'
      };
    }

    if (
      value.includes('متوسط') ||
      value.includes('medium') ||
      value.includes('moderate')
    ) {
      return {
        label:t('متوسط','Medium'),
        className:'risk-medium',
        width:'66%'
      };
    }

    if (value.includes('منخفض') || value.includes('low')) {
      return {
        label:t('منخفض','Low'),
        className:'risk-low',
        width:'33%'
      };
    }

    return {
      label:t('غير محدد','Not specified'),
      className:'risk-unknown',
      width:'0%'
    };
  }

  function formatSymptomAnalysis(analysis) {
    const text = String(analysis || '');

    const headings = [
      'ملخص الحالة',
      'ملاحظات مهمة',
      'الإجراء المقترح',
      'نصائح للأم حسب الأعراض',
      'نصائح عامة',
      'تذكير'
    ];

    const pattern = new RegExp(
      `(?:^|\\s)(?:\\d+[.)-]?\\s*)?(${headings.join('|')})\\s*[:：]\\s*`,
      'g'
    );

    const matches = [...text.matchAll(pattern)];
    const sections = {};

    matches.forEach((match, index) => {
      const start = match.index + match[0].length;
      const end = matches[index + 1]?.index ?? text.length;

      sections[match[1]] = text.slice(start, end).trim();
    });

    const clean = value => String(value || '')
      .replace(/^[\s•●▪\-–]+/gm, '')
      .replace(/\s+/g, ' ')
      .trim();

    const shortText = (value, max = 220) => {
      const result = clean(value);
      return result.length > max
        ? result.slice(0, max).trim() + '...'
        : result;
    };

    const summary = shortText(sections['ملخص الحالة'] || text, 220);

    const action = sections['الإجراء المقترح'] || '';
    const steps = action
      .split(/[\n•●▪]+/)
      .map(clean)
      .filter(Boolean)
      .slice(0, 3);

    const warning = shortText(
      sections['تذكير'] || sections['ملاحظات مهمة'] || '',
      180
    );

    return `
      <div class="analysis-quick-view"
        style="background:#f8fafc;padding:16px;border-radius:14px;margin-top:12px">

        <div style="margin-bottom:14px">
          <strong>♡ ملخص الحالة</strong>
          <p style="margin:6px 0;line-height:1.8">
            ${escapeHtml(summary)}
          </p>
        </div>

        <div style="margin-bottom:14px">
          <strong>✧ ماذا تفعل الأم الآن؟</strong>
          ${
            steps.length
              ? `<ul style="padding-right:22px;line-height:1.9;margin:6px 0">
                  ${steps.map(step => `<li>${escapeHtml(shortText(step, 130))}</li>`).join('')}
                </ul>`
              : '<p>راجعي التوصيات الواردة في التحليل.</p>'
          }
        </div>

        ${
          warning
            ? `<div style="background:#fff7ed;padding:10px;border-radius:10px;line-height:1.8">
                <strong>⚠️ انتبهي</strong>
                <p style="margin:4px 0">${escapeHtml(warning)}</p>
              </div>`
            : ''
        }
      </div>
    `;
  }

  

function symptomAnalysisPage() {
  const children = records.children || [];
  const history = records.symptomRecords || [];

  const symptomOptions = [
    ['fever','ارتفاع الحرارة','Fever'],
    ['cough','السعال','Cough'],
    ['runny_nose','سيلان الأنف','Runny nose'],
    ['sore_throat','ألم الحلق','Sore throat'],
    ['headache','الصداع','Headache'],
    ['stomach_pain','ألم البطن','Stomach pain'],
    ['vomiting','الاستفراغ','Vomiting'],
    ['diarrhea','الإسهال','Diarrhea'],
    ['rash','طفح جلدي','Skin rash'],
    ['poor_appetite','قلة الشهية','Poor appetite'],
    ['fatigue','التعب والخمول','Fatigue'],
    ['sleep_problem','اضطراب النوم','Sleep problems'],
    ['other','أعراض أخرى','Other symptoms']
  ];

  return `
    <div class="page-heading symptom-page-heading">
      <div>
        <div class="eyebrow">SUNY</div>
        <h1>${t('تحليل الأعراض ✨','Symptom Analysis ✨')}</h1>
        <p>${t(
          'احصلي على إرشادات أولية بمساعدة الذكاء الاصطناعي.',
          'Get preliminary guidance with AI assistance.'
        )}</p>
      </div>
    </div>

    <div class="symptom-layout">

      <section class="page-panel symptom-form-card">
        <h2>${t('صفي الحالة','Describe the case')}</h2>

        ${children.length ? `
          <form id="aiSymptomsForm">

            <div class="symptom-form-grid">

              <div class="symptom-field">
                <label for="symptomChild">${t('الطفل','Child')}</label>
                <select id="symptomChild" name="childName" required>
                  <option value="">${t('اختاري الطفل','Select a child')}</option>
                  ${children.map(child => `
                    <option value="${escapeHtml(child.name)}">
                      ${escapeHtml(child.name)}
                    </option>
                  `).join('')}
                </select>
              </div>

              <div class="symptom-field">
                <label for="symptomDate">${t('تاريخ الحالة','Date')}</label>
                <input
                  id="symptomDate"
                  name="date"
                  type="date"
                  value="${new Date().toISOString().slice(0,10)}"
                  required
                >
              </div>

              <div class="symptom-field">
                <label for="symptomDuration">${t('مدة الأعراض','Duration')}</label>
                <select id="symptomDuration" name="duration" required>
                  <option value="">${t('اختاري المدة','Select duration')}</option>
                  <option value="بدأت اليوم">${t('بدأت اليوم','Started today')}</option>
                  <option value="منذ يوم إلى يومين">${t('من يوم إلى يومين','1–2 days')}</option>
                  <option value="منذ 3 إلى 5 أيام">${t('من 3 إلى 5 أيام','3–5 days')}</option>
                  <option value="منذ أكثر من 5 أيام">${t('أكثر من 5 أيام','More than 5 days')}</option>
                </select>
              </div>

              <div class="symptom-field">
                <label for="symptomTemperature">${t('درجة الحرارة','Temperature')}</label>
                <select id="symptomTemperature" name="temperature">
                  <option value="">${t('لم يتم قياسها','Not measured')}</option>
                  <option value="36.5">${t('طبيعية تقريبًا (36.5°)','Around normal (36.5°)')}</option>
                  <option value="37.5">37.5°</option>
                  <option value="38">38°</option>
                  <option value="38.5">38.5°</option>
                  <option value="39">39°</option>
                  <option value="39.5">${t('39.5° أو أكثر','39.5° or higher')}</option>
                </select>
              </div>

              <div class="symptom-field full-width">
                <label>${t('الأعراض الموجودة','Symptoms')}</label>
                <p class="field-hint">${t('يمكنك اختيار أكثر من عرض.','You can select more than one.')}</p>

                <div class="symptom-options">
                  ${symptomOptions.map(([value,ar,en]) => `
                    <label class="symptom-option">
                      <input type="checkbox" name="symptoms" value="${ar}">
                      <span>${t(ar,en)}</span>
                    </label>
                  `).join('')}
                </div>
              </div>

              <div class="symptom-field">
                <label for="symptomSeverity">${t('شدة الأعراض','Symptom severity')}</label>
                <select id="symptomSeverity" name="severity" required>
                  <option value="">${t('اختاري الشدة','Select severity')}</option>
                  <option value="خفيفة">${t('خفيفة','Mild')}</option>
                  <option value="متوسطة">${t('متوسطة','Moderate')}</option>
                  <option value="شديدة">${t('شديدة','Severe')}</option>
                </select>
              </div>

              <div class="symptom-field">
                <label for="symptomActivity">${t('نشاط الطفل','Child activity')}</label>
                <select id="symptomActivity" name="activity" required>
                  <option value="">${t('اختاري مستوى النشاط','Select activity')}</option>
                  <option value="طبيعي ونشيط">${t('طبيعي ونشيط','Normal and active')}</option>
                  <option value="أقل من المعتاد">${t('أقل من المعتاد','Less active than usual')}</option>
                  <option value="خامل أو قليل الحركة">${t('خامل أو قليل الحركة','Very tired or inactive')}</option>
                </select>
              </div>

              <div class="symptom-field full-width">
                <label for="symptomAppetite">${t('الأكل والشرب','Eating and drinking')}</label>
                <select id="symptomAppetite" name="appetite" required>
                  <option value="">${t('اختاري الحالة','Select an option')}</option>
                  <option value="طبيعي">${t('طبيعي','Normal')}</option>
                  <option value="أقل من المعتاد">${t('أقل من المعتاد','Less than usual')}</option>
                  <option value="ضعيف جدًا">${t('ضعيف جدًا','Very poor')}</option>
                  <option value="يرفض الأكل أو الشرب">${t('يرفض الأكل أو الشرب','Refusing food or drinks')}</option>
                </select>
              </div>

            </div>

            <button
              class="action-btn symptom-submit"
              id="symptomAnalyzeButton"
              type="submit"
            >
              ✨ ${t('تحليل الحالة','Analyze case')}
            </button>

          </form>
        ` : `
          <div class="empty-state">
            <span>♡</span>
            <p>${t('أضيفي ملف الطفل أولًا حتى تتمكني من تحليل الأعراض.','Add a child profile first.')}</p>
            <button class="action-btn" data-page="children">
              ${t('إضافة طفل','Add child')}
            </button>
          </div>
        `}

        <div class="symptom-warning">
          ⚠ ${t('النتائج إرشادية وليست تشخيصًا طبيًا.','Results are guidance, not a medical diagnosis.')}
        </div>
      </section>

      <section class="page-panel symptom-history-panel">
        <h2>${t('سجل التحليلات','Analysis history')}</h2>

        ${history.length ? history.slice().reverse().map(item => {
          const risk = getSymptomRisk(item.riskLevel);

          return `
            <article class="symptom-history-card">
              <div class="symptom-history-top">
                <strong>${escapeHtml(item.childName || '')}</strong>
                <span class="risk-badge ${risk.className}">${risk.label}</span>
              </div>

              <div class="risk-meter">
                <span class="${risk.className}" style="width:${risk.width}"></span>
              </div>

              <div class="symptom-history-level">
                ${t('مستوى الخطورة','Risk level')}
              </div>

              <div class="factor-tags">
                ${item.temperature ? `<span>${t('حرارة','Temperature')} ${item.temperature}°</span>` : ''}
                ${item.duration ? `<span>${escapeHtml(item.duration)}</span>` : ''}
                ${item.activity ? `<span>${escapeHtml(item.activity)}</span>` : ''}
              </div>

              <div class="symptom-history-action">
                <strong>${t('ماذا تفعلين الآن؟','What should you do now?')}</strong>
                ${item.analysis
                  ? formatSymptomAnalysis(item.analysis)
                  : `<p>${escapeHtml(item.symptoms || '')}</p>`}
              </div>

              <small class="symptom-history-date">${dateText(item.date)}</small>
            </article>
          `;
        }).join('') : `
          <div class="empty-state symptom-history-empty">
            <span>♡</span>
            <p>${t('لا توجد تحليلات محفوظة حتى الآن.','No saved analyses yet.')}</p>
          </div>
        `}
      </section>

    </div>
  `;
}


  

function childrenPage() {
  const children = records.children || [];

  const childVaccinationProgress = (child) => {
    const monthsOld = childAgeMonths(child.date);

    if (monthsOld === '') return 0;

    const dueVisits = nationalVaccineSchedule.filter(
      visit => visit.months <= monthsOld
    );

    const total = dueVisits.reduce(
      (sum, visit) => sum + visit.vaccines.length, 0
    );

    if (!total) return 0;

    const completed = dueVisits.reduce((sum, visit) => {
      return sum + visit.vaccines.filter(vaccine =>
        records.vaccinationStatus[
          vaccinationStatusKey(child.name, visit.months, vaccine[0])
        ]?.completed
      ).length;
    }, 0);

    return Math.round((completed / total) * 100);
  };

  const childAppointment = (child) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return (records.appointments || [])
      .filter(item => {
        if (item.childName !== child.name || !item.date) return false;

        const date = new Date(item.date + 'T12:00:00');
        return date >= today;
      })
      .sort((a, b) => a.date.localeCompare(b.date))[0];
  };

  return `
    <div class="page-heading children-heading">
      <div>
        <div class="eyebrow">SUNY</div>
        <h1>${t('أطفالي', 'My children')}</h1>
        <p>
          ${t(
            'كل معلومات أطفالك في مكان واحد.',
            'All your children’s information in one place.'
          )}
        </p>
      </div>

      <button class="action-btn" data-add="children">
        ＋ ${t('إضافة طفل', 'Add child')}
      </button>
    </div>

    <div class="children-page-grid">

      ${children.map((child, index) => {
        const age = childAgeMonths(child.date);
        const progress = childVaccinationProgress(child);
        const appointment = childAppointment(child);
        const gender = child.gender
          ? escapeHtml(child.gender)
          : t('غير محدد', 'Not specified');

        return `
          <article class="child-profile-card">

            <div class="child-profile-avatar">
              ${escapeHtml(child.name.slice(0, 1))}
            </div>

            <h3>${escapeHtml(child.name)}</h3>

            <p class="child-profile-age">
              ${ageLabel(age)} · ${gender}
            </p>

            <div class="child-profile-badges">
              <span class="child-profile-badge sage">
                ${t('تطعيمات', 'Vaccinations')} ${progress}%
              </span>

              ${appointment ? `
                <span class="child-profile-badge sun">
                  ${t('موعد قادم', 'Upcoming appointment')}
                </span>
              ` : ''}
            </div>

            ${appointment ? `
              <p class="child-profile-appointment">
                ${escapeHtml(appointment.name)}
                · ${dateText(appointment.date)}
              </p>
            ` : ''}

            <div class="child-profile-actions">
              <button
                class="action-btn child-view-button"
                data-child-profile="${index}"
                type="button">
                ${t('عرض الملف', 'View profile')}
              </button>

              <button
                class="child-delete-button"
                data-delete="children"
                data-index="${index}"
                type="button"
                aria-label="${t('حذف ملف الطفل', 'Delete child profile')}">
                ♧
              </button>
            </div>

          </article>
        `;
      }).join('')}

      <button class="child-profile-add" data-add="children" type="button">
        <span class="child-profile-add-icon">＋</span>
        <strong>${t('إضافة طفل', 'Add child')}</strong>
        <small>${t('ابدئي ملفًا صحيًا جديدًا', 'Create a new health profile')}</small>
      </button>

    </div>

    ${children.length === 0 ? `
      <div class="empty-state">
        <span>♡</span>
        <h3>${t('ابدئي بإضافة طفلك', 'Add your first child')}</h3>
        <p>${t('أنشئي ملفًا صحيًا لمتابعة نمو طفلك.', 'Create a health profile to track your child’s growth.')}</p>
      </div>
    ` : ''}
  `;
}



  
function healthRecordsPage() {
  const allRecords = records['health-records'] || [];
  const children = records.children || [];

  const filteredRecords = allRecords
    .map((item, index) => ({ ...item, originalIndex: index }))
    .filter(item => {
      if (healthRecordFilter === 'all') return true;
      return item.childName === healthRecordFilter;
    });

  return `
    <div class="page-heading health-records-heading">
      <div>
        <div class="eyebrow">SUNY</div>
        <h1>${t('السجل الصحي', 'Health records')}</h1>
        <p>
          ${t(
            'كل معلومات طفلك الصحية في مكان واحد.',
            'All your child’s health information in one place.'
          )}
        </p>
      </div>

      <button class="action-btn" data-add="health-records">
        ＋ ${t('إضافة جديد', 'Add new')}
      </button>
    </div>

    <div class="health-record-filters">
      <button
        type="button"
        class="health-filter ${healthRecordFilter === 'all' ? 'active' : ''}"
        data-health-filter="all">
        ${t('الكل', 'All')}
      </button>

      ${children.map(child => `
        <button
          type="button"
          class="health-filter ${healthRecordFilter === child.name ? 'active' : ''}"
          data-health-filter="${escapeHtml(child.name)}">
          ${escapeHtml(child.name)}
        </button>
      `).join('')}
    </div>

    <section class="page-panel health-records-panel">

      ${filteredRecords.length ? `
        <div class="table-wrap">
          <table class="data-table health-records-table">
            <thead>
              <tr>
                <th>${t('الزيارة', 'Visit')}</th>
                <th>${t('الطفل', 'Child')}</th>
                <th>${t('التاريخ', 'Date')}</th>
                <th>${t('التفاصيل', 'Details')}</th>
                <th>${t('إجراء', 'Action')}</th>
              </tr>
            </thead>

            <tbody>
              ${filteredRecords.map(item => `
                <tr>
                  <td>
                    <strong>${escapeHtml(localizedRecordText(item, 'name'))}</strong>
                  </td>

                  <td>
                    ${item.childName ? `
                      <span class="health-child-tag">
                        ${escapeHtml(item.childName)}
                      </span>
                    ` : '—'}
                  </td>

                  <td>${dateText(item.date)}</td>

                  <td>${escapeHtml(localizedRecordText(item, 'details') || '—')}</td>

                  <td>
                    <button
                      class="health-record-delete"
                      data-delete="health-records"
                      data-index="${item.originalIndex}"
                      type="button"
                      aria-label="${t('حذف السجل', 'Delete record')}">
                      ⋯
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <p class="health-record-count">
          ${t('عدد السجلات:', 'Number of records:')}
          ${filteredRecords.length}
        </p>

      ` : `
        <div class="empty-state">
          <span>▤</span>
          <h3>${t('لا توجد سجلات لهذا الطفل', 'No records for this child')}</h3>
          <p>
            ${t(
              'يمكنك إضافة سجل صحي جديد من الزر أعلاه.',
              'You can add a new health record using the button above.'
            )}
          </p>
        </div>
      `}

    </section>
  `;
}


  // Saudi MOH childhood schedule: due dates are calculated from each child's DOB.
  // Past dates are not assumed to be missed; parents must confirm the child's vaccine card.
  const nationalVaccineSchedule = [
    {months:0, ageAr:'عند الولادة', ageEn:'At birth', vaccines:[['BCG','لقاح السل','Tuberculosis (BCG)'],['HepB 1','التهاب الكبد ب (الجرعة الأولى)','Hepatitis B (dose 1)']]},
    {months:2, ageAr:'عمر شهرين', ageEn:'2 months', vaccines:[['HepB 2','التهاب الكبد ب (الجرعة الثانية)','Hepatitis B (dose 2)'],['RV 1','فيروس الروتا (الجرعة الأولى)','Rotavirus (dose 1)'],['DTaP 1','الثلاثي البكتيري (الجرعة الأولى)','DTaP (dose 1)'],['Hib 1','المستدمية النزلية (الجرعة الأولى)','Hib (dose 1)'],['PCV 1','المكورات الرئوية (الجرعة الأولى)','Pneumococcal (dose 1)'],['IPV 1','شلل الأطفال المعطل (الجرعة الأولى)','Inactivated polio (dose 1)']]},
    {months:4, ageAr:'عمر 4 أشهر', ageEn:'4 months', vaccines:[['HepB 3','التهاب الكبد ب (الجرعة الثالثة)','Hepatitis B (dose 3)'],['RV 2','فيروس الروتا (الجرعة الثانية)','Rotavirus (dose 2)'],['DTaP 2','الثلاثي البكتيري (الجرعة الثانية)','DTaP (dose 2)'],['Hib 2','المستدمية النزلية (الجرعة الثانية)','Hib (dose 2)'],['PCV 2','المكورات الرئوية (الجرعة الثانية)','Pneumococcal (dose 2)'],['IPV 2','شلل الأطفال المعطل (الجرعة الثانية)','Inactivated polio (dose 2)']]},
    {months:6, ageAr:'عمر 6 أشهر', ageEn:'6 months', vaccines:[['BCG','لقاح السل','Tuberculosis (BCG)'],['HepB 4','التهاب الكبد ب (الجرعة الرابعة)','Hepatitis B (dose 4)'],['RV 3','فيروس الروتا (الجرعة الثالثة)','Rotavirus (dose 3)'],['DTaP 3','الثلاثي البكتيري (الجرعة الثالثة)','DTaP (dose 3)'],['Hib 3','المستدمية النزلية (الجرعة الثالثة)','Hib (dose 3)'],['PCV 3','المكورات الرئوية (الجرعة الثالثة)','Pneumococcal (dose 3)'],['IPV 3','شلل الأطفال المعطل (الجرعة الثالثة)','Inactivated polio (dose 3)'],['OPV 1','شلل الأطفال الفموي','Oral polio']]},
    {months:9, ageAr:'عمر 9 أشهر', ageEn:'9 months', vaccines:[['Measles','الحصبة المفردة','Measles'],['MCV4 1','الحمى الشوكية الرباعي (الجرعة الأولى)','Meningococcal ACWY (dose 1)']]},
    {months:12, ageAr:'عمر 12 شهرًا', ageEn:'12 months', vaccines:[['PCV booster','المكورات الرئوية (جرعة منشطة)','Pneumococcal (booster)'],['OPV 2','شلل الأطفال الفموي','Oral polio'],['MCV4 2','الحمى الشوكية الرباعي (الجرعة الثانية)','Meningococcal ACWY (dose 2)'],['MMR 1','الثلاثي الفيروسي (الجرعة الأولى)','MMR (dose 1)']]},
    {months:18, ageAr:'عمر 18 شهرًا', ageEn:'18 months', vaccines:[['OPV 3','شلل الأطفال الفموي','Oral polio'],['HepA 1','التهاب الكبد أ (الجرعة الأولى)','Hepatitis A (dose 1)'],['Varicella 1','الجديري المائي (الجرعة الأولى)','Varicella (dose 1)'],['MMR 2','الثلاثي الفيروسي (الجرعة الثانية)','MMR (dose 2)']]},
    {months:24, ageAr:'عمر سنتين', ageEn:'24 months', vaccines:[['HepA 2','التهاب الكبد أ (الجرعة الثانية)','Hepatitis A (dose 2)']]},
    {months:48, ageAr:'عمر 4 إلى 6 سنوات', ageEn:'4–6 years', vaccines:[['OPV 4','شلل الأطفال الفموي','Oral polio'],['DTaP booster','الثلاثي البكتيري (جرعة منشطة)','DTaP (booster)'],['Hib booster','المستدمية النزلية (جرعة منشطة)','Hib (booster)'],['Varicella 2','الجديري المائي (الجرعة الثانية)','Varicella (dose 2)'],['MMR booster','الثلاثي الفيروسي (جرعة منشطة)','MMR (booster)']]},
    {months:132, ageAr:'عمر 11 سنة', ageEn:'11 years', vaccines:[['Tdap','الثلاثي البكتيري (Tdap)','Tdap'],['MMR school','الثلاثي الفيروسي','MMR']]},
    {months:216, ageAr:'عمر 18 سنة', ageEn:'18 years', vaccines:[['MCV4 booster','الحمى الشوكية الرباعي','Meningococcal ACWY']]}
  ];

  function addMonthsToDate(dateString, months) {
    const [year, month, day] = dateString.split('-').map(Number);
    const targetMonth = month - 1 + months;
    const targetYear = year + Math.floor(targetMonth / 12);
    const normalizedMonth = ((targetMonth % 12) + 12) % 12;
    const lastDay = new Date(targetYear, normalizedMonth + 1, 0).getDate();
    return new Date(targetYear, normalizedMonth, Math.min(day, lastDay), 12);
  }

  function vaccinationDateText(date) {
    return date.toLocaleDateString(locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB');
  }

  function vaccinationStatusKey(childName, months, vaccineCode) {
    return `${childName}::${months}::${vaccineCode}`;
  }

  

function vaccinationsPage() {
  const children = records.children || [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const heading = `
    <div class="page-heading suny-vaccine-heading">
      <div>
        <div class="eyebrow">SUNY</div>
        <h1>${title('vaccinations')}</h1>
        <p>${t(
          'يبدأ الجدول من تاريخ ميلاد كل طفل.',
          'The schedule starts from each child’s date of birth.'
        )}</p>
      </div>
    </div>
  `;

  const notice = `
    <div class="suny-vaccine-notice">
      <span>ⓘ</span>
      <p>${t(
        'الجدول إرشادي، يرجى تأكيد الجرعات مع طبيب الأطفال والمركز الصحي.',
        'This schedule is for guidance. Please confirm doses with your pediatrician and health center.'
      )}</p>
    </div>
  `;

  if (!children.length) {
    return `
      ${heading}
      ${notice}
      <section class="suny-vaccine-empty">
        <span>💉</span>
        <h2>${t('لا توجد ملفات أطفال بعد','No child profiles yet')}</h2>
        <p>${t(
          'أضيفي ملف الطفل وتاريخ ميلاده لعرض جدول التطعيمات.',
          'Add a child profile and date of birth to view the vaccination schedule.'
        )}</p>
        <button class="action-btn" data-page="children">
          ＋ ${t('إضافة طفل','Add child')}
        </button>
      </section>
    `;
  }

  const childSections = children.map(child => {
    if (!child.date) {
      return `
        <section class="suny-vaccine-child">
          <div class="suny-vaccine-child-head">
            <div class="suny-vaccine-avatar">👶</div>
            <div>
              <h2>${escapeHtml(child.name)}</h2>
              <p>${t('تاريخ الميلاد غير مسجل','Date of birth is missing')}</p>
            </div>
          </div>
          <div class="suny-vaccine-warning">
            ${t(
              'أضيفي تاريخ الميلاد حتى يتم حساب مواعيد التطعيمات.',
              'Add a date of birth to calculate vaccination dates.'
            )}
          </div>
          <button class="action-btn secondary" data-page="children">
            ${t('تحديث بيانات الطفل','Update child details')}
          </button>
        </section>
      `;
    }

    const totalDoses = nationalVaccineSchedule.reduce(
      (total, visit) => total + visit.vaccines.length,
      0
    );

    const completedDoses = nationalVaccineSchedule.reduce(
      (total, visit) => {
        return total + visit.vaccines.filter(vaccine => {
          const key = vaccinationStatusKey(
            child.name,
            visit.months,
            vaccine[0]
          );
          return !!records.vaccinationStatus[key]?.completed;
        }).length;
      },
      0
    );

    const progress = totalDoses
      ? Math.round((completedDoses / totalDoses) * 100)
      : 0;

    const nextIndex = nationalVaccineSchedule.findIndex(visit =>
      addMonthsToDate(child.date, visit.months) > today
    );

    const visits = nationalVaccineSchedule.map((visit, index) => {
      const dueDate = addMonthsToDate(child.date, visit.months);
      const dueMidnight = new Date(dueDate);
      dueMidnight.setHours(0, 0, 0, 0);

      const isFuture = dueMidnight > today;

      const completedCount = visit.vaccines.filter(vaccine => {
        const key = vaccinationStatusKey(
          child.name,
          visit.months,
          vaccine[0]
        );
        return !!records.vaccinationStatus[key]?.completed;
      }).length;

      const allDone = completedCount === visit.vaccines.length;

      const statusClass = allDone
        ? 'completed'
        : isFuture
          ? 'upcoming'
          : 'review';

      const statusText = allDone
        ? t('مكتمل','Completed')
        : isFuture
          ? t('موعد قادم','Upcoming')
          : t('لم يتم التأكيد','Not confirmed');

      const ageLabelText = locale === 'ar'
        ? visit.ageAr
        : visit.ageEn;

      // عرض المواعيد السابقة والموعد القادم فقط.
      const showVisit =
        dueMidnight <= today || index === nextIndex;

      if (!showVisit) return '';

      return `
        <article class="suny-vaccine-visit">

          <div class="suny-vaccine-visit-head">
            <span class="suny-vaccine-age ${isFuture ? 'future' : ''}">
              ${escapeHtml(ageLabelText)}
            </span>

            <span class="suny-vaccine-date">
              ${vaccinationDateText(dueDate)}
            </span>
          </div>

          <div class="suny-vaccine-dose-list">
            ${visit.vaccines.map(vaccine => {
              const key = vaccinationStatusKey(
                child.name,
                visit.months,
                vaccine[0]
              );

              const done = !!records.vaccinationStatus[key]?.completed;

              return `
                <label class="suny-vaccine-dose ${done ? 'is-done' : ''}">
                  <input
                    type="checkbox"
                    data-vaccine-done="${escapeHtml(key)}"
                    ${done ? 'checked' : ''}
                  >

                  <span class="suny-vaccine-dose-name">
                    ${escapeHtml(locale === 'ar' ? vaccine[1] : vaccine[2])}
                    <small>${escapeHtml(vaccine[0])}</small>
                  </span>

                  <span class="suny-vaccine-dose-state ${done ? 'done' : 'pending'}">
                    ${done ? t('تم','Done') : t('لم يتم التأكيد','Not confirmed')}
                  </span>
                </label>
              `;
            }).join('')}
          </div>

        </article>
      `;
    }).join('');

    return `
      <section class="suny-vaccine-child">

        <div class="suny-vaccine-child-summary">

          <div class="suny-vaccine-avatar">
            ${escapeHtml((child.name || '؟').trim().charAt(0))}
          </div>

          <div class="suny-vaccine-child-info">
            <h2>${escapeHtml(child.name)}</h2>
            <p>
              ${t('العمر الحالي:','Current age:')}
              ${ageLabel(childAgeMonths(child.date))}
            </p>
          </div>

          <strong class="suny-vaccine-percentage">
            ${progress}%
          </strong>

        </div>

        <div class="suny-vaccine-progress-track">
          <span style="width:${progress}%"></span>
        </div>

        <div class="suny-vaccine-progress-caption">
          ${completedDoses} ${t('من','of')} ${totalDoses}
          ${t('جرعة تم تأكيدها','doses confirmed')}
        </div>

      </section>

      <div class="suny-vaccine-grid">
        ${visits || `
          <div class="suny-vaccine-empty">
            ${t('لا توجد مواعيد تطعيمات معروضة.','No vaccination visits to display.')}
          </div>
        `}
      </div>
    `;
  }).join('');

  return `
    ${heading}
    ${notice}
    ${childSections}

    <p class="suny-vaccine-source">
      ${t(
        'المصدر: جدول التطعيمات الوطني المنشور من وزارة الصحة السعودية.',
        'Source: Saudi Ministry of Health National Immunization Schedule.'
      )}
      <a
        href="https://www.moh.gov.sa/en/healthawareness/educationalcontent/healthtips/documents/immunization-schedule.pdf"
        target="_blank"
        rel="noopener"
      >
        ${t('عرض الجدول الرسمي','View official schedule')}
      </a>
    </p>
  `;
}


  

function appointmentsPage() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const appointments = records.appointments || [];
  const children = records.children || [];

  // تحويل التاريخ إلى صيغة YYYY-MM-DD
  function toDateKey(date) {
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')
    ].join('-');
  }

  // المواعيد الطبية المضافة يدويًا
  const manualEvents = appointments
  .filter(item => item.date)
  .map((item, index) => ({
    name: localizedRecordText(item, 'name'),
    details: localizedRecordText(item, 'details'),
    date: item.date,
    childName: item.childName || '',
    type: 'appointment',
    originalIndex: index
  }));

  // استخراج مواعيد التطعيمات من جدول كل طفل
  const vaccineEvents = [];

  children.forEach(child => {
    if (!child.date) return;

    nationalVaccineSchedule.forEach(visit => {
      const dueDate = addMonthsToDate(child.date, visit.months);
      const dueKey = toDateKey(dueDate);

      // الجرعات التي لم يتم تأكيدها بعد
      const pendingVaccines = visit.vaccines.filter(vaccine => {
        const key = vaccinationStatusKey(
          child.name,
          visit.months,
          vaccine[0]
        );

        return !records.vaccinationStatus[key]?.completed;
      });

      if (!pendingVaccines.length) return;

      const visitLabel = locale === 'ar'
        ? visit.ageAr
        : visit.ageEn;

      const vaccineNames = pendingVaccines.map(vaccine =>
        locale === 'ar' ? vaccine[1] : vaccine[2]
      );

      vaccineEvents.push({
        name: t(
          `تطعيمات ${visitLabel}`,
          `${visitLabel} vaccinations`
        ),
        details: vaccineNames.join('، '),
        date: dueKey,
        childName: child.name,
        type: 'vaccination'
      });
    });
  });

  // دمج التطعيمات والمواعيد الطبية في قائمة واحدة
  const allEvents = [
    ...manualEvents,
    ...vaccineEvents
  ].sort((a, b) => a.date.localeCompare(b.date));

  // إظهار مواعيد اليوم والمواعيد القادمة والمتأخرة غير المؤكدة
  const visibleEvents = allEvents.filter(item => {
    const eventDate = new Date(item.date + 'T12:00:00');
    return !Number.isNaN(eventDate.getTime());
  });

  const year = today.getFullYear();
  const month = today.getMonth();

  const monthName = new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB',
    { month: 'long', year: 'numeric' }
  ).format(today);

  const weekDays = locale === 'ar'
    ? ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س']
    : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const eventDates = new Set(
    visibleEvents.map(item => item.date)
  );

  const calendarCells = [];

  for (let i = 0; i < firstDay; i++) {
    calendarCells.push('<span class="suny-calendar-empty"></span>');
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = toDateKey(new Date(year, month, day));
    const isToday = day === today.getDate();
    const hasEvent = eventDates.has(dateKey);

    calendarCells.push(`
      <div class="suny-calendar-day
        ${isToday ? 'today' : ''}
        ${hasEvent ? 'has-event' : ''}">
        <span>${day}</span>
        ${hasEvent ? '<i></i>' : ''}
      </div>
    `);
  }

  const eventCards = visibleEvents.length
    ? visibleEvents.map(item => {
        const eventDate = new Date(item.date + 'T12:00:00');
        const eventMidnight = new Date(eventDate);
        eventMidnight.setHours(0, 0, 0, 0);

        const daysLeft = Math.round(
          (eventMidnight - today) / 86400000
        );

        const isPast = daysLeft < 0;

        const remainingText = isPast
          ? t(`متأخر ${Math.abs(daysLeft)} يوم`, `${Math.abs(daysLeft)} days overdue`)
          : daysLeft === 0
            ? t('اليوم', 'Today')
            : daysLeft === 1
              ? t('غدًا', 'Tomorrow')
              : locale === 'ar'
                ? `بعد ${daysLeft} يومًا`
                : `In ${daysLeft} days`;

        const isVaccine = item.type === 'vaccination';

        return `
          <article class="suny-appointment-item">

            <div class="suny-appointment-timeline ${isVaccine ? 'vaccine' : 'medical'}">
              <span></span>
            </div>

            <div class="suny-appointment-info">
              <div class="suny-appointment-type ${isVaccine ? 'vaccine' : 'medical'}">
                ${isVaccine ? '💉 ' + t('تطعيم','Vaccination') : '📅 ' + t('موعد طبي','Medical appointment')}
              </div>

              <h3>${escapeHtml(item.name)}</h3>

              <p>
                ${escapeHtml(item.details || '—')}
              </p>

              ${item.childName ? `
                <small>👶 ${escapeHtml(item.childName)}</small>
              ` : ''}

              <small class="suny-appointment-date">
                ${dateText(item.date)}
              </small>
            </div>

            <div class="suny-appointment-actions">
              <span class="suny-appointment-countdown ${isPast ? 'overdue' : ''}">
                ${remainingText}
              </span>

              ${isVaccine ? `
                <button
                  class="suny-appointment-delete"
                  type="button"
                  data-page="vaccinations"
                >
                  ${t('عرض التطعيمات', 'View vaccinations')}
                </button>
              ` : `
                <button
                  class="suny-appointment-delete"
                  type="button"
                  data-delete="appointments"
                  data-index="${item.originalIndex}"
                >
                  ${t('حذف', 'Delete')}
                </button>
              `}
            </div>

          </article>
        `;
      }).join('')
    : `
      <div class="suny-appointment-empty">
        <span>📅</span>
        <p>${t('لا توجد مواعيد مسجلة حاليًا.', 'No appointments recorded yet.')}</p>
        <small>${t('أضيفي موعدًا أو سجلي بيانات أطفالك لعرض مواعيد التطعيمات.','Add an appointment or child details to display vaccination dates.')}</small>
      </div>
    `;

  return `
    <div class="page-heading suny-appointments-heading">
      <div>
        <div class="eyebrow">SUNY</div>
        <h1>${title('appointments')}</h1>
        <p>${t(
          'كل مواعيد أطفالك وتطعيماتهم في مكان واحد.',
          'All your children’s appointments and vaccinations in one place.'
        )}</p>
      </div>

      <button class="action-btn suny-add-appointment" data-add="appointments">
        ＋ ${t('إضافة موعد', 'Add appointment')}
      </button>
    </div>

    <div class="suny-appointments-layout">

      <section class="suny-upcoming-panel">
        <div class="suny-appointments-panel-title">
          <h2>${t('القادمة', 'Upcoming')}</h2>
          <span class="suny-page-count">${visibleEvents.length}</span>
        </div>

        <div class="suny-appointments-list">
          ${eventCards}
        </div>
      </section>

      <section class="suny-calendar-panel">

        <div class="suny-calendar-heading">
          <h2>${monthName}</h2>
        </div>

        <div class="suny-calendar-weekdays">
          ${weekDays.map(day => `<span>${day}</span>`).join('')}
        </div>

        <div class="suny-calendar-grid">
          ${calendarCells.join('')}
        </div>

        <div class="suny-calendar-legend">
          <span></span>
          ${t('يوجد موعد أو تطعيم في هذا اليوم', 'Appointment or vaccination on this day')}
        </div>

      </section>

    </div>
  `;
}



  
function healthGuidesPage() {
  const categories = [
    { id: 'all', ar: 'الكل', en: 'All', color: 'pink' },
    { id: 'nutrition', ar: 'التغذية', en: 'Nutrition', color: 'green' },
    { id: 'sleep', ar: 'النوم', en: 'Sleep', color: 'blue' },
    { id: 'growth', ar: 'النمو', en: 'Growth', color: 'purple' }
  ];

  const guides = [
    {
      id: 'nutrition-guide',
      titleAr: 'التغذية الصحية للطفل',
      titleEn: 'Healthy Nutrition for Children',
      summaryAr: 'إرشادات ومعلومات للتغذية المتوازنة.',
      summaryEn: 'Tips and information for balanced nutrition.',
      contentAr: 'احرصي على تقديم أطعمة متنوعة تشمل الخضروات والفواكه والحبوب ومصادر البروتين المناسبة لعمر الطفل. قدمي الوجبات بأوقات منتظمة، واجعلي الماء المشروب الأساسي. تجنبي إجبار الطفل على الأكل، واستشيري مختص التغذية عند وجود حساسية أو صعوبات مستمرة في الأكل.',
      contentEn: 'Offer a variety of age-appropriate foods, including vegetables, fruits, grains and protein sources. Keep regular meal times and make water the main drink. Avoid forcing a child to eat. Consult a qualified professional about allergies or persistent feeding difficulties.',
      category: 'nutrition',
      icon: '🥗'
    },
    {
      id: 'sleep-guide',
      titleAr: 'نوم الطفل',
      titleEn: 'Child Sleep',
      summaryAr: 'نصائح تساعد على تنظيم نوم الطفل.',
      summaryEn: 'Tips to help establish a healthy sleep routine.',
      contentAr: 'حاولي الالتزام بوقت ثابت للنوم والاستيقاظ، واتبعي روتينًا هادئًا قبل النوم مثل القراءة أو الاستحمام. اجعلي غرفة النوم مريحة وهادئة، وقللي استخدام الشاشات قبل موعد النوم. تختلف احتياجات النوم حسب عمر الطفل، لذلك راجعي إرشادات النوم المناسبة لعمره.',
      contentEn: 'Try to keep consistent sleep and wake times. Follow a calm bedtime routine such as reading or bathing. Keep the bedroom comfortable and quiet, and reduce screen use before bedtime. Sleep needs vary by age, so follow age-appropriate sleep guidance.',
      category: 'sleep',
      icon: '🌙'
    },
    {
      id: 'growth-guide',
      titleAr: 'مراحل النمو',
      titleEn: 'Growth Milestones',
      summaryAr: 'معلومات عن نمو الطفل وتطوره.',
      summaryEn: 'Information about child growth and development.',
      contentAr: 'يمر الأطفال بمراحل نمو مختلفة، وقد يختلف توقيت اكتساب المهارات من طفل لآخر. تابعي تطور الحركة واللغة والتفاعل الاجتماعي، وسجلي ملاحظاتك في ملف الطفل. إذا لاحظتِ فقدان مهارة مكتسبة أو كان لديك قلق بشأن التطور، ناقشي ذلك مع طبيب الأطفال.',
      contentEn: 'Children reach developmental milestones at different times. Observe movement, language and social interaction, and keep notes in the child profile. If a child loses an acquired skill or you have concerns about development, discuss them with a pediatrician.',
      category: 'growth',
      icon: '🌱'
    }
  ];

  
const customGuides = (records['health-guides'] || []).map((item, index) => {
  const isNutritionGuide = [
    'التغذية الصحية للأطفال',
    'التغذية الصحية للطفل'
  ].includes((item.name || '').trim());

  return {
    id: `custom-${index}`,

    titleAr: item.name || 'إرشاد جديد',
    titleEn: isNutritionGuide
      ? 'Healthy Nutrition for Children'
      : item.name || 'New guide',

    summaryAr: item.details || 'إرشاد صحي إضافي.',
    summaryEn: isNutritionGuide
      ? 'Educational tips and information'
      : item.details || 'Additional health guide.',

    contentAr: isNutritionGuide
      ? 'احرصي على تقديم أطعمة متنوعة ومناسبة لعمر الطفل، تشمل الخضروات والفواكه والحبوب ومصادر البروتين. قدمي الوجبات في أوقات منتظمة، وشجعي الطفل على شرب الماء. تجنبي إجباره على تناول الطعام، وراقبي أي علامات للحساسية الغذائية. عند وجود صعوبات مستمرة في التغذية، استشيري طبيب الأطفال أو أخصائي التغذية.'
      : item.details || 'لا توجد تفاصيل إضافية.',

    contentEn: isNutritionGuide
      ? 'Offer a variety of age-appropriate foods, including vegetables, fruits, grains and protein sources. Serve meals at regular times and encourage your child to drink water. Avoid forcing your child to eat, and watch for signs of food allergies. Consult a pediatrician or nutritionist if feeding difficulties persist.'
      : item.details || 'No additional details.',

    category: item.category || 'nutrition',
    icon: '📘',
    custom: true,
    originalIndex: index
  };
});


  const allGuides = [...guides, ...customGuides];

  const filteredGuides = healthGuideFilter === 'all'
    ? allGuides
    : allGuides.filter(guide => guide.category === healthGuideFilter);

  return `
    <div class="page-heading suny-guides-heading">
      <div>
        <div class="eyebrow">SUNY</div>
        <h1>${t('الإرشادات الصحية', 'Health Guides')}</h1>
        <p class="suny-page-intro">
          ${t(
            'معلومات موثوقة تساعدك في رعاية طفلك.',
            'Helpful information to support your child’s care.'
          )}
        </p>
      </div>

      <button class="action-btn suny-guide-add" data-add="health-guides">
        ＋ ${t('إضافة', 'Add')}
      </button>
    </div>

    <div class="suny-guide-filters">
      ${categories.map(category => `
        <button
          type="button"
          class="suny-guide-filter ${category.color} ${healthGuideFilter === category.id ? 'active' : ''}"
          data-guide-filter="${category.id}"
        >
          ${t(category.ar, category.en)}
        </button>
      `).join('')}
    </div>

    <div class="suny-guides-grid">
      ${filteredGuides.length ? filteredGuides.map(guide => {
        const category = categories.find(item => item.id === guide.category);

        return `
          <article class="suny-guide-card">

            <div class="suny-guide-icon ${category?.color || 'pink'}">
              ${guide.icon}
            </div>

            <h3>${escapeHtml(locale === 'ar' ? guide.titleAr : guide.titleEn)}</h3>

            <p class="suny-guide-summary">
              ${escapeHtml(locale === 'ar' ? guide.summaryAr : guide.summaryEn)}
            </p>

            <details class="suny-guide-details">
              <summary>
                ${t('اقرئي المزيد', 'Read more')}
                <span>›</span>
              </summary>
              <p>
                ${escapeHtml(locale === 'ar' ? guide.contentAr : guide.contentEn)}
              </p>
            </details>

            <div class="suny-guide-card-footer">
              <span class="suny-guide-tag ${category?.color || 'pink'}">
                ${t(category?.ar || 'إرشاد صحي', category?.en || 'Health guide')}
              </span>

              ${guide.custom ? `
                <button
                  type="button"
                  class="suny-guide-delete"
                  data-delete="health-guides"
                  data-index="${guide.originalIndex}"
                >
                  ${t('حذف', 'Delete')}
                </button>
              ` : ''}
            </div>

          </article>
        `;
      }).join('') : `
        <div class="suny-guide-empty">
          <span>📚</span>
          <p>${t('لا توجد إرشادات في هذا التصنيف.','No guides in this category.')}</p>
        </div>
      `}
    </div>

    <div class="suny-guide-note">
      ℹ️
      <p>
        ${t(
          'هذه الإرشادات للتثقيف والتوعية، ولا تغني عن استشارة الطبيب أو المختص.',
          'These guides are for educational purposes and do not replace advice from a healthcare professional.'
        )}
      </p>
    </div>
  `;
}


  
function communityPage() {
  records.communityPosts ||= [];

  // إضافة مشاركة تجريبية واحدة مع تعليقين لعرض شكل المجتمع
  const demoId = 'suny-mothers-demo';

  let demoPost = records.communityPosts.find(post => post.id === demoId);

  if (!demoPost) {
    demoPost = {
      id: demoId,
      author: 'أم خالد',
      text: 'طفلي صار يرفض الخضروات بالفترة الأخيرة، مع إنه كان يتقبلها قبل. وش الطرق اللي نفعت مع أطفالكم لتشجيعهم على تجربة أطعمة جديدة بدون ضغط؟',
      createdAt: '2026-11-27T16:30:00.000Z',
      likes: ['أم سارة', 'أم جود', 'أم نورة'],
      comments: [
        {
          id: 'suny-mother-comment-1',
          author: 'أم نورة',
          text: 'جربي تقدمين له الخضار بأشكال وألوان مختلفة، وخليه يختار بنفسه النوع اللي يبي يجربه. هالطريقة خلت وقت الأكل ألطف عندنا.',
          createdAt: '2026-11-27T17:00:00.000Z'
        },
        {
          id: 'suny-mother-comment-2',
          author: 'أم ريم',
          text: 'أنا أقدم كمية صغيرة جنب الأكل اللي يحبه، وأكرر المحاولة بأيام مختلفة بدون إجبار. أحيانًا يحتاج الطفل يشوف الأكل أكثر من مرة قبل ما يتقبله.',
          createdAt: '2026-11-27T17:20:00.000Z'
        }
      ],
      isDemo: true
    };

    records.communityPosts.push(demoPost);
    save();
  }

  const posts = [...records.communityPosts].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  return `
    <div class="page-heading suny-community-heading">
      <div>
        <div class="eyebrow">SUNY · ${t('نتشارك الخبرة', 'SHARE & SUPPORT')}</div>
        <h1>${t('المجتمع', 'Community')}</h1>
        <p class="suny-page-intro">
          ${t(
            'شاركي أسئلتك وتجاربك مع أولياء الأمور.',
            'Share your questions and experiences with other parents.'
          )}
        </p>
      </div>
    </div>

    <div class="suny-community-layout">

      <aside class="suny-community-guidelines">
        <h2>${t('إرشادات المجتمع', 'Community Guidelines')}</h2>
        <ul>
          <li>${t('احترمي الآخرين', 'Respect others')}</li>
          <li>${t('لا تشاركي بيانات طبية شخصية', 'Do not share private medical information')}</li>
          <li>${t('الآراء لا تغني عن الطبيب', 'Opinions do not replace medical advice')}</li>
        </ul>
      </aside>

      <div class="suny-community-main">

        <section class="suny-community-compose">
          <div class="suny-community-compose-row">
            <span class="suny-community-avatar">
              ${escapeHtml((currentUser || 'ن').trim().slice(0, 1))}
            </span>

            <form id="communityPostForm">
              <textarea
                class="suny-form-control"
                name="postText"
                rows="3"
                maxlength="1000"
                required
                placeholder="${t('اكتبي سؤالًا أو تجربتك هنا...', 'Write a question or share your experience...')}"
              ></textarea>

              <div class="suny-community-compose-actions">
                <div class="suny-community-post-types">
                  <span>❔ ${t('سؤال', 'Question')}</span>
                  <span>🌿 ${t('تجربة', 'Experience')}</span>
                </div>

                <button class="action-btn" type="submit">
                  ${t('نشر المنشور', 'Publish post')} ›
                </button>
              </div>
            </form>
          </div>
        </section>

        <div class="suny-community-posts">
          ${posts.map(post => {
            post.likes ||= [];
            post.comments ||= [];

            return `
              <article class="suny-community-post">

                <div class="suny-community-post-header">
                  <div class="suny-community-author">
                    <span class="suny-community-avatar">
                      ${escapeHtml((post.author || '؟').trim().slice(0, 1))}
                    </span>

                    <div>
                      <strong>${escapeHtml(post.author || t('ولي أمر', 'Parent'))}</strong>
                      <small>
                        ${new Date(post.createdAt).toLocaleDateString(
                          locale === 'ar' ? 'ar-SA' : 'en-GB'
                        )}
                      </small>
                    </div>
                  </div>

                  ${post.author === currentUser && !post.isDemo ? `
                    <button
                      type="button"
                      class="suny-delete"
                      data-community-delete="${escapeHtml(post.id)}"
                    >
                      ${t('حذف', 'Delete')}
                    </button>
                  ` : ''}
                </div>

                <p class="suny-community-post-text">
                  ${escapeHtml(post.text)}
                </p>

                <div class="suny-community-actions">
                  <button
                    type="button"
                    data-community-like="${escapeHtml(post.id)}"
                  >
                    ${post.likes.includes(currentUser) ? '❤️' : '♡'}
                    ${t('إعجاب', 'Like')} (${post.likes.length})
                  </button>

                  <span>
                    💬 ${post.comments.length} ${t('تعليق', 'Comments')}
                  </span>
                </div>

                ${post.comments.length ? `
                  <div class="suny-community-comments">
                    ${post.comments.map(comment => `
                      <div class="suny-community-comment">
                        <div class="suny-community-comment-avatar">
                          ${escapeHtml((comment.author || '؟').trim().slice(0, 1))}
                        </div>

                        <div class="suny-community-comment-body">
                          <strong>${escapeHtml(comment.author || t('ولي أمر', 'Parent'))}</strong>
                          <p>${escapeHtml(comment.text)}</p>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                ` : ''}

                <form
                  class="community-comment-form suny-comment-form"
                  data-post-id="${escapeHtml(post.id)}"
                >
                  <input
                    class="suny-form-control"
                    name="commentText"
                    required
                    maxlength="500"
                    placeholder="${t('اكتبي تعليقًا لطيفًا أو نصيحة...', 'Write a kind comment or tip...')}"
                  >

                  <button class="action-btn" type="submit">
                    ${t('إرسال', 'Send')}
                  </button>
                </form>

              </article>
            `;
          }).join('')}
        </div>

      </div>
    </div>
  `;
}


  
function notificationsPage() {
  const notifications = records.notifications || [];

  const unreadCount = notifications.filter(item => !item.read).length;

  return `
    <div class="page-heading suny-notifications-heading">
      <div>
        <div class="eyebrow">SUNY</div>
        <h1>${t('الإشعارات', 'Notifications')}</h1>
        <p class="suny-page-intro">
          ${t(
            'كل ما يخص أطفالك في مكان واحد.',
            'Everything related to your children in one place.'
          )}
        </p>
      </div>

      ${unreadCount ? `
        <button
          type="button"
          class="action-btn suny-mark-all"
          data-mark-all-notifications
        >
          ✓ ${t('تعليم الكل كمقروء', 'Mark all as read')}
        </button>
      ` : ''}
    </div>

    <section class="suny-notifications-panel">

      ${notifications.length ? notifications.map((item, index) => {
        const isAppointment =
          /موعد|زيارة|appointment|visit/i.test(item.name || '');

        return `
          <article class="suny-notification-row ${item.read ? 'is-read' : 'is-unread'}">

            <div class="suny-notification-icon ${isAppointment ? 'appointment' : 'general'}">
              ${isAppointment ? '📅' : '♥'}
            </div>

            <div class="suny-notification-content">
              <h3>${escapeHtml(localizedRecordText(item, 'name') || t('إشعار جديد', 'New notification'))}</h3>

              <p>
                ${escapeHtml(localizedRecordText(item, 'details'))}
              </p>
            </div>

            <div class="suny-notification-meta">
              <span class="suny-notification-date">
                ${item.date ? dateText(item.date) : ''}
              </span>

              ${!item.read ? `
                <span class="suny-unread-label">
                  ${t('جديد', 'New')}
                </span>
              ` : ''}
            </div>

            <button
              type="button"
              class="suny-notification-delete"
              data-delete="notifications"
              data-index="${index}"
            >
              ${t('حذف', 'Delete')}
            </button>

          </article>
        `;
      }).join('') : `
        <div class="suny-notifications-empty">
          <span>🔔</span>
          <h3>${t('لا توجد إشعارات حاليًا', 'No notifications yet')}</h3>
          <p>${t('ستظهر هنا التنبيهات والتذكيرات الجديدة.', 'New alerts and reminders will appear here.')}</p>
        </div>
      `}

    </section>

    <div class="suny-notifications-count">
      ${t('عدد السجلات:', 'Total notifications:')}
      ${notifications.length}
    </div>
  `;
}


  
function growthPage() {
  records.growth ||= [];

  const children = records.children || [];
  const selectedChild = window.sunyGrowthChild || children[0]?.name || '';

  const measurements = records.growth
    .map((item, index) => ({ ...item, originalIndex: index }))
    .filter(item =>
      item.childName === selectedChild &&
      Number.isFinite(Number(item.height)) &&
      Number.isFinite(Number(item.weight))
    )
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const latest = measurements[measurements.length - 1];

  const chartWidth = 560;
  const chartHeight = 170;
  const values = measurements.map(item => Number(item.height));
  const minValue = values.length ? Math.min(...values) - 5 : 0;
  const maxValue = values.length ? Math.max(...values) + 5 : 100;
  const range = Math.max(maxValue - minValue, 1);

  const points = measurements.map((item, index) => {
    const x = measurements.length === 1
      ? chartWidth / 2
      : 12 + index * (chartWidth - 24) / (measurements.length - 1);

    const y = chartHeight - 12 -
      ((Number(item.height) - minValue) / range) * (chartHeight - 24);

    return `${x},${y}`;
  });

  const linePoints = points.join(' ');
  const areaPoints = points.length
    ? `12,${chartHeight} ${linePoints} ${chartWidth - 12},${chartHeight}`
    : '';

  const childOptions = children.map(child => `
    <option value="${escapeHtml(child.name)}"
      ${child.name === selectedChild ? 'selected' : ''}>
      ${escapeHtml(child.name)}
    </option>
  `).join('');

  return `
    <div class="page-heading">
      <div>
        <div class="eyebrow">SUNY</div>
        <h1>${t('سجل النمو', 'Growth Record')}</h1>
        <p class="suny-page-intro">
          ${t('تابعي طول ووزن طفلك مع الوقت.', 'Track your child’s height and weight over time.')}
        </p>
      </div>

      <button type="button" class="action-btn" data-growth-toggle>
        + ${t('إضافة قياس', 'Add measurement')}
      </button>
    </div>

    ${children.length ? `
      <section class="suny-growth-filter">
        <label for="growthChild">${t('اختاري الطفل', 'Select child')}</label>
        <select id="growthChild" class="suny-form-control">
          ${childOptions}
        </select>
      </section>

      <section class="suny-growth-form-panel" id="growthFormPanel" hidden>
        <h2>${t('إضافة قياس جديد', 'Add a new measurement')}</h2>

        <form id="growthMeasurementForm">
          <div class="suny-growth-form-grid">
            <div class="field">
              <label for="growthDate">${t('تاريخ القياس', 'Measurement date')}</label>
              <input id="growthDate" name="date" type="date"
                value="${new Date().toISOString().slice(0,10)}" required>
            </div>

            <div class="field">
              <label for="growthHeight">${t('الطول (سم)', 'Height (cm)')}</label>
              <input id="growthHeight" name="height" type="number"
                min="1" max="250" step="0.1" placeholder="مثال: 112" required>
            </div>

            <div class="field">
              <label for="growthWeight">${t('الوزن (كجم)', 'Weight (kg)')}</label>
              <input id="growthWeight" name="weight" type="number"
                min="0.1" max="300" step="0.1" placeholder="مثال: 19" required>
            </div>
          </div>

          <div class="field">
            <label for="growthDetails">${t('ملاحظات (اختياري)', 'Notes (optional)')}</label>
            <input id="growthDetails" name="details"
              placeholder="${t('أضيفي أي ملاحظات عن القياس', 'Add notes about this measurement')}">
          </div>

          <div class="suny-growth-form-actions">
            <button type="submit" class="action-btn">
              ${t('حفظ القياس', 'Save measurement')}
            </button>
            <button type="button" class="suny-growth-cancel" data-growth-toggle>
              ${t('إلغاء', 'Cancel')}
            </button>
          </div>
        </form>
      </section>

      <div class="suny-growth-layout">
        <div class="suny-growth-stats">
          <section class="suny-growth-stat-card">
            <span class="suny-growth-stat-icon">📏</span>
            <div>
              <strong>${latest ? `${latest.height} ${t('سم', 'cm')}` : '—'}</strong>
              <small>${t('آخر طول مسجل', 'Latest height')}</small>
            </div>
          </section>

          <section class="suny-growth-stat-card">
            <span class="suny-growth-stat-icon weight">⚖️</span>
            <div>
              <strong>${latest ? `${latest.weight} ${t('كجم', 'kg')}` : '—'}</strong>
              <small>${t('آخر وزن مسجل', 'Latest weight')}</small>
            </div>
          </section>
        </div>

        <section class="suny-growth-chart-card">
          <div class="suny-growth-card-heading">
            <h2>${t('الطول (سم)', 'Height (cm)')}</h2>
            <span class="suny-growth-child-tag">${escapeHtml(selectedChild)}</span>
          </div>

          ${measurements.length ? `
            <svg viewBox="0 0 ${chartWidth} ${chartHeight}"
              class="suny-growth-chart" role="img"
              aria-label="${t('رسم بياني لتغير الطول', 'Height growth chart')}">

              ${[35, 80, 125, 170].map(y => `
                <line x1="12" y1="${y}" x2="548" y2="${y}"
                  stroke="#F0E6DC" stroke-width="1"/>
              `).join('')}

              <polygon points="${areaPoints}" fill="#FCE4EC" opacity=".7"/>

              <polyline points="${linePoints}" fill="none"
                stroke="#D9648A" stroke-width="3"
                stroke-linecap="round" stroke-linejoin="round"/>

              ${measurements.map((item, index) => {
                const [x, y] = points[index].split(',');
                return `<circle cx="${x}" cy="${y}" r="5"
                  fill="#FFFFFF" stroke="#D9648A" stroke-width="3"/>`;
              }).join('')}
            </svg>

            <div class="suny-growth-chart-dates">
              ${measurements.map(item => `
                <span>${dateText(item.date)}</span>
              `).join('')}
            </div>
          ` : `
            <div class="suny-growth-chart-empty">
              <span>📈</span>
              <p>${t('أضيفي قياسات الطول لعرض تطور النمو هنا.', 'Add height measurements to see the growth chart here.')}</p>
            </div>
          `}
        </section>
      </div>

      <section class="suny-growth-history">
        <div class="suny-growth-history-heading">
          <h2>${t('سجل القياسات', 'Measurement history')}</h2>
          <span>${t('عدد القياسات:', 'Measurements:')} ${measurements.length}</span>
        </div>

        ${measurements.length ? `
          <div class="suny-growth-table-wrap">
            <table class="suny-growth-table">
              <thead>
                <tr>
                  <th>${t('القياس', 'Measurement')}</th>
                  <th>${t('الطول', 'Height')}</th>
                  <th>${t('الوزن', 'Weight')}</th>
                  <th>${t('التاريخ', 'Date')}</th>
                  <th>${t('إجراء', 'Action')}</th>
                </tr>
              </thead>
              <tbody>
                ${[...measurements].reverse().map(item => `
                  <tr>
                    <td>${t('قياس الطول والوزن', 'Height and weight')}</td>
                    <td>${item.height} ${t('سم', 'cm')}</td>
                    <td>${item.weight} ${t('كجم', 'kg')}</td>
                    <td>${dateText(item.date)}</td>
                    <td>
                      <button type="button" class="suny-growth-delete"
                        data-delete="growth" data-index="${item.originalIndex}">
                        ${t('حذف', 'Delete')}
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : `
          <div class="suny-growth-no-records">
            ${t('لا توجد قياسات مسجلة لهذا الطفل حتى الآن.', 'No measurements recorded for this child yet.')}
          </div>
        `}
      </section>

      <p class="suny-growth-note">
        ${t('ملاحظة: سجل النمو مخصص لمتابعة القياسات، ولا يغني عن تقييم الطبيب أو مخططات النمو المعتمدة حسب عمر الطفل.', 'Note: This record is for tracking measurements and does not replace a healthcare professional’s assessment or age-appropriate growth charts.')}
      </p>

    ` : `
      <section class="suny-growth-no-records">
        ${t('أضيفي ملف طفل أولًا حتى تتمكني من تسجيل قياساته.', 'Add a child profile first to record measurements.')}
        <button type="button" class="action-btn" data-page="children">
          ${t('الانتقال إلى أطفالي', 'Go to My Children')}
        </button>
      </section>
    `}
  `;
}


  
function settingsPage() {
  const childrenCount = (records.children || []).length;
  const healthCount = (records['health-records'] || []).length;
  const analysisCount = (records.symptomRecords || []).length;

  return `
    <div class="page-heading settings-heading">
      <div>
        <div class="eyebrow">SUNY</div>
        <h1>${t('إعدادات الحساب','Account Settings')}</h1>
        <p>${t(
          'إدارة معلومات حسابك وتفضيلات استخدام المنصة.',
          'Manage your account information and platform preferences.'
        )}</p>
      </div>
    </div>

    <section class="settings-profile-card">
      <div class="settings-avatar">
        ${escapeHtml(currentUser.trim().charAt(0) || 'S')}
      </div>
      <div class="settings-profile-info">
        <h2>${escapeHtml(currentUser)}</h2>
        <p>${t('حساب ولي الأمر','Parent Account')}</p>
        <span class="settings-status">
          <span></span>
          ${t('الحساب نشط','Active account')}
        </span>
      </div>
      <div class="settings-profile-icon">♡</div>
    </section>

    <div class="settings-grid">

      <section class="page-panel settings-card">
        <div class="settings-section-title">
          <span class="settings-icon pink">♙</span>
          <div>
            <h2>${t('معلومات الحساب','Account Information')}</h2>
            <p>${t('تحديث بيانات ولي الأمر','Update parent information')}</p>
          </div>
        </div>

        <div class="field">
          <label for="settingsName">
            ${t('اسم ولي الأمر','Parent name')}
          </label>
          <input
            id="settingsName"
            value="${escapeHtml(currentUser)}"
            placeholder="${t('اكتبي اسمك','Enter your name')}"
          >
        </div>

        <button class="action-btn settings-save" id="saveSettings">
          ${t('حفظ التغييرات','Save changes')}
        </button>
      </section>

      <section class="page-panel settings-card">
        <div class="settings-section-title">
          <span class="settings-icon purple">◎</span>
          <div>
            <h2>${t('إعدادات اللغة','Language Settings')}</h2>
            <p>${t('اختاري لغة استخدام المنصة','Choose your platform language')}</p>
          </div>
        </div>

        <div class="settings-language-box">
          <div>
            <strong>${t('اللغة الحالية','Current language')}</strong>
            <p>${locale === 'ar' ? 'العربية' : 'English'}</p>
          </div>
          <span class="settings-language-symbol">🌐</span>
        </div>

        <p class="settings-description">
          ${t(
            'يمكنك التبديل بين العربية والإنجليزية من زر اللغة الموجود أعلى الصفحة.',
            'You can switch between Arabic and English using the language button at the top of the page.'
          )}
        </p>
      </section>

      <section class="page-panel settings-card">
        <div class="settings-section-title">
          <span class="settings-icon green">▤</span>
          <div>
            <h2>${t('ملخص بياناتك','Your Data Summary')}</h2>
            <p>${t('نظرة سريعة على بيانات المنصة','A quick overview of your platform data')}</p>
          </div>
        </div>

        <div class="settings-stats">
          <div class="settings-stat">
            <strong>${childrenCount}</strong>
            <span>${t('الأطفال','Children')}</span>
          </div>
          <div class="settings-stat">
            <strong>${healthCount}</strong>
            <span>${t('السجلات الصحية','Health records')}</span>
          </div>
          <div class="settings-stat">
            <strong>${analysisCount}</strong>
            <span>${t('التحليلات','Analyses')}</span>
          </div>
        </div>
      </section>

      <section class="page-panel settings-card">
        <div class="settings-section-title">
          <span class="settings-icon orange">♧</span>
          <div>
            <h2>${t('الخصوصية وحماية البيانات','Privacy & Data')}</h2>
            <p>${t('معلومات حول بياناتك في SUNY','Information about your SUNY data')}</p>
          </div>
        </div>

        <div class="settings-privacy-box">
          <span>🔒</span>
          <div>
            <strong>${t('بياناتك محفوظة في متصفحك','Your data is stored in your browser')}</strong>
            <p>${t(
              'في النسخة التجريبية الحالية، تُحفظ البيانات باستخدام التخزين المحلي (Local Storage).',
              'In this prototype, data is stored using browser Local Storage.'
            )}</p>
          </div>
        </div>

        <button class="settings-link" data-page="privacy">
          ${t('عرض سياسة الخصوصية','View Privacy Policy')} ←
        </button>
      </section>

    </div>
  `;
}


  function privacyPage() {
    return `
      <div class="page-heading">
        <div>
          <div class="eyebrow">SUNY</div>
          <h1>${t('سياسة الخصوصية','Privacy policy')}</h1>
        </div>
      </div>

      <section class="page-panel">
        <h2>
          ${t('خصوصية طفلك أولويتنا','Your child’s privacy comes first')}
        </h2>

        <p>
          ${t(
            'تهدف منصة SUNY إلى تنظيم معلومات صحة الأطفال وتسهيل متابعتها من قبل أولياء الأمور.',
            'SUNY aims to help parents organize and follow their children’s health information.'
          )}
        </p>

        <h3>${t('المعلومات المخزنة','Stored information')}</h3>
        <p>
          ${t(
            'في هذه النسخة التجريبية، تُحفظ البيانات داخل المتصفح باستخدام التخزين المحلي (Local Storage)، ولا يعني ذلك وجود قاعدة بيانات أو نظام حماية متكامل.',
            'In this prototype, data is stored in the browser using Local Storage. This does not mean that a complete database or security system is in place.'
          )}
        </p>

        <h3>${t('المعلومات الصحية','Health information')}</h3>
        <p>
          ${t(
            'المعلومات المعروضة لأغراض تنظيمية وتثقيفية، ولا تغني عن استشارة الطبيب.',
            'Information is provided for organizational and educational purposes and does not replace professional medical advice.'
          )}
        </p>
      </section>`;
  }

  function render() {
    const pages = {
      dashboard,
      children: childrenPage,
      'health-records': healthRecordsPage,
      vaccinations: vaccinationsPage,
      appointments: appointmentsPage,
      'health-guides': healthGuidesPage,
      community: communityPage,
      notifications: notificationsPage,
      growth: growthPage,
      'ai-symptoms': symptomAnalysisPage,
      settings: settingsPage,
      privacy: privacyPage
    };

    const content = pages[page] || dashboard;
    $('#main-content').innerHTML = content();

    $$('.nav-item[data-page]').forEach(button => {
      button.classList.toggle('active', button.dataset.page === page);
    });

    $('#crumbLabel').textContent = title(page);
    $('#unreadBadge').textContent =
  records.notifications.filter(item => !item.read).length;
  }

  function goToPage(nextPage) {
    if (!keys[nextPage]) return;

    page = nextPage;

    $('#sidebar').classList.remove('open');    render();

    window.scrollTo({top:0,behavior:'smooth'});
  }

  function showToast(message) {
    const toast = $('#toast');

    toast.textContent = message;
    toast.classList.remove('hidden');

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
      toast.classList.add('hidden');
    },3000);
  }

  

function openModal(collection) {
  activeCollection = collection;

  $('#modalTitle').textContent =
    t(`إضافة إلى ${title(collection)}`, `Add to ${title(collection)}`);

  $('#fieldNameLabel').textContent =
    t('الاسم / العنوان', 'Name / Title');

  $('#fieldDateLabel').textContent =
    t('التاريخ', 'Date');

  $('#fieldDetailsLabel').textContent =
    t('التفاصيل / الملاحظات', 'Details / Notes');

  $('#recordForm').reset();

  $('#recordDate').value = new Date().toISOString().slice(0, 10);

  const childField = $('#appointmentChildField');
  const childSelect = $('#appointmentChild');

  if (childField && childSelect) {
    childField.hidden = collection !== 'appointments';

    childSelect.innerHTML = `
      <option value="">${t('اختاري الطفل (اختياري)', 'Choose a child (optional)')}</option>
      ${(records.children || []).map(child => `
        <option value="${escapeHtml(child.name)}">
          ${escapeHtml(child.name)}
        </option>
      `).join('')}
    `;
  }

  $('#modalBackdrop').classList.add('show');
}


  function closeModal() {
    $('#modalBackdrop').classList.remove('show');
  }

  function deleteRecord(collection,index) {
    if (!records[collection] || !records[collection][index]) return;

    const confirmed = confirm(
      t(
        'هل أنت متأكدة من حذف هذا السجل؟',
        'Are you sure you want to delete this record?'
      )
    );

    if (!confirmed) return;

    records[collection].splice(index,1);
    save();
    render();

    showToast(t('تم حذف السجل','Record deleted'));
  }

  async function analyzeSymptoms(form) {
    const button = $('#symptomAnalyzeButton');
    const formData = new FormData(form);

    const childName = String(formData.get('childName') || '').trim();
    const symptoms = formData.getAll('symptoms').map(String);
    const duration = String(formData.get('duration') || '').trim();
    const date = String(formData.get('date') || '');
    const temperatureValue = String(formData.get('temperature') || '').trim();
    const severity = String(formData.get('severity') || '').trim();
    const activity = String(formData.get('activity') || '').trim();
    const appetite = String(formData.get('appetite') || '').trim();

    const child = records.children.find(c => c.name === childName);

    if (!child) {
      showToast(
        t('اختاري طفلًا مسجلًا أولًا','Please select a registered child')
      );
      return;
    }

    if (!symptoms.length) {
      showToast(
        t('اختاري عرضًا واحدًا على الأقل','Please select at least one symptom')
      );
      return;
    }

    if (!duration || !severity || !activity || !appetite) {
      showToast(
        t('يرجى إكمال جميع خيارات الحالة','Please complete all case options')
      );
      return;
    }

    const temperature = temperatureValue
      ? Number(temperatureValue)
      : null;

    const ageMonths = childAgeMonths(child.date);
    const age = ageMonths === '' ? null : ageMonths;

    const notes = [
      `شدة الأعراض: ${severity}`,
      `نشاط الطفل: ${activity}`,
      `الأكل والشرب: ${appetite}`
    ].join('\n');

    button.disabled = true;
    button.textContent = t('جاري تحليل الحالة...','Analyzing case...');

    try {
      const response = await fetch(
        '/api/symptom-analysis',
        {
          method:'POST',
          headers:{
            'Content-Type':'application/json'
          },
          body:JSON.stringify({
            childName,
            age,
            symptoms:symptoms.join('، '),
            temperature,
            duration,
            notes
          })
        }
      );

      const responseText = await response.text();

      let result;

      try {
        result = JSON.parse(responseText);
      } catch {
        console.error('SERVER RESPONSE:',responseText);

        throw new Error(
          'رد الخادم غير مفهوم. تفاصيل الرد: ' +
          responseText.slice(0,300)
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || t(
          'تعذر تحليل الحالة. حاولي مرة أخرى.',
          'Unable to analyze the case. Please try again.'
        ));
      }

      const newRecord = {
        childName,
        age,
        symptoms:symptoms.join('، '),
        temperature,
        duration,
        severity,
        activity,
        appetite,
        notes,
        date,
        analysis:result.analysis || '',
        riskLevel:result.riskLevel || 'غير محدد',
        createdAt:new Date().toISOString()
      };

      records.symptomRecords.push(newRecord);
      save();

      render();

      showToast(
        t('تم حفظ نتيجة التحليل','Analysis result saved')
      );

    } catch (error) {
      console.error('Symptom analysis error:',error);

      showToast(error.message || t(
        'حدث خطأ أثناء الاتصال بالخادم. تأكدي من تشغيل السيرفر.',
        'Connection error. Make sure the server is running.'
      ));

    } finally {
      const newButton = $('#symptomAnalyzeButton');

      if (newButton) {
        newButton.disabled = false;
        newButton.textContent =
          `✧ ${t('تحليل الحالة','Analyze case')}`;
      }
    }
  }

  document.addEventListener('change', event => {
   
if (event.target.id === 'growthChild') {
  window.sunyGrowthChild = event.target.value;
  render();
  return;
}
    const vaccineCheckbox = event.target.closest('[data-vaccine-done]');
    if (!vaccineCheckbox) return;
    records.vaccinationStatus ||= {};
    const key = vaccineCheckbox.dataset.vaccineDone;
    records.vaccinationStatus[key] = vaccineCheckbox.checked
      ? {completed:true, completedAt:new Date().toISOString()}
      : {completed:false, completedAt:null};
    save();
    render();
    showToast(t('تم تحديث حالة التطعيم','Vaccination status updated'));
  });


const globalSearch = document.querySelector('#globalSearch');
const globalSearchResults = document.querySelector('#globalSearchResults');

if (globalSearch && globalSearchResults) {

  const searchableCollections = {
    children: 'children',
    'health-records': 'health-records',
    vaccinations: 'vaccinations',
    appointments: 'appointments',
    'health-guides': 'health-guides',
    notifications: 'notifications',
    growth: 'growth'
  };

  const staticGuides = [
    {
      name: 'التغذية الصحية للطفل',
      details: 'Healthy Nutrition for Children — التغذية المتوازنة والخضروات والفواكه والحبوب والبروتين',
      page: 'health-guides'
    },
    {
      name: 'نوم الطفل',
      details: 'Child Sleep — تنظيم النوم ووقت الاستيقاظ وروتين النوم',
      page: 'health-guides'
    },
    {
      name: 'مراحل النمو',
      details: 'Growth Milestones — تطور الحركة واللغة والتفاعل الاجتماعي',
      page: 'health-guides'
    }
  ];

  function normalizeSearch(value) {
    return String(value || '')
      .toLowerCase()
      .normalize('NFKC')
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .trim();
  }

  function getSearchableText(item) {
    if (item === null || item === undefined) return '';

    if (typeof item === 'object') {
      return Object.values(item)
        .map(value => getSearchableText(value))
        .join(' ');
    }

    return String(item);
  }

  globalSearch.addEventListener('input', () => {
    const query = normalizeSearch(globalSearch.value);
    globalSearchResults.innerHTML = '';

    if (!query) {
      globalSearchResults.classList.remove('show');
      return;
    }

    const results = [];

    // البحث في السجلات الأساسية
    Object.entries(searchableCollections).forEach(([key, collection]) => {
      (records[collection] || []).forEach(item => {
        const searchableText = normalizeSearch(getSearchableText(item));

        if (searchableText.includes(query)) {
          results.push({
            name: item.name || item.childName || item.title || '—',
            details: item.details || item.text || item.symptoms || '',
            label: title(key),
            page: key
          });
        }
      });
    });

    // البحث في منشورات المجتمع وتعليقاتها
    (records.communityPosts || []).forEach(post => {
      if (normalizeSearch(getSearchableText(post)).includes(query)) {
        results.push({
          name: post.author || t('منشور في المجتمع', 'Community post'),
          details: post.text || '',
          label: title('community'),
          page: 'community'
        });
      }
    });

    // البحث في نتائج تحليل الأعراض
    (records.symptomRecords || []).forEach(item => {
      if (normalizeSearch(getSearchableText(item)).includes(query)) {
        results.push({
          name: item.childName || t('تحليل الأعراض', 'Symptom analysis'),
          details: item.symptoms || item.notes || '',
          label: title('ai-symptoms'),
          page: 'ai-symptoms'
        });
      }
    });

    // البحث في الإرشادات الثابتة حتى لو لم نفتح صفحتها
    staticGuides.forEach(guide => {
      if (
        normalizeSearch(guide.name + ' ' + guide.details)
          .includes(query)
      ) {
        results.push({
          ...guide,
          label: title('health-guides')
        });
      }
    });

    // منع تكرار النتيجة نفسها
    const uniqueResults = results.filter((item, index, array) =>
      array.findIndex(result =>
        result.page === item.page &&
        result.name === item.name
      ) === index
    );

    globalSearchResults.innerHTML = uniqueResults.length
      ? uniqueResults.map((item, index) => `
          <button
            type="button"
            class="global-search-result"
            data-search-result="${index}"
          >
            ${escapeHtml(item.name)}
            <small>
              ${escapeHtml(item.label)}
              ${item.details ? ' — ' + escapeHtml(item.details) : ''}
            </small>
          </button>
        `).join('')
      : `<div class="global-search-empty">
          ${t('لا توجد نتائج مطابقة', 'No matching results')}
        </div>`;

    globalSearchResults.classList.add('show');

    globalSearchResults
      .querySelectorAll('[data-search-result]')
      .forEach((button, index) => {
        button.addEventListener('click', () => {
          goToPage(uniqueResults[index].page);
          globalSearch.value = '';
          globalSearchResults.classList.remove('show');
        });
      });
  });

  document.addEventListener('click', event => {
    if (!event.target.closest('.top-search-wrap')) {
      globalSearchResults.classList.remove('show');
    }
  });
}


  document.addEventListener('click', event => {
    if (!event.target.closest('.top-search-wrap')) {
      globalSearchResults.classList.remove('show');
    }
  });
}

  document.addEventListener('click', event => {
    const growthToggle = event.target.closest('[data-growth-toggle]');

if (growthToggle) {
  const panel = document.querySelector('#growthFormPanel');

  if (panel) {
    panel.hidden = !panel.hidden;
  }

  return;
}
    
    const healthFilter = event.target.closest('[data-health-filter]');

    if (healthFilter) {
      healthRecordFilter = healthFilter.dataset.healthFilter;
      render();
      return;
    }
const pageButton = event.target.closest('[data-page]');

    if (pageButton) {
      event.preventDefault();
      goToPage(pageButton.dataset.page);
      return;
    }
    const guideFilter = event.target.closest('[data-guide-filter]');

if (guideFilter) {
  healthGuideFilter = guideFilter.dataset.guideFilter;
  render();
  return;
}

    const addButton = event.target.closest('[data-add]');

    if (addButton) {
      openModal(addButton.dataset.add);
      return;
    }

    const communityLike = event.target.closest('[data-community-like]');
    if (communityLike) {
      const post = records.communityPosts.find(item => item.id === communityLike.dataset.communityLike);
      if (post) {
        post.likes ||= [];
        post.likes = post.likes.includes(currentUser)
          ? post.likes.filter(name => name !== currentUser)
          : [...post.likes, currentUser];
        save();
        render();
      }
      return;
    }

    const communityDelete = event.target.closest('[data-community-delete]');
    if (communityDelete) {
      const post = records.communityPosts.find(item => item.id === communityDelete.dataset.communityDelete);
      if (post && post.author === currentUser && confirm(t('هل تريدين حذف المنشور؟','Delete this post?'))) {
        records.communityPosts = records.communityPosts.filter(item => item.id !== post.id);
        save();
        render();
        showToast(t('تم حذف المنشور','Post deleted'));
      }
      return;
    }
    const markAllNotifications = event.target.closest('[data-mark-all-notifications]');

if (markAllNotifications) {
  records.notifications.forEach(item => {
    item.read = true;
  });

  save();
  render();

  showToast(t('تم تعليم جميع الإشعارات كمقروءة', 'All notifications marked as read'));
  return;
}

    const deleteButton = event.target.closest('[data-delete]');

    if (deleteButton) {
      deleteRecord(
        deleteButton.dataset.delete,
        Number(deleteButton.dataset.index)
      );
      return;
    }
  });

  document.addEventListener('submit', async event => {
    if (event.target.id === 'growthMeasurementForm') {
  event.preventDefault();

  const formData = new FormData(event.target);

  const date = String(formData.get('date') || '');
  const height = Number(formData.get('height'));
  const weight = Number(formData.get('weight'));
  const details = String(formData.get('details') || '').trim();

  const childName =
  document.querySelector('#growthChild')?.value ||
  window.sunyGrowthChild ||
  '';

  if (!childName || !records.children.some(child => child.name === childName)) {
    showToast(t('اختاري الطفل أولًا', 'Please select a child'));
    return;
  }

  if (!date || !Number.isFinite(height) || !Number.isFinite(weight) ||
      height <= 0 || weight <= 0) {
    showToast(t('تحققي من بيانات القياس', 'Please check the measurement values'));
    return;
  }

  records.growth ||= [];

  records.growth.push({
    childName,
    date,
    height,
    weight,
    details
  });

  save();
  render();

  showToast(t('تم حفظ القياس بنجاح', 'Measurement saved successfully'));
  return;
}
if (event.target.id === 'communityPostForm') {
      event.preventDefault();
      const text = event.target.elements.postText.value.trim();
      if (!text) return;
      records.communityPosts.push({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
        author: currentUser,
        text,
        createdAt: new Date().toISOString(),
        likes: [],
        comments: []
      });
      save();
      render();
      showToast(t('تم نشر المنشور','Post published'));
      return;
    }

    if (event.target.matches('.community-comment-form')) {
      event.preventDefault();
      const postId = event.target.dataset.postId;
      const text = event.target.elements.commentText.value.trim();
      const post = records.communityPosts.find(item => item.id === postId);
      if (!post || !text) return;
      post.comments ||= [];
      post.comments.push({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
        author: currentUser,
        text,
        createdAt: new Date().toISOString()
      });
      save();
      render();
      showToast(t('تم إضافة التعليق','Comment added'));
      return;
    }

    if (event.target.id === 'recordForm') {
      event.preventDefault();

      const formData = new FormData(event.target);

      const name = String(formData.get('name') || $('#recordName').value || '').trim();
  const date = String(formData.get('date') || $('#recordDate').value || '');
  const details = String(formData.get('details') || $('#recordDetails').value || '').trim();

  const childName = activeCollection === 'appointments'
    ? ($('#appointmentChild')?.value || '')
    : '';

  if (!name) {
    showToast(t('اكتبي اسم الموعد أولًا', 'Enter the appointment name'));
    return;
  }

  if (!date) {
    showToast(t('اختاري تاريخ الموعد', 'Choose the appointment date'));
    return;
  }

  records[activeCollection] ||= [];

  records[activeCollection].push({
    name,
    date,
    details,
    ...(activeCollection === 'appointments' ? {
      childName,
      type: 'appointment'
    } : {})
  });

  save();
  closeModal();
  render();

  showToast(t('تم حفظ الموعد بنجاح', 'Appointment saved successfully'));
  return;
}


    if (event.target.id === 'aiSymptomsForm') {
      event.preventDefault();
      await analyzeSymptoms(event.target);
      return;
    }

    if (event.target.id === 'loginForm') {
      event.preventDefault();

      const name = $('#loginName').value.trim();

      if (!name) return;

      currentUser = name;

      localStorage.setItem('suny-html-user',currentUser);

      $('#loginScreen').classList.add('hidden');
      $('#app').classList.remove('hidden');

      applyLanguage();
    }
  });

  document.addEventListener('click', event => {
    if (
      event.target.id === 'closeModal' ||
      event.target.id === 'cancelModal'
    ) {
      closeModal();
    }

    if (event.target.id === 'modalBackdrop') {
      closeModal();
    }

    if (event.target.id === 'saveSettings') {
      const input = $('#settingsName');
      const name = input.value.trim();

      if (!name) {
        showToast(
          t('اكتبي الاسم أولًا','Please enter your name first')
        );
        return;
      }

      currentUser = name;

      localStorage.setItem('suny-html-user',currentUser);

      $('#userName').textContent = currentUser;
      $('#userAvatar').textContent = currentUser.slice(0,1);

      showToast(t('تم تحديث الحساب','Account updated'));
    }
  });

  $('#languageButton').addEventListener('click',() => {
    locale = locale === 'ar' ? 'en' : 'ar';

    localStorage.setItem('suny-html-locale',locale);

    applyLanguage();
  });

  $('#menuButton').addEventListener('click',() => {
    $('#sidebar').classList.toggle('open');
  });

  $('#logoutButton').addEventListener('click',() => {
    const confirmed = confirm(
      t('هل تريدين تسجيل الخروج؟','Do you want to sign out?')
    );

    if (!confirmed) return;

    localStorage.removeItem('suny-html-user');

    currentUser = 'ولي الأمر';
    page = 'dashboard';

    $('#loginScreen').classList.remove('hidden');
    $('#app').classList.add('hidden');
  });

  $('#year').textContent = new Date().getFullYear();

  if (localStorage.getItem('suny-html-user')) {
    $('#loginScreen').classList.add('hidden');
    $('#app').classList.remove('hidden');
  } else {
    $('#loginScreen').classList.add('hidden');
    $('#app').classList.remove('hidden');
  }

  applyLanguage();
})();
