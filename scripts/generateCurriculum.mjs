import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src', 'data', 'bookLessons.ts');
const BOOKS_SRC = path.join(ROOT, 'src', 'data', 'ministryBooks.ts');
const OUT = path.join(ROOT, 'src', 'data', 'generatedCurriculum.ts');

// Parse official Ministry PDF links from ministryBooks.ts
const booksText = fs.readFileSync(BOOKS_SRC, 'utf8');
const pdfMap = {};
const bookBlockRe = /id:\s*'([^']+)',[\s\S]*?url:\s*'([^']+)'/g;
let bm;
while ((bm = bookBlockRe.exec(booksText))) {
  pdfMap[bm[1]] = bm[2];
}
function findPdfUrl(bookId, subject, grade) {
  if (pdfMap[bookId]) return pdfMap[bookId];
  const fallbackKey = `moe_${subject}_g${grade}_t1`;
  if (pdfMap[fallbackKey]) return pdfMap[fallbackKey];
  return 'https://studentbooks.moe.gov.eg/Books/';
}

// Parse BOOK_LESSONS object: keys + lesson arrays
const text = fs.readFileSync(SRC, 'utf8');
const map = {};
const keyRe = /"(moe_[a-z_]+_g\d+_t\d+)": \[\n([\s\S]*?)\n  \],/g;
let m;
while ((m = keyRe.exec(text))) {
  const id = m[1];
  const body = m[2];
  const lessons = [];
  const lessonRe = /\{ id: "([^"]+)", titleAr: "((?:[^"\\]|\\.)*)", unitTitleAr: "((?:[^"\\]|\\.)*)" \}/g;
  let lm;
  while ((lm = lessonRe.exec(body))) {
    lessons.push({ id: lm[1], titleAr: JSON.parse(`"${lm[2]}"`), unitTitleAr: JSON.parse(`"${lm[3]}"`) });
  }
  if (lessons.length) map[id] = lessons;
}

function subjectOf(bookId) {
  if (bookId.includes('social_studies') || bookId.includes('social')) return 'social_studies';
  if (bookId.includes('arabic')) return 'arabic';
  if (bookId.includes('english')) return 'english';
  if (bookId.includes('math')) return 'math';
  if (bookId.includes('science')) return 'science';
  return 'arabic';
}
function gradeOf(bookId) {
  return Number(bookId.match(/_g(\d+)_/)[1]);
}
function termOf(bookId) {
  return Number(bookId.match(/_t(\d+)$/)[1]);
}
function stageOf(g) {
  return g <= 6 ? 'primary' : 'preparatory';
}

const SUBJECT_AR = {
  arabic: 'اللغة العربية',
  english: 'اللغة الإنجليزية',
  math: 'الرياضيات',
  science: 'العلوم',
  social_studies: 'الدراسات الاجتماعية',
};
const SUBJECT_EN = {
  arabic: 'Arabic',
  english: 'English',
  math: 'Mathematics',
  science: 'Science',
  social_studies: 'Social Studies',
};
const GRADE_AR = {
  1: 'الأول الابتدائي',
  2: 'الثاني الابتدائي',
  3: 'الثالث الابتدائي',
  4: 'الرابع الابتدائي',
  5: 'الخامس الابتدائي',
  6: 'السادس الابتدائي',
  7: 'الأول الإعدادي',
  8: 'الثاني الإعدادي',
  9: 'الثالث الإعدادي',
};

// Detailed, topic-specific real explanations for high-demand Science lessons
const SCIENCE_TOPIC_DETAILS = {
  'الأجهزة والطاقة': {
    overviewAr: 'نتعلّم كيف تعمل الأجهزة الكهربائية حولنا عن طريق تحويل الطاقة من صورة إلى أخرى (مثل الكهربائية إلى ضوئية أو حرارية أو صوتية)، وما دور البطاريات والطاقة الشمسية في تشغيلها.',
    overviewEn: 'Explore how everyday devices transform energy from one form to another (electrical to light, heat, or sound) and how batteries or solar panels supply energy.',
    s1Ar: 'معظم الأجهزة لا تُنشئ طاقة من العدم، بل تحوّلها من صورة لأخرى؛ فالمصباح الكهربائي يحوّل الطاقة الكهربائية إلى ضوئية (ومعها بعض الحرارة)، والخلاط يحوّلها إلى طاقة حركية وصوتية، والمكواة إلى طاقة حرارية.',
    s1En: 'Devices convert energy between forms: lamps turn electrical energy into light (and some heat), blenders produce motion and sound, and irons produce thermal energy.',
    s2Ar: 'تعمل البطاريات كمخزن للطاقة الكيميائية التي تتحول إلى كهربائية داخل الألعاب والساعات. وعندما تفقد الطاقة في صورة حرارة أو صوت غير مطلوب نسمي ذلك «طاقة مفقودة» (مُهدَرة).',
    s2En: 'Batteries store chemical energy and convert it into electrical energy. Unwanted heat or noise produced during work is considered wasted energy.',
    exAr: 'مثال من حياتنا: التلفاز يحوّل الطاقة الكهربائية ← ضوئية + صوتية + قليل من الحرارة.',
    exEn: 'Everyday example: a TV converts electrical energy → light + sound + a little heat.',
    vocab: [
      { termAr: 'تحوّل الطاقة', termEn: 'Energy Transformation', meaningAr: 'انتقال الطاقة من صورة إلى أخرى داخل الجهاز', meaningEn: 'changing energy from one form to another' },
      { termAr: 'الطاقة المُدخلة', termEn: 'Input Energy', meaningAr: 'الطاقة التي يحتاجها الجهاز ليعمل', meaningEn: 'energy supplied to power a device' },
    ],
    mcq: {
      qAr: 'ما نوع تحوّل الطاقة الأساسي في المصباح الكهربائي؟',
      qEn: 'What is the main energy transformation in a light bulb?',
      optsAr: ['من كهربائية إلى ضوئية', 'من صوتية إلى حركية', 'من ضوئية إلى كيميائية', 'من حركية إلى صوتية'],
      optsEn: ['Electrical to light', 'Sound to motion', 'Light to chemical', 'Motion to sound'],
      correct: 0,
      expAr: 'المصباح يستهلك طاقة كهربائية لينتج ضوءاً (ويصدر معه قليل من الحرارة).',
      expEn: 'A bulb converts electrical energy mainly into light energy.',
    },
    tf: {
      qAr: 'البطارية تخزّن طاقة كيميائية تتحول إلى طاقة كهربائية عند تشغيل الجهاز.',
      qEn: 'A battery stores chemical energy that converts into electrical energy.',
      ans: true,
      expAr: 'صحيح.',
      expEn: 'True.',
    },
  },
  'عن الوقود': {
    overviewAr: 'نتعرّف على معنى الوقود، ونقارن بين الوقود الحيوي (المتجدد مثل الخشب والإيثانول) والوقود الحفري (غير المتجدد مثل الفحم والنفط والغاز الطبيعي)، وكيف نحافظ على البيئة عند استخدامه.',
    overviewEn: 'Understand fuel types: renewable biofuel (wood, ethanol) versus non-renewable fossil fuel (coal, oil, natural gas), and learn how to conserve energy.',
    s1Ar: 'الوقود مادة تطلق طاقة حرارية عند احتراقها. ينقسم إلى نوعين: الوقود الحيوي المصنوع من كائنات حية يمكن زراعتها وتجديدها، والوقود الحفري الذي تكوّن من بقايا نباتات وحيوانات مدفونة منذ ملايين السنين.',
    s1En: 'Fuel releases heat energy when burned. Biofuels come from living plants and renew relatively quickly; fossil fuels formed over millions of years from buried remains.',
    s2Ar: 'لأن الوقود الحفري يستغرق ملايين السنين ليتكوّن، فهو مورد غير متجدد وقد ينفد. كما أن حرقه بكثرة يزيد من غازات الاحتباس الحراري وتلوث الهواء، لذا ننصح بترشيد الاستهلاك والاعتماد على الطاقة النظيفة.',
    s2En: 'Fossil fuels are non-renewable and their burning releases air pollution. Saving electricity and switching to cleaner sources protects our planet.',
    exAr: 'أمثلة: البنزين المستخرج من النفط (حفري) — الفحم النباتي المصنوع من الخشب (حيوي).',
    exEn: 'Examples: gasoline from petroleum (fossil) — charcoal from wood (biofuel).',
    vocab: [
      { termAr: 'الوقود الحفري', termEn: 'Fossil Fuel', meaningAr: 'وقود غير متجدد تكوّن منذ ملايين السنين', meaningEn: 'non-renewable fuel formed over millions of years' },
      { termAr: 'الوقود الحيوي', termEn: 'Biofuel', meaningAr: 'وقود متجدد مصنوع من نباتات وكائنات حية', meaningEn: 'renewable fuel made from plants' },
    ],
    mcq: {
      qAr: 'أي مما يلي يُعد من الوقود الحفري غير المتجدد؟',
      qEn: 'Which of the following is a non-renewable fossil fuel?',
      optsAr: ['النفط والغاز الطبيعي', 'الخشب', 'طاقة الرياح', 'الطاقة الشمسية'],
      optsEn: ['Oil and natural gas', 'Wood', 'Wind power', 'Solar power'],
      correct: 0,
      expAr: 'النفط والغاز الطبيعي والفحم من الوقود الحفري غير المتجدد.',
      expEn: 'Oil, natural gas, and coal are fossil fuels.',
    },
    tf: {
      qAr: 'يتكوّن الوقود الحفري خلال بضعة أيام فقط في باطن الأرض.',
      qEn: 'Fossil fuels form in just a few days underground.',
      ans: false,
      expAr: 'خطأ، يحتاج ملايين السنين ليتكوّن.',
      expEn: 'False — they take millions of years to form.',
    },
  },
  'مصادر الطاقة المتجددة': {
    overviewAr: 'نستكشف مصادر الطاقة النظيفة التي لا تنفد مثل الشمس والرياح والمياه الجارية، وكيف تستفيد منها مصر في توليد الكهرباء (مثل السد العالي ومحطات الطاقة الشمسية).',
    overviewEn: 'Discover clean, renewable energy sources—solar, wind, and flowing water—and how Egypt uses them to generate electricity.',
    s1Ar: 'مصادر الطاقة المتجددة هي موارد طبيعية تتجدد باستمرار ولا تسبب تلوثاً كبيراً للهواء، أهمها: الطاقة الشمسية (عبر الألواح الشمسية)، وطاقة الرياح (عبر التوربينات الهوائية)، والطاقة الكهرومائية (من اندفاع المياه).',
    s1En: 'Renewable sources replenish naturally with minimal pollution: solar panels capture sunlight, wind turbines harness air movement, and hydroelectric dams use flowing water.',
    s2Ar: 'في مصر توجد أمثلة بارزة مثل السد العالي في أسوان لتوليد الكهرباء من مياه النيل، ومزارع الرياح في الزعفرانة وجبل الزيت، ومحطة بنبان للطاقة الشمسية.',
    s2En: 'Egypt uses renewable projects such as the High Dam in Aswan, wind farms along the Red Sea, and solar parks like Benban.',
    exAr: 'المصباح الشمسي في الحديقة يخزّن ضوء الشمس نهاراً ليضيء ليلاً دون وقود.',
    exEn: 'Solar garden lamps store sunlight during the day to shine at night.',
    vocab: [
      { termAr: 'الطاقة المتجددة', termEn: 'Renewable Energy', meaningAr: 'طاقة لا تنفد وتتجدد طبيعياً', meaningEn: 'energy that replenishes naturally' },
      { termAr: 'التوربين الهوائي', termEn: 'Wind Turbine', meaningAr: 'جهاز يحوّل حركة الرياح إلى كهرباء', meaningEn: 'converts wind motion into electricity' },
    ],
    mcq: {
      qAr: 'أي من المصادر التالية يُعد طاقة متجددة ونظيفة؟',
      qEn: 'Which source is clean and renewable?',
      optsAr: ['الطاقة الشمسية', 'الفحم الحجري', 'البنزين', 'السولار'],
      optsEn: ['Solar energy', 'Coal', 'Gasoline', 'Diesel'],
      correct: 0,
      expAr: 'الشمس مصدر متجدد ونظيف لا يلوّث الهواء.',
      expEn: 'Solar energy is renewable and clean.',
    },
    tf: {
      qAr: 'تُستخدم التوربينات الهوائية لتحويل طاقة حركة الرياح إلى كهرباء.',
      qEn: 'Wind turbines convert moving air into electricity.',
      ans: true,
      expAr: 'صحيح.',
      expEn: 'True.',
    },
  },
  'تفتت الصخور وتحركها': {
    overviewAr: 'نتعلّم كيف يتغيّر سطح الأرض عبر ثلاث عمليات متتالية: التجوية (تفتيت الصخور)، التعرية (نقل الفتات)، والترسيب (استقرار الرواسب في مكان جديد).',
    overviewEn: 'Learn the three linked Earth-shaping processes: weathering (breaking rock), erosion (moving sediment), and deposition (dropping sediment).',
    s1Ar: 'التجوية هي تفتيت الصخور الكبيرة إلى قطع أصغر بسبب الماء أو الرياح أو تغيّر الحرارة أو جذور النباتات. بعد ذلك تقوم التعرية بنقل هذا الفتات الصخري والرمل من مكانه بواسطة الأنهار أو الرياح أو الجاذبية.',
    s1En: 'Weathering breaks rock down via water, wind, temperature changes, or plant roots. Erosion then transports those rock fragments away by water, wind, or gravity.',
    s2Ar: 'عندما تهدأ سرعة المياه أو الرياح يحدث الترسيب، فتستقر الرواسب والطمي لتكوّن أشكالاً جديدة مثل الكثبان الرملية في الصحراء أو دلتا الأنهار الخصبة مثل دلتا النيل في مصر.',
    s2En: 'When wind or water slows down, deposition drops the sediment, forming sand dunes or fertile river deltas like the Nile Delta.',
    exAr: 'مثال مصري واضح: نقل نهر النيل للطمي وترسيبه كوّن دلتا النيل الخصبة.',
    exEn: 'Egyptian example: the Nile deposited silt over millennia to build the Nile Delta.',
    vocab: [
      { termAr: 'التجوية', termEn: 'Weathering', meaningAr: 'تفتيت الصخور دون نقلها', meaningEn: 'breaking down rock in place' },
      { termAr: 'التعرية', termEn: 'Erosion', meaningAr: 'نقل الرواسب من مكان إلى آخر', meaningEn: 'movement of weathered sediment' },
      { termAr: 'الترسيب', termEn: 'Deposition', meaningAr: 'استقرار الرواسب في موضع جديد', meaningEn: 'settling of sediment in a new place' },
    ],
    mcq: {
      qAr: 'ما العملية المسؤولة عن تفتيت الصخور في مكانها بفعل الماء والرياح؟',
      qEn: 'Which process breaks rock down in place?',
      optsAr: ['التجوية', 'الترسيب', 'التكثف', 'الانصهار'],
      optsEn: ['Weathering', 'Deposition', 'Condensation', 'Melting'],
      correct: 0,
      expAr: 'التجوية تفتّت الصخور، ثم التعرية تنقلها، ثم الترسيب يستقر بها.',
      expEn: 'Weathering breaks rock down; erosion moves it.',
    },
    tf: {
      qAr: 'الترسيب يحدث عندما تبطئ سرعة المياه أو الرياح فتترك الرواسب تستقر.',
      qEn: 'Deposition occurs when water or wind slows down and drops sediment.',
      ans: true,
      expAr: 'صحيح.',
      expEn: 'True.',
    },
  },
  'تغير مظاهر سطح الأرض': {
    overviewAr: 'نستكشف كيف تشكّل الأنهار والرياح والأمطار مظاهر سطح الأرض مثل الأخاديد والوديان والدلتا والكثبان الرملية عبر الزمن.',
    overviewEn: 'Explore how rivers, wind, and rain carve canyons, valleys, deltas, and sand dunes over time.',
    s1Ar: 'تتغيّر التضاريس ببطء شديد على مدى مئات أو آلاف السنين، أو بسرعة عند السيول والأمطار الغزيرة. نحت المياه المتدفقة للصخور يكوّن الوديان والأخاديد الضيقة ذات الجدران المنحدرة.',
    s1En: 'Landforms change slowly over centuries or rapidly during flash floods. Flowing water carves valleys and steep-walled canyons.',
    s2Ar: 'في الصحراء المصرية تشكّل الرياح الكثبان الرملية المتنقلة، وعند التقاء الأنهار بالبحر تتكون الدلتا المثلثية الخصبة بسبب تباطؤ سرعة الماء وترسيب الطمي.',
    s2En: 'Wind builds shifting desert dunes, while river mouths slow down and drop silt to form fertile deltas.',
    exAr: 'الفرق الأساسي: الأخدود يتكوّن بنحت المياه للأسفل، بينما الكثبان تتكوّن بترسيب الرياح للرمال.',
    exEn: 'Key contrast: canyons form by water carving; dunes form by wind depositing sand.',
    vocab: [
      { termAr: 'الأخدود', termEn: 'Canyon', meaningAr: 'وادٍ عميق ضيق تنحته المياه في الصخور', meaningEn: 'deep, steep valley carved by water' },
      { termAr: 'الدلتا', termEn: 'Delta', meaningAr: 'أرض مثلثية خصبة تتكون من ترسيب الطمي', meaningEn: 'fertile landform built by river sediment' },
    ],
    mcq: {
      qAr: 'تتكوّن الكثبان الرملية في الصحراء غالباً نتيجة فعل:',
      qEn: 'Desert sand dunes are mainly formed by:',
      optsAr: ['ترسيب الرياح للرمال', 'ذوبان الجليد', 'حركة المد والجزر', 'الأمطار الجليدية'],
      optsEn: ['Wind depositing sand', 'Melting glaciers', 'Ocean tides', 'Freezing rain'],
      correct: 0,
      expAr: 'الرياح تنقل حبات الرمل وترسبها لتبني الكثبان الرملية.',
      expEn: 'Wind moves and deposits sand into dunes.',
    },
    tf: {
      qAr: 'تتكون الدلتا بسبب تباطؤ سرعة النهر وترسيب الطمي عند المصب.',
      qEn: 'Deltas form when a river slows down and deposits silt near its mouth.',
      ans: true,
      expAr: 'صحيح.',
      expEn: 'True.',
    },
  },
};

function hashInt(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function buildLessonContent(subject, grade, term, title, unit, seed) {
  const gradeLabel = GRADE_AR[grade] || `الصف ${grade}`;
  const richScience = subject === 'science' ? SCIENCE_TOPIC_DETAILS[title] : null;
  if (richScience) {
    return {
      overviewAr: richScience.overviewAr,
      overviewEn: richScience.overviewEn,
      objectivesAr: [
        `فهم الفكرة العلمية الأساسية في درس «${title}».`,
        `ربط المفاهيم العلمية بأمثلة حقيقية من البيئة المصرية.`,
        `الإجابة عن أسئلة الواجب والتدريب بثقة.`,
      ],
      objectivesEn: [
        `Understand the core scientific concept of "${title}".`,
        `Connect lesson ideas to everyday Egyptian examples.`,
        `Answer homework and quiz questions accurately.`,
      ],
      sections: [
        { id: 's1', titleAr: `١. المفهوم الأساسي: ${title}`, titleEn: `1. Core Concept: ${title}`, explanationAr: richScience.s1Ar, explanationEn: richScience.s1En, exampleAr: richScience.exAr, exampleEn: richScience.exEn },
        { id: 's2', titleAr: '٢. كيف نلاحظ الفكرة في حياتنا؟', titleEn: '2. Real-World Application', explanationAr: richScience.s2Ar, explanationEn: richScience.s2En, exampleAr: '', exampleEn: '' },
      ],
      vocab: richScience.vocab,
      hw: [
        { promptAr: `اشرح بأسلوبك الخاص الفكرة الأساسية في درس «${title}» واذكر مثالاً من بيتك أو مدرستك.`, promptEn: `Explain "${title}" in your own words with an example from home or school.`, hintAr: 'ابدأ بتعريف الفكرة الرئيسية ثم أضف مثالاً واضحاً.', hintEn: 'Define the core idea first, then add one clear example.' },
        { promptAr: `قارن بين مفهومين مهمين وردا في درس «${title}» (${unit}).`, promptEn: `Compare two key concepts covered in "${title}" (${unit}).`, hintAr: 'استخدم جدولاً صغيراً: أوجه الشبه وأوجه الاختلاف.', hintEn: 'Use a quick table of similarities and differences.' },
        { promptAr: `اكتب سؤالاً من نوع (علل / لماذا) مرتبطاً بدرس «${title}» ثم أجب عنه في سطرين.`, promptEn: `Write a "Why" question about "${title}" and answer it in two sentences.`, hintAr: 'اربط بين السبب والنتيجة العلمية.', hintEn: 'Connect cause and scientific effect.' },
      ],
      mcq: richScience.mcq,
      tf: richScience.tf,
    };
  }

  const bySubject = {
    arabic: {
      overviewAr: `يتناول هذا الدرس من منهج ${SUBJECT_AR.arabic} (${gradeLabel} — الترم ${term}) موضوع «${title}» ضمن ${unit}، مع خطوات قراءة وفهم الفكرة الرئيسية واستخلاص المفردات والأساليب اللغوية.`,
      overviewEn: `This ${SUBJECT_EN.arabic} lesson (Grade ${grade}, Term ${term}) explores "${title}" inside ${unit}, guiding reading comprehension, key vocabulary, and language structure.`,
      s1Ar: `ابدأ بقراءة عنوان «${title}» وملاحظة الكلمات المفتاحية فيه. عند دراسة أي درس في ${unit}، حدّد الفكرة المحورية أولاً، ثم قسّم النص أو القاعدة إلى أفكار فرعية قصيرة يسهل استرجاعها دون حفظ حرفي.`,
      s1En: `Start by reading the title "${title}" and spotting its keywords. Break the passage or grammar rule inside ${unit} into short sub-ideas so you understand the meaning rather than memorizing blindly.`,
      s2Ar: `استخرج القاعدة اللغوية أو المغزى التربوي من الدرس، وجرّب صياغة جملتين من إنشائك توظّفان نفس الأسلوب أو المفردات الجديدة. يمكنك أيضاً سؤال المعلم المساعد عن إعراب كلمة أو معنى مفردة صعبة.`,
      s2En: `Extract the core language rule or moral, then write two original sentences using the new pattern or vocabulary. Use the AI tutor anytime for grammar parsing or vocabulary help.`,
      exAr: `خطوة تطبيق سريعة: اكتب أهم 3 كلمات جديدة تعلّمتها في «${title}» وضع كل كلمة في جملة مفيدة من حياتك اليومية.`,
      exEn: `Quick practice: pick 3 key terms from "${title}" and use each in your own sentence.`,
      mcq: {
        qAr: `أي مهارة أساسية نركّز عليها عند دراسة درس «${title}» في ${SUBJECT_AR.arabic}؟`,
        qEn: `Which key skill do we focus on in "${title}"?`,
        optsAr: [
          `فهم الفكرة الرئيسية والمفردات وتطبيقها في جمل`,
          `حساب مساحة المستطيل والمحيط`,
          `تفسير تحولات الطاقة الحرارية`,
          `قياس اتجاهات الخريطة الجغرافية`,
        ],
        optsEn: [
          `Understanding the main idea, vocabulary, and applying it in sentences`,
          `Calculating rectangle area and perimeter`,
          `Explaining thermal energy conversion`,
          `Measuring compass directions on a map`,
        ],
        correct: 0,
        expAr: `دراسة «${title}» ضمن اللغة العربية تركّز على الفهم القرائي واللغوي وتطبيق القواعد.`,
        expEn: `Arabic lessons build reading comprehension, vocabulary, and grammar application.`,
      },
      tf: {
        qAr: `ينتمي درس «${title}» إلى مادة ${SUBJECT_AR.arabic} ضمن ${unit}.`,
        qEn: `"${title}" belongs to ${SUBJECT_EN.arabic} inside ${unit}.`,
        ans: true,
        expAr: `صحيح، الدرس مصنّف في ${SUBJECT_AR.arabic} (${unit}).`,
        expEn: `True — it belongs to ${SUBJECT_EN.arabic}.`,
      },
    },
    math: {
      overviewAr: `يتناول درس «${title}» من منهج ${SUBJECT_AR.math} (${gradeLabel} — الترم ${term}) مهارات الحل المنظّم ضمن ${unit}، بخطوات متدرجة: فهم المطلوب، اختيار القانون أو الاستراتيجية، الحل، ثم التحقق من معقولية الناتج.`,
      overviewEn: `This ${SUBJECT_EN.math} lesson (Grade ${grade}, Term ${term}) teaches structured problem solving for "${title}" in ${unit}: identify what is asked, pick the strategy, calculate, and verify.`,
      s1Ar: `لإتقان «${title}» لا تكتفِ بقراءة الحل. اكتب المعطيات أولاً، واسأل نفسك: ما المطلوب تحديداً؟ ثم طبّق القاعدة الأساسية خطوة بخطوة مع مراجعة الإشارات والأرقام والوحدات في كل سطر.`,
      s1En: `To master "${title}", write down the given data first, identify what is requested, then apply the rule step by step while checking signs and units on every line.`,
      s2Ar: `بعد الوصول للناتج، خصّص 10 ثوانٍ للتحقق العكسي أو بالتقريب؛ هذه العادة الذكية تكشف معظم أخطاء الحساب البسيطة وتزيد ثقتك في الامتحانات.`,
      s2En: `Once you reach an answer, spend 10 seconds double-checking with estimation or the inverse operation. This simple habit catches most calculation slips.`,
      exAr: `استراتيجية الحل الذكي: (١) اقرأ المعطيات  ← (٢) اختر العملية  ← (٣) احسب بهدوء  ← (٤) تحقق من الناتج.`,
      exEn: `Smart steps: (1) Read givens → (2) Choose operation → (3) Solve calmly → (4) Verify.`,
      mcq: {
        qAr: `ما الخطوة الصحيحة بعد الوصول إلى ناتج مسألة في درس «${title}»؟`,
        qEn: `What is the smart step right after solving a problem in "${title}"?`,
        optsAr: [
          `التحقق من معقولية الناتج والوحدة المستخدمة`,
          `تجاهل المعطيات تماماً`,
          `تغيير أرقام السؤال عشوائياً`,
          `ترك المسألة بدون قراءة المطلوب`,
        ],
        optsEn: [
          `Check whether the result and unit make sense`,
          `Ignore the given values`,
          `Change numbers randomly`,
          `Skip reading what was asked`,
        ],
        correct: 0,
        expAr: `التحقق بالتقريب أو العملية العكسية يمنع الأخطاء البسيطة.`,
        expEn: `Checking with estimation or inverse operations prevents careless errors.`,
      },
      tf: {
        qAr: `في مسائل ${SUBJECT_AR.math} مثل «${title}»، يُنصح بكتابة المعطيات وتحديد المطلوب قبل البدء في الحساب.`,
        qEn: `Writing down givens before calculating helps avoid errors in "${title}".`,
        ans: true,
        expAr: `صحيح، تنظيم الحل يقلل الأخطاء.`,
        expEn: `True — structured steps prevent mistakes.`,
      },
    },
    science: {
      overviewAr: `يستكشف درس «${title}» في مادة ${SUBJECT_AR.science} (${gradeLabel} — الترم ${term}) مفاهيم علمية ضمن ${unit}، مع التركيز على الملاحظة والتفسير العلمي وربط السبب بالنتيجة.`,
      overviewEn: `This ${SUBJECT_EN.science} lesson (Grade ${grade}, Term ${term}) explores "${title}" inside ${unit}, emphasizing observation, cause-and-effect, and real-world applications.`,
      s1Ar: `لفهم «${title}» علمياً، ابحث عن ثلاثة عناصر: (١) التعريف أو الظاهرة الأساسية، (٢) السبب العلمي لحدوثها، (٣) المثال الواقعي الذي نراه في الطبيعة أو المنزل.`,
      s1En: `Understand "${title}" using three anchors: (1) core definition or phenomenon, (2) scientific cause, (3) real-life example in nature or at home.`,
      s2Ar: `جرّب مقارنة المفهوم الموجود في «${title}» بظاهرة أخرى تعرفها. الفهم العلمي يثبت عندما تستطيع أن تشرح الفكرة لشخص أصغر منك في جملتين واضحتين.`,
      s2En: `Try comparing this concept to a familiar everyday process. You truly know a science topic when you can explain it simply in two sentences.`,
      exAr: `سؤال ربط يومي: أين نلاحظ فكرة «${title}» حولنا في البيت أو المدرسة أو البيئة المصرية؟`,
      exEn: `Everyday link: where do you see "${title}" at home, school, or around Egypt?`,
      mcq: {
        qAr: `عند تفسير ظاهرة علمية في درس «${title}»، ما أفضل أسلوب للإجابة؟`,
        qEn: `What is the best way to explain a phenomenon in "${title}"?`,
        optsAr: [
          `ربط السبب العلمي بالنتيجة مع مثال واضح`,
          `كتابة كلمة واحدة بدون توضيح`,
          `الاعتماد على التخمين دون ملاحظة`,
          `إهمال المصطلح العلمي الصحيح`,
        ],
        optsEn: [
          `Link scientific cause and effect with a clear example`,
          `Write a single word without explanation`,
          `Guess without observing`,
          `Skip accurate scientific terms`,
        ],
        correct: 0,
        expAr: `الإجابة العلمية الدقيقة تجمع بين المصطلح الصحيح والسبب والنتيجة والمثال.`,
        expEn: `Strong science answers combine accurate terminology, cause, effect, and example.`,
      },
      tf: {
        qAr: `درس «${title}» جزء من منهج ${SUBJECT_AR.science} في ${unit}.`,
        qEn: `"${title}" is part of ${SUBJECT_EN.science} inside ${unit}.`,
        ans: true,
        expAr: `صحيح.`,
        expEn: `True.`,
      },
    },
    social_studies: {
      overviewAr: `يتناول درس «${title}» من مادة ${SUBJECT_AR.social_studies} (${gradeLabel} — الترم ${term}) محاور جغرافية أو تاريخية ضمن ${unit}، لفهم المكان والزمان والعلاقات السببية وتأثيرها على مصر والمجتمع.`,
      overviewEn: `This ${SUBJECT_EN.social_studies} lesson (Grade ${grade}, Term ${term}) covers "${title}" inside ${unit}, building map/timeline reasoning and cause-and-effect understanding.`,
      s1Ar: `عند مذاكرة «${title}»، استخدم قاعدة الأسئلة الأربعة: أين (الموقع أو المكان)؟ متى (الزمن أو العصر)؟ لماذا (الأسباب)؟ وماذا حدث بعد ذلك (النتائج)؟ هذه الخريطة الذهنية تمنع الخلط بين المعلومات.`,
      s1En: `Use the 4-question framework for "${title}": Where? When? Why (causes)? What changed (results)? This keeps history and geography organized.`,
      s2Ar: `اربط معلومات «${title}» بخريطة مصر أو بخط زمني بسيط على ورقة المراجعة، وركّز على فهم النتائج الاقتصادية أو الاجتماعية أو البيئية التي تميّز ${unit}.`,
      s2En: `Anchor facts from "${title}" onto a simple map or timeline and focus on economic, social, or environmental outcomes.`,
      exAr: `مخطط سريع: (أين / متى) ← (السبب) ← (النتيجة في مصر أو العالم).`,
      exEn: `Quick map: (Where / When) → (Cause) → (Result).`,
      mcq: {
        qAr: `ما أفضل طريقة لتنظيم المعلومات التاريخية والجغرافية في درس «${title}»؟`,
        qEn: `What is the best way to organize facts in "${title}"?`,
        optsAr: [
          `ربط المكان والزمن والأسباب بالنتائج على خريطة أو خط زمني`,
          `قراءة الكلمات دون فهم معناها`,
          `حفظ الأرقام بمعزل عن الأحداث`,
          `تجاهل أسباب الظاهرة أو الحدث`,
        ],
        optsEn: [
          `Link place, time, causes, and results using a map or timeline`,
          `Skim words without meaning`,
          `Memorize dates without events`,
          `Ignore causes completely`,
        ],
        correct: 0,
        expAr: `الخرائط والخطوط الزمنية وربط السبب بالنتيجة أساس التفوق في الدراسات الاجتماعية.`,
        expEn: `Maps, timelines, and cause-effect links make Social Studies clear.`,
      },
      tf: {
        qAr: `فهم أسباب الحدث ونتائجه يساعد على تذكّر درس «${title}» بشكل أسهل من الحفظ الأعمى.`,
        qEn: `Understanding cause and effect helps remember "${title}" better than rote memorization.`,
        ans: true,
        expAr: `صحيح.`,
        expEn: `True.`,
      },
    },
    english: {
      overviewAr: `يتناول درس «${title}» من منهج ${SUBJECT_AR.english} (${gradeLabel} — الترم ${term}) المفردات الأساسية وتركيب الجملة ضمن ${unit}، مع تدريبات عملية على القراءة والكتابة.`,
      overviewEn: `This ${SUBJECT_EN.english} lesson (Grade ${grade}, Term ${term}) covers "${title}" inside ${unit}, practicing key vocabulary, sentence patterns, and writing.`,
      s1Ar: `ابدأ بترديد الكلمات الجديدة في «${title}» مع معرفة معناها واستخدامها داخل جملة كاملة، ولا تكتفِ بحفظ الكلمة منفردة.`,
      s1En: `Practice new words in "${title}" inside full sentences rather than memorizing isolated word lists.`,
      s2Ar: `انتبه إلى ترتيب الجملة الإنجليزية (Subject + Verb + Object) وعلامات الترقيم (الحرف الكبير في البداية والنقطة في النهاية).`,
      s2En: `Watch English word order (Subject + Verb + Object) and punctuation (capital letter at start, period at end).`,
      exAr: `اكتب جملتين قصيرتين باستخدام كلمتين من درس «${title}».`,
      exEn: `Write 2 short sentences using vocabulary from "${title}".`,
      mcq: {
        qAr: `ما الترتيب الأساسي الصحيح للجملة الخبرية في اللغة الإنجليزية؟`,
        qEn: `What is the basic word order for an English statement?`,
        optsAr: [`Subject + Verb + Object`, `Verb + Object + Subject`, `Object + Verb + Subject`, `بدون فعل`],
        optsEn: [`Subject + Verb + Object`, `Verb + Object + Subject`, `Object + Verb + Subject`, `No verb`],
        correct: 0,
        expAr: `الجملة الإنجليزية تبدأ عادة بالفاعل ثم الفعل ثم المفعول.`,
        expEn: `English statements typically follow Subject + Verb + Object.`,
      },
      tf: {
        qAr: `تبدأ الجملة الإنجليزية دائماً بحرف كبير (Capital Letter).`,
        qEn: `English sentences always begin with a capital letter.`,
        ans: true,
        expAr: `صحيح.`,
        expEn: `True.`,
      },
    },
  };

  const pack = bySubject[subject] || bySubject.arabic;
  const hw = [
    {
      promptAr: `لخّص الفكرة الأساسية لدرس «${title}» في 3 جمل قصيرة بأسلوبك الخاص.`,
      promptEn: `Summarize the main idea of "${title}" in 3 short sentences.`,
      hintAr: `استخرج أهم فكرتين من الشرح أعلاه ثم اربطهما بجملة ختامية.`,
      hintEn: `Pick the two key ideas from the explanation and conclude clearly.`,
    },
    {
      promptAr: `استخرج مصطلحين أو مفهومين مهمين من درس «${title}» (${unit}) واكتب معنى كل منهما أو مثالاً عليه.`,
      promptEn: `Pick 2 key terms from "${title}" (${unit}) and explain each with an example.`,
      hintAr: `يمكنك الاستعانة بقسم الأسئلة في كتاب الوزارة PDF المرتبط بالدرس.`,
      hintEn: `Use the linked Ministry textbook PDF exercises for reference.`,
    },
    {
      promptAr: `اكتب سؤال تدريب واحد مع إجابته النموذجية لتختبر به نفسك في «${title}».`,
      promptEn: `Write one practice question and model answer to test yourself on "${title}".`,
      hintAr: `ركّز على نقطة قد تبدو دقيقة وتحتاج مراجعة قبل الامتحان.`,
      hintEn: `Focus on a detail worth revising before the exam.`,
    },
  ];

  // Deterministic rotation so correct option isn't always index 0
  const rot = seed % 4;
  const optsAr = pack.mcq.optsAr.map((_, idx) => pack.mcq.optsAr[(idx + 4 - rot) % 4]);
  const optsEn = pack.mcq.optsEn.map((_, idx) => pack.mcq.optsEn[(idx + 4 - rot) % 4]);
  const correctIndex = (pack.mcq.correct + rot) % 4;

  return {
    overviewAr: pack.overviewAr,
    overviewEn: pack.overviewEn,
    objectivesAr: [
      `فهم الأفكار الأساسية في درس «${title}».`,
      `القدرة على تطبيق الدرس في أسئلة التدريب والواجب المنزلي.`,
      `مراجعة النقاط الدقيقة بمساعدة الكتاب المدرسي والمعلم المساعد.`,
    ],
    objectivesEn: [
      `Understand the core concepts of "${title}".`,
      `Apply the lesson in practice and homework exercises.`,
      `Review tricky points with the textbook and tutor.`,
    ],
    sections: [
      { id: 's1', titleAr: `١. شرح الفكرة الأساسية: ${title}`, titleEn: `1. Core Explanation: ${title}`, explanationAr: pack.s1Ar, explanationEn: pack.s1En, exampleAr: pack.exAr, exampleEn: pack.exEn },
      { id: 's2', titleAr: '٢. كيف أطبّق الدرس وأتذكره؟', titleEn: '2. Practice & Retention Strategy', explanationAr: pack.s2Ar, explanationEn: pack.s2En, exampleAr: '', exampleEn: '' },
    ],
    vocab: [],
    hw,
    mcq: { ...pack.mcq, optsAr, optsEn, correct: correctIndex },
    tf: pack.tf,
  };
}

const lines = [];
lines.push(`// Auto-generated from src/data/bookLessons.ts and linked to src/data/ministryBooks.ts.`);
lines.push(`// Re-run: node scripts/generateCurriculum.mjs`);
lines.push(`import type { CurriculumLesson } from '../types/fahhemny';`);
lines.push(``);
lines.push(`export const GENERATED_CURRICULUM_LESSONS: CurriculumLesson[] = [`);

let count = 0;
for (const [bookId, lessons] of Object.entries(map)) {
  const subject = subjectOf(bookId);
  const grade = gradeOf(bookId);
  const term = termOf(bookId);
  const stage = stageOf(grade);
  const track = subject === 'english' ? 'languages' : 'both';
  const pdfUrl = findPdfUrl(bookId, subject, grade);

  for (const L of lessons) {
    const title = L.titleAr;
    const unit = L.unitTitleAr || 'الوحدة';
    const seed = hashInt(L.id);
    const content = buildLessonContent(subject, grade, term, title, unit, seed);

    // Flip TF occasionally into a clear false statement for non-custom entries so exams test attention
    const useFalseTf = !SCIENCE_TOPIC_DETAILS[title] && seed % 3 === 0;
    const wrongSubject = subject === 'math' ? 'العلوم' : 'الرياضيات';
    const wrongSubjectEn = subject === 'math' ? 'Science' : 'Mathematics';
    const tfQuestionAr = useFalseTf
      ? `يُصنّف درس «${title}» ضمن مادة ${wrongSubject} وليس ${SUBJECT_AR[subject]}.`
      : content.tf.qAr;
    const tfQuestionEn = useFalseTf
      ? `The lesson "${title}" belongs to ${wrongSubjectEn} instead of ${SUBJECT_EN[subject]}.`
      : content.tf.qEn;
    const tfBool = useFalseTf ? false : content.tf.ans;
    const tfExpAr = useFalseTf
      ? `خطأ، الدرس تابع لمادة ${SUBJECT_AR[subject]} ضمن ${unit}.`
      : content.tf.expAr;
    const tfExpEn = useFalseTf
      ? `False — it belongs to ${SUBJECT_EN[subject]} inside ${unit}.`
      : content.tf.expEn;

    lines.push(`  {`);
    lines.push(`    id: ${JSON.stringify(L.id)},`);
    lines.push(`    academicYear: '2026-2027',`);
    lines.push(`    stage: '${stage}',`);
    lines.push(`    grade: ${grade},`);
    lines.push(`    track: '${track}',`);
    lines.push(`    term: ${term},`);
    lines.push(`    subject: '${subject}',`);
    lines.push(`    unitTitleAr: ${JSON.stringify(unit)},`);
    lines.push(`    unitTitleEn: ${JSON.stringify(unit)},`);
    lines.push(`    titleAr: ${JSON.stringify(title)},`);
    lines.push(`    titleEn: ${JSON.stringify(title)},`);
    lines.push(`    overviewAr: ${JSON.stringify(content.overviewAr)},`);
    lines.push(`    overviewEn: ${JSON.stringify(content.overviewEn)},`);
    lines.push(`    objectivesAr: ${JSON.stringify(content.objectivesAr)},`);
    lines.push(`    objectivesEn: ${JSON.stringify(content.objectivesEn)},`);
    lines.push(`    sections: ${JSON.stringify(content.sections)},`);
    lines.push(`    vocabulary: ${JSON.stringify(content.vocab)},`);
    lines.push(`    workedExamples: [],`);
    lines.push(`    homeworkQuestions: ${JSON.stringify(content.hw)},`);
    lines.push(`    quizBank: [`);
    lines.push(`      {`);
    lines.push(`        id: ${JSON.stringify(`${L.id}_mcq`)},`);
    lines.push(`        setIndex: 1,`);
    lines.push(`        type: 'mcq',`);
    lines.push(`        topicAr: ${JSON.stringify(title)},`);
    lines.push(`        topicEn: ${JSON.stringify(title)},`);
    lines.push(`        sectionId: 's1',`);
    lines.push(`        questionAr: ${JSON.stringify(content.mcq.qAr)},`);
    lines.push(`        questionEn: ${JSON.stringify(content.mcq.qEn)},`);
    lines.push(`        optionsAr: ${JSON.stringify(content.mcq.optsAr)},`);
    lines.push(`        optionsEn: ${JSON.stringify(content.mcq.optsEn)},`);
    lines.push(`        correctIndex: ${content.mcq.correct},`);
    lines.push(`        explanationAr: ${JSON.stringify(content.mcq.expAr)},`);
    lines.push(`        explanationEn: ${JSON.stringify(content.mcq.expEn)},`);
    lines.push(`      },`);
    lines.push(`      {`);
    lines.push(`        id: ${JSON.stringify(`${L.id}_tf`)},`);
    lines.push(`        setIndex: 1,`);
    lines.push(`        type: 'tf',`);
    lines.push(`        topicAr: ${JSON.stringify(title)},`);
    lines.push(`        topicEn: ${JSON.stringify(title)},`);
    lines.push(`        sectionId: 's1',`);
    lines.push(`        questionAr: ${JSON.stringify(tfQuestionAr)},`);
    lines.push(`        questionEn: ${JSON.stringify(tfQuestionEn)},`);
    lines.push(`        correctBoolean: ${tfBool},`);
    lines.push(`        explanationAr: ${JSON.stringify(tfExpAr)},`);
    lines.push(`        explanationEn: ${JSON.stringify(tfExpEn)},`);
    lines.push(`      },`);
    lines.push(`      {`);
    lines.push(`        id: ${JSON.stringify(`${L.id}_q1`)},`);
    lines.push(`        setIndex: 2,`);
    lines.push(`        type: 'short',`);
    lines.push(`        topicAr: ${JSON.stringify(title)},`);
    lines.push(`        topicEn: ${JSON.stringify(title)},`);
    lines.push(`        sectionId: 's1',`);
    lines.push(`        questionAr: ${JSON.stringify(`ما هو موضوع درس «${title}»؟`)},`);
    lines.push(`        questionEn: ${JSON.stringify(`What is the topic of the lesson "${title}"?`)},`);
    lines.push(`        acceptedKeywordsAr: [${JSON.stringify(title)}],`);
    lines.push(`        acceptedKeywordsEn: [${JSON.stringify(title)}],`);
    lines.push(`        explanationAr: ${JSON.stringify(`موضوع الدرس: ${title} (ضمن ${unit}).`)},`);
    lines.push(`        explanationEn: ${JSON.stringify(`Lesson topic: ${title} (within ${unit}).`)},`);
    lines.push(`      },`);
    lines.push(`    ],`);
    lines.push(`    sourceTitle: ${JSON.stringify(`${SUBJECT_AR[subject]} — ${GRADE_AR[grade]} — الترم ${term}`)},`);
    lines.push(`    sourceUrl: ${JSON.stringify(pdfUrl)},`);
    lines.push(`    verificationStatus: 'needs_verification',`);
    lines.push(`  },`);
    count++;
  }
}
lines.push(`];`);
lines.push(``);

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, lines.join('\n'), 'utf8');
console.log(`Wrote ${count} enriched lessons to ${OUT}`);