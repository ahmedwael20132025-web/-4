import { CurriculumLesson, ProgrammingPathId } from '../types/fahhemny';

export const OFFICIAL_MINISTRY_SOURCES = [
  {
    id: 'moe_books',
    titleAr: 'بوابة الكتب الدراسية الإلكترونية — وزارة التربية والتعليم',
    titleEn: 'Ministry Electronic Textbook Library',
    url: 'https://studentbooks.moe.gov.eg/',
  },
  {
    id: 'moe_portal',
    titleAr: 'الموقع الرسمي لوزارة التربية والتعليم والتعليم الفني',
    titleEn: 'Ministry of Education and Technical Education Official Portal',
    url: 'https://moe.gov.eg/ar/',
  },
];

export const SAMPLE_CURRICULUM_LESSONS: CurriculumLesson[] = [
  {
    id: 'sci_g4_2026_t1_energy',
    academicYear: '2026-2027',
    stage: 'primary',
    grade: 4,
    track: 'both',
    term: 1,
    subject: 'science',
    unitTitleAr: 'الوحدة الأولى: الأنظمة الحية وتكيف النبات',
    unitTitleEn: 'Unit 1: Living Systems & Plant Adaptation',
    titleAr: 'التكيف والبقاء في النباتات والحيوانات',
    titleEn: 'Adaptation and Survival in Plants & Animals',
    overviewAr:
      'نتعرّف في هذا الدرس بهدوء على معنى التكيف التركيبي والسلوكي، وكيف تساعد الخصائص الطبيعية الكائنات الحية في مصر والعالم على البقاء في بيئاتها.',
    overviewEn:
      'In this lesson, we explore structural and behavioral adaptation step by step, and how natural features help living organisms survive in their habitats.',
    objectivesAr: [
      'التمييز بين التكيف التركيبي والتكيف السلوكي بأمثلة واضحة.',
      'تفسير كيف تحافظ النباتات الصحراوية على الماء.',
      'تطبيق مفهوم التكيف على كائنات تعيش في البيئة المصرية.',
    ],
    objectivesEn: [
      'Distinguish structural adaptation from behavioral adaptation with clear examples.',
      'Explain how desert plants conserve water.',
      'Apply adaptation concepts to organisms in Egyptian habitats.',
    ],
    sections: [
      {
        id: 'sec_1',
        titleAr: '١. ما معنى التكيف؟',
        titleEn: '1. What Does Adaptation Mean?',
        explanationAr:
          'التكيف هو سمة أو صفة تساعد الكائن الحي على البقاء والتكاثر في البيئة التي يعيش فيها. تخيّل أنك ترتدي معطفاً ثقيلاً في الشتاء أو ملابس قطنية خفيفة في صيف القاهرة؛ الكائنات الحية أيضاً تمتلك وسائل طبيعية تناسب بيئتها.',
        explanationEn:
          'Adaptation is a characteristic that helps a living organism survive and reproduce in its environment. Just as you wear a warm coat in winter or light cotton clothes in summer, organisms have natural traits suited to their habitats.',
        exampleAr: 'مثال من حياتنا: شجرة النخيل في واحات مصر تمتلك جذوراً قوية طويلة تثبتها أمام الرياح وتصل إلى المياه الجوفية.',
        exampleEn: 'Everyday example: Date palm trees in Egyptian oases grow deep, strong roots to anchor against wind and reach underground water.',
        diagramType: 'plant-cell',
        diagramCaptionAr: 'رسم توضيحي تفاعلي: كيف تتحكم أجزاء الخلية والنبات في حفظ الماء والطاقة.',
        diagramCaptionEn: 'Interactive diagram: How plant structures conserve water and produce energy.',
      },
      {
        id: 'sec_2',
        titleAr: '٢. التكيف التركيبي مقابل التكيف السلوكي',
        titleEn: '2. Structural vs. Behavioral Adaptation',
        explanationAr:
          'التكيف التركيبي يكون في جسم الكائن الحي نفسه، مثل شكل الأوراق أو سمك الفراء. أما التكيف السلوكي فهو تصرّف يفعله الكائن الحي، مثل اختباء ثعلب الصحراء في الجحور وقت الظهيرة الحارة.',
        explanationEn:
          'Structural adaptation is a physical part of the body, like leaf shape or thick fur. Behavioral adaptation is an action an organism takes, such as a desert fox resting in burrows during hot midday hours.',
        exampleAr: 'شجرة الصبار تخزن الماء في ساقها السميكة (تركيبي)، بينما تبحث الطيور المهاجرة عن مناطق أدفأ في الشتاء (سلوكي).',
        exampleEn: 'A cactus stores water in its thick stem (structural), while migrating birds travel to warmer regions in winter (behavioral).',
      },
      {
        id: 'sec_3',
        titleAr: '٣. دورة الماء والبيئة المحيطة',
        titleEn: '3. Water Availability in Ecosystems',
        explanationAr:
          'تعتمد النباتات على توازن الماء في بيئتها. عندما يقل المطر في الصحراء، تقلل الأوراق الإبرية من فقدان الماء بالتبخر، بينما تمتلك نباتات النيل أوراقاً عريضة تطفو فوق الماء.',
        explanationEn:
          'Plants depend on the water balance in their habitat. Where rainfall is scarce, needle-like leaves reduce evaporation, whereas Nile water plants grow wide leaves that float easily.',
        exampleAr: 'في نبات اللوتس المصري، تساعد الأوراق العريضة على امتصاص أكبر قدر من ضوء الشمس.',
        exampleEn: 'In the Egyptian lotus, broad floating leaves capture plenty of sunlight.',
        diagramType: 'water-cycle',
        diagramCaptionAr: 'محاكاة مبسطة لحركة الماء والتبخر والتكاثف في الطبيعة.',
        diagramCaptionEn: 'Simple interactive simulation of evaporation, condensation, and water flow.',
      },
    ],
    vocabulary: [
      { termAr: 'التكيف التركيبي', termEn: 'Structural Adaptation', meaningAr: 'تغير في تركيب جسم الكائن الحي يساعده على البقاء.', meaningEn: 'A physical body feature that aids survival.' },
      { termAr: 'التكيف السلوكي', termEn: 'Behavioral Adaptation', meaningAr: 'تصرّف أو نشاط يقوم به الكائن الحي استجابة لبيئته.', meaningEn: 'An action or habit an organism performs to survive.' },
      { termAr: 'الموطن الطبيعي', termEn: 'Habitat', meaningAr: 'البيئة الطبيعية التي يعيش فيها الكائن الحي.', meaningEn: 'The natural environment where an organism lives.' },
    ],
    workedExamples: [
      {
        problemAr: 'صنّف كل سمة إلى (تركيبي) أو (سلوكي): ١- أذنا ثعلب الفنك الكبيرتان. ٢- نشاط الخفاش ليلاً.',
        problemEn: 'Classify each trait as Structural or Behavioral: 1) Large ears of a Fennec fox. 2) Bats hunting at night.',
        stepsAr: [
          'نسأل أولاً: هل هي جزء من جسم الكائن أم تصرّف يفعله؟',
          'الأذنان الكبيرتان جزء في الجسم يساعد على تبريد الدم ← تكيف تركيبي.',
          'النشاط ليلاً تصرّف يختاره الحيوان لتجنب حرارة النهار ← تكيف سلوكي.',
        ],
        stepsEn: [
          'First ask: Is it a physical body part or an action?',
          'Large ears are a physical trait that releases heat -> Structural adaptation.',
          'Hunting at night is an activity pattern -> Behavioral adaptation.',
        ],
        answerAr: '١) تكيف تركيبي — ٢) تكيف سلوكي',
        answerEn: '1) Structural adaptation — 2) Behavioral adaptation',
      },
    ],
    homeworkQuestions: [
      {
        promptAr: 'اذكر مثالاً واحداً لنبات يعيش في الصحراء، واشرح طريقتين يحافظ بهما على الماء.',
        promptEn: 'Name one desert plant and explain two ways it conserves water.',
        hintAr: 'فكّر في شكل الأوراق وعمق الجذور.',
        hintEn: 'Think about leaf shape and root depth.',
      },
      {
        promptAr: 'ما الفرق بين التكيف التركيبي والتكيف السلوكي بجملتين من تعبيرك؟',
        promptEn: 'In two sentences of your own, explain the difference between structural and behavioral adaptation.',
        hintAr: 'جسم الكائن مقابل تصرفاته.',
        hintEn: 'Body features vs. actions.',
      },
    ],
    quizBank: [
      {
        id: 'q1',
        setIndex: 1,
        type: 'mcq',
        topicAr: 'التمييز بين أنواع التكيف',
        topicEn: 'Distinguishing Adaptation Types',
        sectionId: 'sec_2',
        questionAr: 'وجود أشواك حادة على ساق الصبار لتقليل فقدان الماء يُعد مثالاً على:',
        questionEn: 'Sharp spines on a desert cactus that reduce water loss are an example of:',
        optionsAr: ['تكيف سلوكي', 'تكيف تركيبي', 'هجرة موسمية', 'تخفٍّ صوتي'],
        optionsEn: ['Behavioral adaptation', 'Structural adaptation', 'Seasonal migration', 'Acoustic camouflage'],
        correctIndex: 1,
        explanationAr: 'الأشواك جزء من تركيب جسم النبات نفسه، ولذلك فهي تكيف تركيبي.',
        explanationEn: 'Spines are part of the plant’s physical structure, making them a structural adaptation.',
      },
      {
        id: 'q2',
        setIndex: 1,
        type: 'tf',
        topicAr: 'التكيف السلوكي',
        topicEn: 'Behavioral Adaptation',
        sectionId: 'sec_2',
        questionAr: 'اختباء الحيوانات الصحراوية في الجحور نهاراً لتجنب الحرارة الشديدة يُعد تكيفاً سلوكياً.',
        questionEn: 'Desert animals hiding in burrows during hot daytime hours is a behavioral adaptation.',
        correctBoolean: true,
        explanationAr: 'صحيح! لأن الاختباء في الجحور تصرّف وسلوك يقوم به الحيوان للتكيف مع الحرارة.',
        explanationEn: 'Correct! Hiding in burrows is an action/behavior the animal takes to avoid heat.',
      },
      {
        id: 'q3',
        setIndex: 1,
        type: 'short',
        topicAr: 'مفهوم التكيف',
        topicEn: 'Concept of Adaptation',
        sectionId: 'sec_1',
        questionAr: 'اكتب كلمة واحدة تصف: البيئة الطبيعية التي يعيش فيها الكائن الحي ويجد فيها غذاءه.',
        questionEn: 'Write one word for the natural place where an organism lives and finds its needs.',
        acceptedKeywordsAr: ['الموطن', 'موطن', 'البيئة'],
        acceptedKeywordsEn: ['habitat', 'environment'],
        explanationAr: 'الإجابة هي "الموطن" (Habitat)، وهو المكان الطبيعي الذي يوفر للكائن الحي مقومات البقاء.',
        explanationEn: 'The answer is "Habitat", the natural home providing food, water, and shelter.',
      },
      {
        id: 'q4',
        setIndex: 1,
        type: 'match',
        topicAr: 'المصطلحات الأساسية',
        topicEn: 'Key Vocabulary Matching',
        sectionId: 'sec_2',
        questionAr: 'طابق كل مثال بنوع التكيف أو المفهوم المناسب:',
        questionEn: 'Match each example to the matching concept:',
        matchPairs: [
          { leftAr: 'جذور النخيل العميقة', leftEn: 'Deep palm roots', rightAr: 'تكيف تركيبي', rightEn: 'Structural adaptation' },
          { leftAr: 'هجرة الطيور شتاءً', leftEn: 'Winter bird migration', rightAr: 'تكيف سلوكي', rightEn: 'Behavioral adaptation' },
        ],
        explanationAr: 'الجذور جزء في بنية النبات (تركيبي)، والهجرة تصرّف موسمي (سلوكي).',
        explanationEn: 'Roots are a physical trait (structural), while migration is an action (behavioral).',
      },
      {
        id: 'q5',
        setIndex: 2,
        type: 'mcq',
        topicAr: 'تكيف النبات مع الماء',
        topicEn: 'Plant Water Adaptation',
        sectionId: 'sec_3',
        questionAr: 'لماذا تكون أوراق نبات اللوتس المائي عريضة ومسطحة؟',
        questionEn: 'Why do aquatic lotus plants have wide, flat leaves?',
        optionsAr: [
          'لتطفو فوق الماء وتمتص ضوء الشمس',
          'لتخزن الرمال بداخلها',
          'لتمنع وصول الهواء للجذور',
          'لتتحول إلى أشواك حادة',
        ],
        optionsEn: [
          'To float on water and absorb sunlight',
          'To store desert sand inside',
          'To block air from reaching roots',
          'To turn into sharp thorns',
        ],
        correctIndex: 0,
        explanationAr: 'الأوراق العريضة تساعد النبات الطافي على استقبال ضوء الشمس اللازم لصنع غذائه.',
        explanationEn: 'Wide leaves stay afloat and capture sunlight needed for making food.',
      },
      {
        id: 'q6',
        setIndex: 2,
        type: 'tf',
        topicAr: 'توازن البيئة',
        topicEn: 'Habitat Balance',
        sectionId: 'sec_1',
        questionAr: 'التكيف يساعد الكائن الحي على البقاء فقط ولا علاقة له بقدرته على الاستمرار في بيئته.',
        questionEn: 'Adaptation has nothing to do with an organism’s ability to survive in its habitat.',
        correctBoolean: false,
        explanationAr: 'العبارة غير صحيحة؛ التكيف هو السبب الرئيسي الذي يساعد الكائن الحي على البقاء في بيئته.',
        explanationEn: 'False — adaptation directly enables organisms to survive and thrive in their habitat.',
      },
    ],
    sourceTitle: 'مرجع مقترح للمراجعة اليدوية من مكتبة الكتب الإلكترونية بوزارة التربية والتعليم',
    sourceUrl: 'https://studentbooks.moe.gov.eg/',
    verificationStatus: 'needs_verification',
    checkedAt: '2026-11-27',
    reviewNotes: 'محتوى تجريبي تعليمي بانتظار المراجعة والمطابقة اليدوية مع النسخة الرسمية لعام 2026–2027.',
  },
  {
    id: 'math_g5_2026_t1_fractions',
    academicYear: '2026-2027',
    stage: 'primary',
    grade: 5,
    track: 'both',
    term: 1,
    subject: 'math',
    unitTitleAr: 'الوحدة الثانية: الكسور الاعتيادية ومقارنتها',
    unitTitleEn: 'Unit 2: Common Fractions & Comparisons',
    titleAr: 'فهم الكسور المتكافئة وجمع الكسور بهدوء',
    titleEn: 'Understanding Equivalent Fractions & Fraction Addition',
    overviewAr:
      'نكتشف في هذا الدرس كيف يمكن لكسرين مختلفين في الأرقام أن يعبّرا عن نفس الكمية تماماً، وكيف نجمع الكسور خطوة بخطوة باستخدام النماذج.',
    overviewEn:
      'Discover how two differently written fractions can represent the exact same quantity, and how to add fractions calmly using visual fraction bars.',
    objectivesAr: [
      'تمثيل الكسور المتكافئة بصرياً باستخدام شرائط الكسور.',
      'إيجاد كسر مكافئ بضرب البسط والمقام في نفس العدد.',
      'جمع كسرين بمقامات متشابهة أو مترابطة.',
    ],
    objectivesEn: [
      'Represent equivalent fractions visually using fraction bars.',
      'Find equivalent fractions by multiplying numerator and denominator by the same number.',
      'Add two fractions with like or related denominators.',
    ],
    sections: [
      {
        id: 'sec_1',
        titleAr: '١. ما معنى الكسور المتكافئة؟',
        titleEn: '1. What Are Equivalent Fractions?',
        explanationAr:
          'إذا قسّمنا فطيرة إلى نصفين وأخذنا نصفاً (1/2)، ثم قسّمنا فطيرة مطابقة إلى 4 أجزاء وأخذنا جزأين (2/4)، سنحصل على نفس المقدار تماماً! هذه هي الكسور المتكافئة.',
        explanationEn:
          'If you cut one flatbread into 2 equal halves and take 1/2, and cut an identical one into 4 quarters and take 2/4, you have the exact same amount. Those are equivalent fractions.',
        exampleAr: '1/2 = 2/4 = 3/6 — كلما ضاعفنا عدد الأجزاء الكلي، نضاعف عدد الأجزاء المختارة بنفس النسبة.',
        exampleEn: '1/2 = 2/4 = 3/6 — multiplying both top and bottom by the same non-zero number keeps the value equal.',
        diagramType: 'fractions-bar',
        diagramCaptionAr: 'جرّب تحريك المنزلق لرؤية تساوي الكسور بصرياً.',
        diagramCaptionEn: 'Move the interactive control to compare equivalent fraction bars.',
      },
      {
        id: 'sec_2',
        titleAr: '٢. جمع الكسور بخطوة توحيد المقام',
        titleEn: '2. Adding Fractions by Matching Denominators',
        explanationAr:
          'لا يمكننا جمع أجزاء مختلفة المقاس مباشرة قبل أن نجعلها بنفس المقاس. لجمع 1/2 + 1/4، نحول النصف إلى 2/4 أولاً، ثم نجمع البسطين: 2/4 + 1/4 = 3/4.',
        explanationEn:
          'Before adding pieces of different sizes, make their sizes match. To add 1/2 + 1/4, rewrite 1/2 as 2/4 first, then add the numerators: 2/4 + 1/4 = 3/4.',
        exampleAr: 'لا نجمع المقامين أبداً؛ المقام يوضح اسم الجزء (أرباع)، والبسط يوضح عدد الأجزاء.',
        exampleEn: 'Never add denominators together; the denominator names the size of the piece, while the numerator counts how many pieces we have.',
      },
    ],
    vocabulary: [
      { termAr: 'البسط', termEn: 'Numerator', meaningAr: 'العدد العلوي في الكسر ويمثّل عدد الأجزاء المأخوذة.', meaningEn: 'Top number showing how many equal parts are counted.' },
      { termAr: 'المقام', termEn: 'Denominator', meaningAr: 'العدد السفلي ويمثّل عدد الأجزاء الكلي في الواحد الصحيح.', meaningEn: 'Bottom number showing total equal parts in one whole.' },
      { termAr: 'كسور متكافئة', termEn: 'Equivalent Fractions', meaningAr: 'كسور مختلفة الشكل لكنها متساوية في القيمة.', meaningEn: 'Different-looking fractions with the same value.' },
    ],
    workedExamples: [
      {
        problemAr: 'احسب ناتج: 1/3 + 1/6',
        problemEn: 'Calculate: 1/3 + 1/6',
        stepsAr: [
          'نلاحظ أن 6 من مضاعفات 3.',
          'نضرب بسط ومقام 1/3 في 2 لنحصل على 2/6.',
          'الآن نجمع البسطين مع ثبات المقام: 2/6 + 1/6 = 3/6 = 1/2.',
        ],
        stepsEn: [
          'Notice that 6 is a multiple of 3.',
          'Multiply top and bottom of 1/3 by 2 to get 2/6.',
          'Add numerators over the common denominator: 2/6 + 1/6 = 3/6 = 1/2.',
        ],
        answerAr: '3/6 أو في أبسط صورة 1/2',
        answerEn: '3/6 (simplified to 1/2)',
      },
    ],
    homeworkQuestions: [
      {
        promptAr: 'اكتب كسرين مكافئين للكسر 2/5.',
        promptEn: 'Write two fractions equivalent to 2/5.',
        hintAr: 'اضرب البسط والمقام في 2 ثم في 3.',
        hintEn: 'Multiply both numerator and denominator by 2, then by 3.',
      },
      {
        promptAr: 'احسب ناتج 1/4 + 3/8 مع توضيح خطوة توحيد المقام.',
        promptEn: 'Find 1/4 + 3/8 and show how you matched the denominators.',
        hintAr: 'حوّل 1/4 إلى أثمان أولاً.',
        hintEn: 'Convert 1/4 into eighths first.',
      },
    ],
    quizBank: [
      {
        id: 'mq1',
        setIndex: 1,
        type: 'mcq',
        topicAr: 'الكسور المتكافئة',
        topicEn: 'Equivalent Fractions',
        sectionId: 'sec_1',
        questionAr: 'أي كسر مما يلي يكافئ الكسر 1/2؟',
        questionEn: 'Which fraction below is equivalent to 1/2?',
        optionsAr: ['2/6', '3/6', '4/6', '1/4'],
        optionsEn: ['2/6', '3/6', '4/6', '1/4'],
        correctIndex: 1,
        explanationAr: 'بضرب البسط والمقام في 3 نحصل على 3/6، وهو نصف الستة.',
        explanationEn: 'Multiplying numerator and denominator by 3 gives 3/6.',
      },
      {
        id: 'mq2',
        setIndex: 1,
        type: 'tf',
        topicAr: 'جمع الكسور',
        topicEn: 'Adding Fractions',
        sectionId: 'sec_2',
        questionAr: 'عند جمع 1/4 + 2/4 يكون الناتج 3/8.',
        questionEn: '1/4 + 2/4 equals 3/8.',
        correctBoolean: false,
        explanationAr: 'خطأ؛ المقام يظل كما هو (4) ونجمع البسطين فقط، فيكون الناتج 3/4.',
        explanationEn: 'False — keep the denominator 4 and add numerators to get 3/4.',
      },
      {
        id: 'mq3',
        setIndex: 2,
        type: 'mcq',
        topicAr: 'توحيد المقامات',
        topicEn: 'Common Denominators',
        sectionId: 'sec_2',
        questionAr: 'ما ناتج 1/2 + 1/4؟',
        questionEn: 'What is 1/2 + 1/4?',
        optionsAr: ['2/6', '3/4', '1/6', '2/4'],
        optionsEn: ['2/6', '3/4', '1/6', '2/4'],
        correctIndex: 1,
        explanationAr: 'نحوّل 1/2 إلى 2/4 ثم نجمع 2/4 + 1/4 = 3/4.',
        explanationEn: 'Convert 1/2 to 2/4, then 2/4 + 1/4 = 3/4.',
      },
    ],
    sourceTitle: 'مرجع مقترح للمراجعة اليدوية — مكتبة الكتب الإلكترونية بوزارة التربية والتعليم',
    sourceUrl: 'https://studentbooks.moe.gov.eg/',
    verificationStatus: 'needs_verification',
    checkedAt: '2026-11-27',
    reviewNotes: 'محتوى تجريبي تعليمي لمراجعة الكسور في المرحلة الابتدائية.',
  },
  {
    id: 'ar_g6_2026_t1_nominal',
    academicYear: '2026-2027',
    stage: 'primary',
    grade: 6,
    track: 'arabic',
    term: 1,
    subject: 'arabic',
    unitTitleAr: 'القواعد النحوية: الجملة الاسمية وأركانها',
    unitTitleEn: 'Arabic Grammar: The Nominal Sentence',
    titleAr: 'المبتدأ والخبر وعلامات الرفع ببساطة',
    titleEn: 'Subject (Mubtada) & Predicate (Khabar) Made Clear',
    overviewAr:
      'نتعلّم كيفية التعرّف على الجملة الاسمية وتحديد ركنيها (المبتدأ والخبر) بسهولة من خلال أمثلة عربية واضحة.',
    overviewEn:
      'Learn how to spot an Arabic nominal sentence and identify its two main pillars (Mubtada and Khabar) clearly.',
    objectivesAr: [
      'تحديد المبتدأ والخبر في الجملة الاسمية.',
      'معرفة علامة الرفع الأساسية (الضمة) للمفرد وجمع التكسير وجمع المؤنث السالم.',
    ],
    objectivesEn: [
      'Identify Mubtada and Khabar in simple Arabic nominal sentences.',
      'Recognize basic nominative signs in singular and plural forms.',
    ],
    sections: [
      {
        id: 'sec_1',
        titleAr: '١. ركنا الجملة الاسمية',
        titleEn: '1. Two Pillars of a Nominal Sentence',
        explanationAr:
          'الجملة الاسمية تبدأ باسم. الاسم الأول نسميه (المبتدأ) لأننا نبدأ به الكلام، والاسم الذي يخبرنا عنه ويكمّل المعنى نسميه (الخبر).',
        explanationEn:
          'A nominal sentence begins with a noun (Mubtada), followed by the predicate (Khabar) that completes the meaning.',
        exampleAr: 'في جملة "العلمُ نورٌ": "العلمُ" مبتدأ مرفوع، و"نورٌ" خبر مرفوع أتمّ المعنى.',
        exampleEn: 'In "Al-ilmu noorun" (Knowledge is light): Al-ilmu is Mubtada, and noorun is Khabar.',
        diagramType: 'sentence-parts',
        diagramCaptionAr: 'تفكيك الجملة الاسمية إلى مبتدأ وخبر خطوة بخطوة.',
        diagramCaptionEn: 'Visual breakdown of Mubtada and Khabar.',
      },
    ],
    vocabulary: [
      { termAr: 'المبتدأ', termEn: 'Mubtada', meaningAr: 'الاسم المرفوع الذي تبدأ به الجملة الاسمية.', meaningEn: 'Opening noun of a nominal sentence.' },
      { termAr: 'الخبر', termEn: 'Khabar', meaningAr: 'الجزء الذي يكمل معنى المبتدأ ويخبر عنه.', meaningEn: 'Part that completes the meaning of the sentence.' },
    ],
    workedExamples: [
      {
        problemAr: 'حدّد المبتدأ والخبر في: "الحديقةُ جميلةٌ".',
        problemEn: 'Identify Mubtada and Khabar in "Al-hadeeqatu jameelatun" (The garden is beautiful).',
        stepsAr: [
          'بدأت الجملة باسم هو (الحديقةُ) ← إذن هو المبتدأ.',
          'نسأل: ما بها الحديقة؟ الإجابة: (جميلةٌ) ← إذن هو الخبر.',
        ],
        stepsEn: [
          'The sentence opens with the noun "Al-hadeeqatu" -> Mubtada.',
          'What completes its meaning? "Jameelatun" -> Khabar.',
        ],
        answerAr: 'المبتدأ: الحديقةُ | الخبر: جميلةٌ',
        answerEn: 'Mubtada: Al-hadeeqatu | Khabar: Jameelatun',
      },
    ],
    homeworkQuestions: [
      {
        promptAr: 'اكتب ثلاث جمل اسمية من إنشائك وضع خطاً تحت الخبر.',
        promptEn: 'Write three Arabic nominal sentences and underline the Khabar.',
        hintAr: 'تأكد أن الجملة تبدأ باسم واضح.',
        hintEn: 'Make sure each sentence starts with a clear noun.',
      },
    ],
    quizBank: [
      {
        id: 'aq1',
        setIndex: 1,
        type: 'mcq',
        topicAr: 'تحديد الخبر',
        topicEn: 'Identifying Khabar',
        sectionId: 'sec_1',
        questionAr: 'في جملة "السماءُ صافيةٌ اليومَ"، ما الكلمة التي تُعرب خبراً؟',
        questionEn: 'In "As-samaau saafiyatun al-yawm", which word is the Khabar?',
        optionsAr: ['السماءُ', 'صافيةٌ', 'اليومَ', 'لا يوجد خبر'],
        optionsEn: ['As-samaau', 'Saafiyatun', 'Al-yawm', 'None'],
        correctIndex: 1,
        explanationAr: 'كلمة "صافيةٌ" هي التي أخبرت عن السماء وأتمّت المعنى، فتُعرب خبراً مرفوعاً.',
        explanationEn: '"Saafiyatun" completes the meaning about the sky, so it is the Khabar.',
      },
      {
        id: 'aq2',
        setIndex: 1,
        type: 'tf',
        topicAr: 'الجملة الاسمية',
        topicEn: 'Nominal Sentence Basics',
        sectionId: 'sec_1',
        questionAr: 'كل جملة تبدأ بفعل ماضٍ تُسمى جملة اسمية.',
        questionEn: 'Every sentence starting with a past-tense verb is a nominal sentence.',
        correctBoolean: false,
        explanationAr: 'غير صحيح؛ الجملة التي تبدأ بفعل تُسمى جملة فعلية، أما الاسمية فتبدأ باسم.',
        explanationEn: 'False — a sentence starting with a verb is a verbal sentence.',
      },
    ],
    sourceTitle: 'مرجع مقترح للمراجعة اليدوية — مكتبة الكتب الإلكترونية بوزارة التربية والتعليم',
    sourceUrl: 'https://studentbooks.moe.gov.eg/',
    verificationStatus: 'needs_verification',
    checkedAt: '2026-11-27',
    reviewNotes: 'درس تجريبي في النحو للصف السادس الابتدائي.',
  },
  {
    id: 'soc_g7_2026_t1_nile',
    academicYear: '2026-2027',
    stage: 'preparatory',
    grade: 7,
    track: 'both',
    term: 1,
    subject: 'social_studies',
    unitTitleAr: 'جغرافية مصر: نهر النيل والدلتا',
    unitTitleEn: 'Geography of Egypt: The Nile & Delta',
    titleAr: 'نهر النيل وأهميته في تشكيل الحضارة والزراعة في مصر',
    titleEn: 'The Nile River & Its Role in Egyptian Agriculture',
    overviewAr:
      'نستكشف مسار نهر النيل في مصر من الجنوب إلى الشمال، وكيف تكوّنت الدلتا والوادي الخصيب بفضل الطمي عبر آلاف السنين.',
    overviewEn:
      'Explore the Nile’s journey from south to north in Egypt and how fertile silt shaped the Nile Valley and Delta.',
    objectivesAr: [
      'تتبع مسار نهر النيل داخل الأراضي المصرية من أسوان إلى البحر المتوسط.',
      'فهم دور السد العالي في تنظيم المياه وحماية مصر من الجفاف والفيضان.',
    ],
    objectivesEn: [
      'Trace the Nile’s path from Aswan northward to the Mediterranean Sea.',
      'Explain how the Aswan High Dam regulates water and protects against drought.',
    ],
    sections: [
      {
        id: 'sec_1',
        titleAr: '١. من الجنوب إلى الشمال: الوادي والدلتا',
        titleEn: '1. South to North: The Valley and the Delta',
        explanationAr:
          'يجري نهر النيل في مصر من الجنوب نحو الشمال لأن أرض الجنوب أعلى من أرض الشمال. وعند القاهرة يتفرع النهر إلى فرعين رئيسيين هما دمياط شرقاً ورشيد غرباً ليصنعا دلتا النيل.',
        explanationEn:
          'The Nile flows from south to north because southern terrain slopes gently down toward the Mediterranean. Near Cairo, it splits into the Damietta (east) and Rosetta (west) branches forming the Delta.',
        exampleAr: 'تُشبه الدلتا على الخريطة مثلثاً مقلوباً قاعدته على البحر المتوسط ورأسه شمال القاهرة.',
        exampleEn: 'On a map, the Delta looks like an inverted triangle with its base on the Mediterranean coast.',
        diagramType: 'nile-delta',
        diagramCaptionAr: 'خريطة تخطيطية أصلية لمسار الوادي وفرعي دمياط ورشيد.',
        diagramCaptionEn: 'Original schematic map of the Nile Valley, Damietta, and Rosetta branches.',
      },
    ],
    vocabulary: [
      { termAr: 'الدلتا', termEn: 'Nile Delta', meaningAr: 'أرض زراعية مثلثة الشكل تكونت عند مصب النهر من رواسب الطمي.', meaningEn: 'Triangular fertile plain formed by river sediment at the mouth.' },
      { termAr: 'فرعا دمياط ورشيد', termEn: 'Damietta & Rosetta Branches', meaningAr: 'الفرعان الرئيسيان لنهر النيل شمال القاهرة.', meaningEn: 'The two main northern branches of the Nile.' },
    ],
    workedExamples: [
      {
        problemAr: 'لماذا يتجه نهر النيل من الجنوب إلى الشمال وليس العكس؟',
        problemEn: 'Why does the Nile flow from south to north?',
        stepsAr: [
          'الماء يجري دائماً من المناطق المرتفعة إلى المنخفضة بفعل الجاذبية.',
          'مرتفعات جنوب الوادي ومنابع النيل أعلى من الساحل الشمالي عند البحر المتوسط.',
        ],
        stepsEn: [
          'Gravity pulls water from higher elevation to lower elevation.',
          'Southern lands are higher than the Mediterranean coastal plain.',
        ],
        answerAr: 'بسبب انحدار سطح الأرض من الجنوب المرتفع إلى الشمال المنخفض.',
        answerEn: 'Because the land slopes downward from the higher south to the lower north.',
      },
    ],
    homeworkQuestions: [
      {
        promptAr: 'اذكر اسمي فرعي نهر النيل في الدلتا وحدد موقع كل منهما (شرق أم غرب).',
        promptEn: 'Name the two branches of the Nile Delta and state which is east and which is west.',
        hintAr: 'دمياط ورشيد.',
        hintEn: 'Damietta and Rosetta.',
      },
    ],
    quizBank: [
      {
        id: 'sq1',
        setIndex: 1,
        type: 'mcq',
        topicAr: 'فروع الدلتا',
        topicEn: 'Delta Branches',
        sectionId: 'sec_1',
        questionAr: 'ما اسما الفرعين الرئيسيين لدلتا النيل في مصر؟',
        questionEn: 'What are the two main branches of the Nile Delta?',
        optionsAr: ['دمياط ورشيد', 'أسوان والأقصر', 'السويس وبورسعيد', 'الإسماعيلية والفيوم'],
        optionsEn: ['Damietta and Rosetta', 'Aswan and Luxor', 'Suez and Port Said', 'Ismailia and Fayoum'],
        correctIndex: 0,
        explanationAr: 'يتفرع النيل شمال القاهرة إلى فرع دمياط شرقاً وفرع رشيد غرباً.',
        explanationEn: 'North of Cairo, the Nile branches into Damietta (east) and Rosetta (west).',
      },
    ],
    sourceTitle: 'مرجع مقترح للمراجعة اليدوية — بوابة وزارة التربية والتعليم',
    sourceUrl: 'https://studentbooks.moe.gov.eg/',
    verificationStatus: 'needs_verification',
    checkedAt: '2026-11-27',
    reviewNotes: 'محتوى تجريبي للصف الأول الإعدادي بانتظار المراجعة الرسمية.',
  },
  {
    id: 'eng_g7_2026_t1_present',
    academicYear: '2026-2027',
    stage: 'preparatory',
    grade: 7,
    track: 'both',
    term: 1,
    subject: 'english',
    unitTitleAr: 'اللغة الإنجليزية: العادات اليومية والمضارع البسيط',
    unitTitleEn: 'English Grammar: Daily Routines & Present Simple',
    titleAr: 'زمن المضارع البسيط للحديث عن روتينك اليومي',
    titleEn: 'Using the Present Simple for Everyday Routines',
    overviewAr:
      'نتدرّب على استخدام زمن المضارع البسيط (Present Simple) لوصف العادات اليومية والحقائق العلمية بثقة وبأمثلة سهلة.',
    overviewEn:
      'Practice using the Present Simple tense calmly to describe daily habits and general facts.',
    objectivesAr: [
      'متى نضيف (s) أو (es) للفعل مع الضمائر (he, she, it).',
      'تكوين النفي والسؤال باستخدام (do / does).',
    ],
    objectivesEn: [
      'Know when to add -s or -es with he, she, and it.',
      'Form negatives and questions cleanly with do and does.',
    ],
    sections: [
      {
        id: 'sec_1',
        titleAr: '١. القاعدة الأساسية للمضارع البسيط',
        titleEn: '1. Core Rule of the Present Simple',
        explanationAr:
          'نستخدم الفعل في مصدره مع الضمائر (I, you, we, they). أما مع المفرد الغائب (he, she, it) فنضيف حرف (s) أو (es) إلى نهاية الفعل.',
        explanationEn:
          'Use the base verb with I, you, we, and they. With he, she, and it, add -s or -es to the verb.',
        exampleAr: 'I study science every afternoon. / Salma studies math with her brother.',
        exampleEn: 'I study science every afternoon. / Salma studies math with her brother.',
      },
    ],
    vocabulary: [
      { termAr: 'عادة يومية', termEn: 'Daily Routine', meaningAr: 'نشاط يتكرر بانتظام في يومنا.', meaningEn: 'Activities done regularly every day.' },
      { termAr: 'المصدر', termEn: 'Base Form', meaningAr: 'الفعل الأساسي بدون إضافات.', meaningEn: 'A verb without endings like -s or -ed.' },
    ],
    workedExamples: [
      {
        problemAr: 'صحّح الفعل بين القوسين: Omar (go) to the library on Tuesdays.',
        problemEn: 'Correct the verb: Omar (go) to the library on Tuesdays.',
        stepsAr: [
          'الفاعل Omar اسم مفرد يساوي الضمير (he).',
          'الفعل go ينتهي بـ o لذا نضيف es ليصبح goes.',
        ],
        stepsEn: [
          'Omar is singular (equivalent to he).',
          'Since "go" ends in -o, add -es -> goes.',
        ],
        answerAr: 'Omar goes to the library on Tuesdays.',
        answerEn: 'Omar goes to the library on Tuesdays.',
      },
    ],
    homeworkQuestions: [
      {
        promptAr: 'اكتب 3 جمل بالإنجليزية تصف ما تفعله أنت وأسرتك في عطلة نهاية الأسبوع.',
        promptEn: 'Write 3 English sentences describing what you and your family do on weekends.',
        hintAr: 'استخدم أفعالاً مثل: visit, read, play, help.',
        hintEn: 'Try verbs like visit, read, play, or help.',
      },
    ],
    quizBank: [
      {
        id: 'eq1',
        setIndex: 1,
        type: 'mcq',
        topicAr: 'إضافة s مع المفرد',
        topicEn: 'Third-Person Singular -s',
        sectionId: 'sec_1',
        questionAr: 'اختر الإجابة الصحيحة: Nadia ____ Arabic books every weekend.',
        questionEn: 'Choose the correct verb: Nadia ____ Arabic books every weekend.',
        optionsAr: ['read', 'reads', 'reading', 'is read'],
        optionsEn: ['read', 'reads', 'reading', 'is read'],
        correctIndex: 1,
        explanationAr: 'لأن Nadia فاعل مفرد غائب (she) في المضارع البسيط نضيف s للفعل reads.',
        explanationEn: 'Nadia is third-person singular (she), so the present simple verb takes -s: reads.',
      },
    ],
    sourceTitle: 'مرجع مقترح للمراجعة اليدوية — وزارة التربية والتعليم',
    sourceUrl: 'https://studentbooks.moe.gov.eg/',
    verificationStatus: 'needs_verification',
    checkedAt: '2026-11-27',
    reviewNotes: 'محتوى تدريبي تجريبي للغة الإنجليزية للصف الأول الإعدادي.',
  },
  {
    id: 'sci_g8_2025_t2_matter',
    academicYear: '2025-2026',
    stage: 'preparatory',
    grade: 8,
    track: 'both',
    term: 2,
    subject: 'science',
    unitTitleAr: 'أرشيف العام السابق (2025–2026): حالات المادة والحركة الموجية',
    unitTitleEn: 'Prior Year (2025–2026): States of Matter & Particle Motion',
    titleAr: 'مقارنة حالات المادة وحركة الجزيئات',
    titleEn: 'Comparing States of Matter & Particle Spacing',
    overviewAr:
      'درس استرشادي منفصل لعام 2025–2026 يوضّح الفرق بين حركة الجزيئات في الحالة الصلبة والسائلة والغازية.',
    overviewEn:
      'A separate 2025–2026 reference sample comparing molecular motion across solids, liquids, and gases.',
    objectivesAr: [
      'مقارنة المسافات البينية وقوى التماسك في حالات المادة الثلاث.',
    ],
    objectivesEn: [
      'Compare particle spacing and intermolecular forces in solids, liquids, and gases.',
    ],
    sections: [
      {
        id: 'sec_1',
        titleAr: '١. الجزيئات في الحركة',
        titleEn: '1. Particles in Motion',
        explanationAr:
          'في المادة الصلبة تهتز الجزيئات في مواضعها بقوة تماسك كبيرة، وفي السائل تنزلق بحرية متوسطة، أما في الغاز فتتحرك بسرعة في كل الاتجاهات.',
        explanationEn:
          'In solids particles vibrate in fixed positions; in liquids they slide past one another; in gases they move freely at high speed.',
        exampleAr: 'الثلج، والماء السائل، وبخار الماء كلها نفس الجزيء (H2O) لكن باختلاف ترتيب وحركة الجزيئات.',
        exampleEn: 'Ice, liquid water, and steam are all H2O, differing only in particle arrangement and energy.',
        diagramType: 'states-of-matter',
        diagramCaptionAr: 'محاكاة مقارنة حركة الجزيئات في الحالات الثلاث.',
        diagramCaptionEn: 'Interactive comparison of solid, liquid, and gas particles.',
      },
    ],
    vocabulary: [
      { termAr: 'المسافات البينية', termEn: 'Intermolecular Spaces', meaningAr: 'الفراغات الموجودة بين جزيئات المادة.', meaningEn: 'Tiny gaps between molecules of matter.' },
    ],
    workedExamples: [
      {
        problemAr: 'لماذا يأخذ الغاز شكل وحجم الإناء الذي يوضع فيه؟',
        problemEn: 'Why does a gas take both the shape and volume of its container?',
        stepsAr: ['لأن قوى التماسك بين جزيئات الغاز شبه منعدمة والمسافات البينية كبيرة جداً.'],
        stepsEn: ['Because attractive forces between gas molecules are very weak and spaces are wide.'],
        answerAr: 'لأن الجزيئات تتحرك بحرية تامة في كل الاتجاهات.',
        answerEn: 'Because gas particles move freely to fill all available space.',
      },
    ],
    homeworkQuestions: [
      {
        promptAr: 'قارن في جدول بسيط بين الصلب والسائل والغاز من حيث الشكل والحجم.',
        promptEn: 'Make a simple comparison table of solid, liquid, and gas shape and volume.',
        hintAr: 'تذكّر: السائل ثابت الحجم متغير الشكل.',
        hintEn: 'Remember: liquids have fixed volume but take container shape.',
      },
    ],
    quizBank: [
      {
        id: 'smq1',
        setIndex: 1,
        type: 'mcq',
        topicAr: 'المسافات البينية',
        topicEn: 'Particle Spacing',
        sectionId: 'sec_1',
        questionAr: 'في أي حالة للمادة تكون المسافات البينية أكبر ما يمكن؟',
        questionEn: 'In which state of matter are intermolecular spaces the largest?',
        optionsAr: ['الحالة الصلبة', 'الحالة السائلة', 'الحالة الغازية', 'متساوية دائماً'],
        optionsEn: ['Solid', 'Liquid', 'Gas', 'Always equal'],
        correctIndex: 2,
        explanationAr: 'في الحالة الغازية تكون قوى التماسك ضعيفة جداً لذا تتباعد الجزيئات بمسافات كبيرة.',
        explanationEn: 'Gas molecules have minimal attraction and spread far apart.',
      },
    ],
    sourceTitle: 'مرجع عام 2025–2026 للمراجعة اليدوية — وزارة التربية والتعليم',
    sourceUrl: 'https://studentbooks.moe.gov.eg/',
    verificationStatus: 'needs_verification',
    checkedAt: '2026-11-27',
    reviewNotes: 'مفصول عن دروس 2026–2027 حتى لا تختلط السنوات الدراسية.',
  },
];

export interface ProgrammingPathInfo {
  id: Exclude<ProgrammingPathId, 'none'>;
  nameAr: string;
  nameEn: string;
  isMarkupOnly?: boolean;
  difficultyAr: string;
  difficultyEn: string;
  purposeAr: string;
  purposeEn: string;
  projectIdeaAr: string;
  projectIdeaEn: string;
  resourceUrl: string;
  sampleCode: string;
  sampleOutputAr: string;
  sampleOutputEn: string;
}

export const PROGRAMMING_PATHS: ProgrammingPathInfo[] = [
  {
    id: 'scratch',
    nameAr: 'سكراتش (Scratch)',
    nameEn: 'Scratch',
    difficultyAr: 'بداية سهلة وممتعة',
    difficultyEn: 'Gentle first step',
    purposeAr: 'لبنات مرئية تساعدك على فهم المنطق البرمجي وصنع قصص تفاعلية وألعاب بسيطة بدون كتابة أكواد معقدة.',
    purposeEn: 'Visual drag-and-drop blocks for interactive stories and simple games without syntax errors.',
    projectIdeaAr: 'قصة تفاعلية تشرح دورة الماء أو لعبة أسئلة في جدول الضرب.',
    projectIdeaEn: 'An interactive water-cycle story or a multiplication mini-quiz game.',
    resourceUrl: 'https://scratch.mit.edu/projects/editor/',
    sampleCode: `عند النقر على العلم الأخضر\nكرر ٣ مرات:\n  تحرك ١٠ خطوات\n  قل "أهلاً بك في فهمني!" لمدة ٢ ثانية`,
    sampleOutputAr: 'يتحرك الكائن ١٠ خطوات في كل مرة (٣٠ خطوة إجمالاً)، ثم يعرض رسالة ترحيبية لمدة ثانيتين.',
    sampleOutputEn: 'The sprite moves 10 steps each time (30 steps total), then displays a greeting for 2 seconds.',
  },
  {
    id: 'python',
    nameAr: 'بايثون (Python)',
    nameEn: 'Python',
    difficultyAr: 'مبتدئ — مناسب للصف 5 فما فوق',
    difficultyEn: 'Beginner — great for Grades 5+',
    purposeAr: 'لغة برمجة واضحة القراءة تشبه الإنجليزية البسيطة، رائعة لحل المسائل الرياضية وتنظيم البيانات والأتمتة.',
    purposeEn: 'Clean, readable syntax for solving math problems, organizing data, and beginner projects.',
    projectIdeaAr: 'حاسبة مصروفاتك الأسبوعية أو برنامج يساعدك على مراجعة كلمات الإنجليزية.',
    projectIdeaEn: 'A weekly study timer or vocabulary flashcard helper.',
    resourceUrl: 'https://www.python.org/about/gettingstarted/',
    sampleCode: `grade = 5\nsubject = "العلوم"\nprint(f"مرحباً! لنراجع درس {subject} للصف {grade}")`,
    sampleOutputAr: 'مرحباً! لنراجع درس العلوم للصف 5',
    sampleOutputEn: 'Hello! Let’s review the Science lesson for grade 5.',
  },
  {
    id: 'javascript',
    nameAr: 'جافاسكربت (JavaScript)',
    nameEn: 'JavaScript',
    difficultyAr: 'مبتدئ — للمتصفح والويب',
    difficultyEn: 'Beginner — interactive web',
    purposeAr: 'اللغة التي تجعل صفحات الويب تفاعلية وتستجيب لنقرات المستخدم وتعرض الرسوم والألعاب داخل المتصفح.',
    purposeEn: 'Adds interactivity, logic, and dynamic responses inside web browsers.',
    projectIdeaAr: 'بطاقة مراجعة تفاعلية تحسب عدد إجاباتك الصحيحة بهدوء.',
    projectIdeaEn: 'An interactive study flashcard deck that checks your answers.',
    resourceUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide',
    sampleCode: `function doubleNumber(n) {\n  return n * 2;\n}\nconsole.log("ضعف 7 يساوي:", doubleNumber(7));`,
    sampleOutputAr: 'ضعف 7 يساوي: 14',
    sampleOutputEn: 'Double of 7 is: 14',
  },
  {
    id: 'html_css',
    nameAr: 'HTML و CSS (تصميم وبناء صفحات الويب)',
    nameEn: 'HTML & CSS (Web Structure & Styling)',
    isMarkupOnly: true,
    difficultyAr: 'مبتدئ — أساسي للويب',
    difficultyEn: 'Beginner — web foundations',
    purposeAr:
      'تنبيه معرفي مهم: HTML لغة توصيف لبناء هيكل الصفحة (العناوين والفقرات)، وCSS لغة تنسيق للألوان والخطوط — وليستا لغتي برمجة عامتين مثل Python أو JavaScript، لكنهما الأساس لأي موقع ويب.',
    purposeEn:
      'Important note: HTML is a markup language for page structure and CSS is a styling language for colors and layout — they are not general-purpose programming languages, yet they form the foundation of every website.',
    projectIdeaAr: 'صفحة شخصية بسيطة تعرض هواياتك وكتبك المفضلة بألوان مريحة.',
    projectIdeaEn: 'A clean personal study card page showcasing your favorite school topics.',
    resourceUrl: 'https://developer.mozilla.org/en-US/docs/Learn_web_development',
    sampleCode: `<section class="study-card">\n  <h2>مفكرة مذاكرتي</h2>\n  <p>هدف اليوم: فهم الكسور المتكافئة.</p>\n</section>`,
    sampleOutputAr: 'بطاقة ويب منظمة بعنوان "مفكرة مذاكرتي" وتنسيق مريح للعين.',
    sampleOutputEn: 'A clean structured web card titled "My Study Notebook".',
  },
];
