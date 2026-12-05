# -*- coding: utf-8 -*-
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'src', 'data', 'programmingLessons.ts')

def L(cid, titleAr, titleEn, unitAr, unitEn, explAr, explEn, qAr, qEn, hwAr, hwEn):
    return {
        "id": cid,
        "titleAr": titleAr, "titleEn": titleEn,
        "unitAr": unitAr, "unitEn": unitEn,
        "explAr": explAr, "explEn": explEn,
        "qAr": qAr, "qEn": qEn,
        "hwAr": hwAr, "hwEn": hwEn,
    }

courses = []

# ===== Python =====
py = [
 L("prog_py_01","ما هي Python ولماذا نتعلمها؟","What is Python and why learn it?","أساسيات Python","Python basics",
   "Python لغة برمجة سهلة وقوية، تُستخدم في تطبيقات الويب، الذكاء الاصطناعي، تحليل البيانات، وأتمتة المهام. syntaxها قريب من اللغة الإنجليزية، لذا مناسبة للمبتدئين.",
   "Python is an easy, powerful language used in web apps, AI, data analysis and automation. Its syntax is close to English, making it beginner-friendly.",
   "اذكر 3 مجالات تُستخدم فيها Python.","Name 3 fields where Python is used.",
   "ابحث عن 3 برامج مشهورة مكتوبة بـ Python.","Find 3 famous programs written in Python."),
 L("prog_py_02","تثبيت Python وأول برنامج (Hello World)","Installing Python and your first program (Hello World)","أساسيات Python","Python basics",
   "نزّل Python من python.org، ثم افتح IDLE أو VS Code واكتب: print('Hello, World!'). دالة print تطبع نصاً على الشاشة.",
   "Download Python from python.org, open IDLE or VS Code and write: print('Hello, World!'). The print function outputs text to the screen.",
   "ما ناتج print('مرحبا')؟","What is the output of print('مرحبا')?",
   "اكتب برنامجاً يطبع اسمك.","Write a program that prints your name."),
 L("prog_py_03","المتغيرات وأنواع البيانات","Variables and data types","أساسيات Python","Python basics",
   "المتغير (variable) صندوق لتخزين قيمة: age = 15. الأنواع: int (عدد صحيح)، float (عشري)، str (نص)، bool (True/False). استخدم type() لمعرفة النوع.",
   "A variable stores a value: age = 15. Types: int (whole), float (decimal), str (text), bool (True/False). Use type() to check.",
   "ما نوع 3.14 في Python؟","What type is 3.14 in Python?",
   "أنشئ متغيرات لاسمك وعمرك وطباعتها.","Create variables for your name and age and print them."),
 L("prog_py_04","العمليات الحسابية والمنطقية","Arithmetic and logical operations","أساسيات Python","Python basics",
   "العمليات: + - * / // % **. المنطقية: and, or, not. المقارنة: == != > < >= <=. ناتج المقارنة bool.",
   "Arithmetic: + - * / // % **. Logical: and, or, not. Comparison: == != > < >= <=. Comparison result is bool.",
   "ما ناتج 7 // 2 و 7 % 2؟","What are 7 // 2 and 7 % 2?",
   "اكتب تعبيراً يتحقق إن كان عدد زوجياً.","Write an expression that checks if a number is even."),
 L("prog_py_05","المدخلات والمخرجات (input/print)","Input and output (input/print)","أساسيات Python","Python basics",
   "input() يقرأ نصاً من المستخدم (دائماً str). للتحويل: int(input()). print() يطبع، ويمكن تنسيق النص بـ f-string: f'مرحبا {name}'.",
   "input() reads text from the user (always str). Convert: int(input()). print() outputs; format with f-string: f'Hello {name}'.",
   "لماذا int(input()) وليس input() فقط؟","Why int(input()) and not just input()?",
   "برنامج يسأل الاسم والعمر ويطبع ترحيباً.","A program that asks name and age and prints a greeting."),
 L("prog_py_06","الشروط (if / elif / else)","Conditions (if / elif / else)","التحكم","Control flow",
   "if condition: ... elif: ... else: .... Python يستخدم المسافات (indentation) لتحديد الكتل. مثال: if score>=50: print('ناجح') else: print('راسب').",
   "if condition: ... elif: ... else: ... Python uses indentation for blocks. Example: if score>=50: print('pass') else: print('fail').",
   "ماذا يحدث إن لم تُستخدم المسافات؟","What happens without indentation?",
   "برنامج يصنّف الدرجة (A/B/C/F).","A program that grades (A/B/C/F)."),
 L("prog_py_07","الحلقات (for / while)","Loops (for / while)","التحكم","Control flow",
   "for i in range(5): ... يكرر 5 مرات. while condition: ... يكرر ما دام الشرط صحيحاً. break يخرج، continue ي跳过.",
   "for i in range(5): ... repeats 5 times. while condition: ... repeats while true. break exits, continue skips.",
   "فرق for و while؟","Difference between for and while?",
   "اطبع أعداد 1..10، ثم 10..1.","Print 1..10, then 10..1."),
 L("prog_py_08","القوائم (Lists)","Lists","هياكل البيانات","Data structures",
   "قائمة = [1,2,3]. الفهرسة من 0: lst[0]. append, insert, remove, pop. len(lst). التكرار: for x in lst.",
   "List = [1,2,3]. Index from 0: lst[0]. append, insert, remove, pop. len(lst). Iterate: for x in lst.",
   "ما lst[-1]؟","What is lst[-1]?",
   "برنامج يحسب متوسط قائمة أعداد.","A program that computes the average of a list."),
 L("prog_py_09","الدوال (Functions)","Functions","التنظيم","Organization",
   "def greet(name): return f'مرحبا {name}'. الدوال تعيد استخدام الكود. معاملات افتراضية: def f(x=0). return لإرجاع قيمة.",
   "def greet(name): return f'Hello {name}'. Functions reuse code. Default params: def f(x=0). return a value.",
   "فرق print و return؟","Difference between print and return?",
   "دالة is_even(n) ترجع True/False.","A function is_even(n) returning True/False."),
 L("prog_py_10","القواميس (Dictionaries) + مشروع","Dictionaries + mini project","هياكل البيانات","Data structures",
   "قاموس = {'name':'Ali','age':15}. الوصول: d['name']. keys(), values(), items(). إضافة/تعديل: d['grade']=9.",
   "Dict = {'name':'Ali','age':15}. Access: d['name']. keys(), values(), items(). Add/edit: d['grade']=9.",
   "متى نستخدم dict وليس list؟","When to use dict not list?",
   "مشروع: دفتر جهات اتصال (اسم→رقم).","Project: a contacts book (name→number)."),
]
courses.append(("python","Python","Python",py))

# ===== JavaScript =====
js = [
 L("prog_js_01","ما هي JavaScript؟","What is JavaScript?","أساسيات JS","JS basics",
   "JavaScript لغة الويب: تجعل الصفحات تفاعلية (أزرار، رسوم، بيانات). تُنفّذ في المتصفح، وتُستخدم aussi على الخادم (Node.js).",
   "JavaScript is the web language: makes pages interactive. Runs in the browser and also on servers (Node.js).",
   "أين تُنفّذ JavaScript؟","Where does JavaScript run?",
   "افتح console المتصفح واكتب 2+2.","Open browser console and type 2+2."),
 L("prog_js_02","المتغيرات let / const / var","Variables let / const / var","أساسيات JS","JS basics",
   "let متغير قابل للتغيير، const ثابت، var قديم (تجنبه). const للقيم التي لا تتغير. let داخل كتلة (block scope).",
   "let is mutable, const is constant, var is legacy (avoid). const for unchanged values. let is block-scoped.",
   "متى نستخدم const؟","When to use const?",
   "أنشئ متغيرات const/let وطباعتها.","Create const/let variables and log them."),
 L("prog_js_03","أنواع البيانات","Data types","أساسيات JS","JS basics",
   "string, number, boolean, null, undefined, object, array. typeof يحدد النوع. NaN نتيجة عملية غير صالحة.",
   "string, number, boolean, null, undefined, object, array. typeof checks type. NaN is invalid operation result.",
   "ما typeof null؟","What is typeof null?",
   "أنشئ متغيرات من 5 أنواع واطبع typeof.","Create 5 typed variables and log typeof."),
 L("prog_js_04","الشروط (if / else / switch)","Conditions (if / else / switch)","التحكم","Control flow",
   "if (cond) {...} else {...}. switch (x) { case 1: ...; break; }. التقييم truthy/falsy.",
   "if (cond) {...} else {...}. switch (x) { case 1: ...; break; }. Truthy/falsy evaluation.",
   "ما القيم falsy في JS؟","Which values are falsy in JS?",
   "برنامج يصنّف درجة (A/B/C/F).","A program that grades (A/B/C/F)."),
 L("prog_js_05","الحلقات (for / while / forEach)","Loops (for / while / forEach)","التحكم","Control flow",
   "for (let i=0;i<5;i++){}. while(cond){}. arr.forEach(x=>{}). for...of للتكرار على قيم.",
   "for (let i=0;i<5;i++){}. while(cond){}. arr.forEach(x=>{}). for...of iterates values.",
   "فرق for و forEach؟","Difference between for and forEach?",
   "اطبع أعداد 1..10.","Print numbers 1..10."),
 L("prog_js_06","الدوال (Functions / Arrow)","Functions / Arrow functions","التنظيم","Organization",
   "function add(a,b){return a+b;} أو const add=(a,b)=>a+b;. Arrow functions مختصرة. الدوال من الدرجة الأولى (first-class).",
   "function add(a,b){return a+b;} or const add=(a,b)=>a+b;. Arrow functions are concise. Functions are first-class.",
   "متى تستخدم arrow function؟","When to use arrow functions?",
   "دالة isEven(n) ترجع boolean.","A function isEven(n) returning boolean."),
 L("prog_js_07","المصفوفات (Arrays)","Arrays","هياكل البيانات","Data structures",
   "const arr=[1,2,3]. push, pop, shift, unshift, map, filter, reduce. arr.length. الفهرسة من 0.",
   "const arr=[1,2,3]. push, pop, shift, unshift, map, filter, reduce. arr.length. Index from 0.",
   "ما arr.map(x=>x*2)؟","What does arr.map(x=>x*2) do?",
   "فلترة الأعداد الزوجية من مصفوفة.","Filter even numbers from an array."),
 L("prog_js_08","الكائنات (Objects)","Objects","هياكل البيانات","Data structures",
   "const obj={name:'Ali',age:15}. الوصول: obj.name أو obj['name']. إضافة: obj.grade=9. Object.keys/values/entries.",
   "const obj={name:'Ali',age:15}. Access: obj.name or obj['name']. Add: obj.grade=9. Object.keys/values/entries.",
   "متى نستخدم object وليس array؟","When to use object not array?",
   "كائن طالب (اسم، عمر، صف) وطباعته.","A student object (name, age, grade) and log it."),
 L("prog_js_09","DOM: التفاعل مع الصفحة","DOM: interacting with the page","الويب","Web",
   "document.getElementById, querySelector. تعديل النص: el.textContent. تعديل style: el.style.color. addEventListener('click', fn).",
   "document.getElementById, querySelector. Change text: el.textContent. Change style: el.style.color. addEventListener('click', fn).",
   "ما الفرق بين getElementById و querySelector؟","Difference between getElementById and querySelector?",
   "زر يغير لون خلفية الصفحة عند النقر.","A button that changes page background on click."),
 L("prog_js_10","الأحداث (Events) + مشروع","Events + mini project","الويب","Web",
   "Events: click, input, submit, keydown. event.target, preventDefault(). مشروع: قائمة مهام (إضافة/حذف).",
   "Events: click, input, submit, keydown. event.target, preventDefault(). Project: a todo list (add/delete).",
   "لماذا preventDefault() في form؟","Why preventDefault() in a form?",
   "مشروع: قائمة مهام (todo) بـ JS.","Project: a todo list in JS."),
]
courses.append(("javascript","JavaScript","JavaScript",js))

# ===== HTML & CSS =====
hc = [
 L("prog_hc_01","هيكل صفحة HTML","HTML page structure","HTML","HTML",
   "كل صفحة HTML: <!DOCTYPE html><html><head>...</head><body>...</body></html>. head يحتوي meta و title. body المحتوى المرئي.",
   "Every HTML page: <!DOCTYPE html><html><head>...</head><body>...</body></html>. head has meta/title. body is visible content.",
   "أين يوضع title؟","Where does title go?",
   "أنشئ صفحة HTML فارغة بعنوان 'صفحتي'.","Create an empty HTML page titled 'صفحتي'."),
 L("prog_hc_02","العناوين والفقرات","Headings and paragraphs","HTML","HTML",
   "h1..h6 للعناوين (h1 الأكبر). p للفقرة. br لسطر جديد. strong/b للخط العريض، em/i للمائل.",
   "h1..h6 headings (h1 largest). p paragraph. br line break. strong/b bold, em/i italic.",
   "متى نستخدم h1؟","When to use h1?",
   "صفحة with h1,h2,h3 and a paragraph.","A page with h1,h2,h3 and a paragraph."),
 L("prog_hc_03","الروابط والصور","Links and images","HTML","HTML",
   "a href='url' للرابط. img src='path' alt='وصف' للصورة (alt مهم للوصول). target='_blank' لفتح تبويب جديد.",
   "a href='url' for link. img src='path' alt='desc' for image (alt matters for accessibility). target='_blank' new tab.",
   "لماذا alt مهم؟","Why is alt important?",
   "صفحة with a link and an image.","A page with a link and an image."),
 L("prog_hc_04","القوائم والجداول","Lists and tables","HTML","HTML",
   "ul (غير مرقمة) / ol (مرقمة) with li. table: tr (صف)، th (عنوان)، td (خلية).",
   "ul (unordered) / ol (ordered) with li. table: tr (row), th (header), td (cell).",
   "فرق ul و ol؟","Difference between ul and ol?",
   "قائمة مهام وجدول (اسم، عمر).","A todo list and a table (name, age)."),
 L("prog_hc_05","النماذج (Forms)","Forms","HTML","HTML",
   "form with input (text, email, password, number), textarea, select, button. label for accessibility. name attribute.",
   "form with input (text, email, password, number), textarea, select, button. label for accessibility. name attribute.",
   "لماذا label مهم؟","Why is label important?",
   "نموذج (اسم، بريد، إرسال).","A form (name, email, submit)."),
 L("prog_hc_06","مقدمة CSS","Intro to CSS","CSS","CSS",
   "CSS ينسّق HTML. 3 طرق: inline (style=''), internal (<style>), external (.css). selector { property: value; }.",
   "CSS styles HTML. 3 ways: inline (style=''), internal (<style>), external (.css). selector { property: value; }.",
   "أفضل طريقة لـ CSS؟","Best way to use CSS?",
   "نسّق صفحة with external CSS.","Style a page with external CSS."),
 L("prog_hc_07","الألوان والخطوط","Colors and fonts","CSS","CSS",
   "color, background-color, font-family, font-size, font-weight. ألوان: hex #ff0000، rgb(255,0,0)، names. Google Fonts.",
   "color, background-color, font-family, font-size, font-weight. Colors: hex #ff0000, rgb(255,0,0), names. Google Fonts.",
   "ما الفرق hex و rgb؟","Difference between hex and rgb?",
   "صفحة with custom colors and fonts.","A page with custom colors and fonts."),
 L("prog_hc_08","Box Model","Box Model","CSS","CSS",
   "كل عنصر صندوق: content, padding, border, margin. box-sizing: border-box. width/height.",
   "Every element is a box: content, padding, border, margin. box-sizing: border-box. width/height.",
   "ما هو margin؟","What is margin?",
   "بطاقة with padding, border, margin.","A card with padding, border, margin."),
 L("prog_hc_09","Flexbox","Flexbox","CSS","CSS",
   "display: flex. justify-content (main axis), align-items (cross axis). flex-direction: row/column. gap.",
   "display: flex. justify-content (main axis), align-items (cross axis). flex-direction: row/column. gap.",
   "متى نستخدم Flexbox؟","When to use Flexbox?",
   "شريط تنقل with Flexbox.","A navbar with Flexbox."),
 L("prog_hc_10","مشروع: صفحة شخصية","Project: personal page","مشروع","Project",
   "جمع HTML+CSS: صفحة شخصية with header, about, skills, contact. استخدام Flexbox و colors. نشر على GitHub Pages.",
   "Combine HTML+CSS: a personal page with header, about, skills, contact. Use Flexbox and colors. Deploy to GitHub Pages.",
   "اذكر 4 أقسام للصفحة.","Name 4 sections of the page.",
   "أنشئ صفحتك الشخصية.","Create your personal page."),
]
courses.append(("html_css","HTML & CSS","HTML & CSS",hc))

# ===== Scratch =====
sc = [
 L("prog_sc_01","ما هو Scratch؟","What is Scratch?","أساسيات Scratch","Scratch basics",
   "Scratch بيئة برمجة مرئية (blocks) من MIT، مناسبة للأطفال (8+). تُنشئ قصصاً، ألعاباً، رسوماً متحركة. scratch.mit.edu (مجاني).",
   "Scratch is a visual (block) programming environment from MIT for kids (8+). Create stories, games, animations. scratch.mit.edu (free).",
   "لماذا Scratch مناسب للمبتدئين؟","Why is Scratch good for beginners?",
   "أنشئ حساباً على scratch.mit.edu.","Create an account on scratch.mit.edu."),
 L("prog_sc_02","واجهة Scratch","Scratch interface","أساسيات Scratch","Scratch basics",
   "المنطقة: Stage (المسرح)، Sprites (الشخصيات)، Blocks palette (الأوامر)، Scripts area (منطقة التجميع).",
   "Areas: Stage, Sprites, Blocks palette, Scripts area.",
   "أين تضع كتل الأوامر؟","Where do you put command blocks?",
   "استكشف الواجهة وجرّب كتلة 'say'.","Explore the interface and try the 'say' block."),
 L("prog_sc_03","الحركة (Motion)","Motion","الكتل","Blocks",
   "move 10 steps، turn 15 degrees، go to x:y، glide. إحداثيات: x (أفقي)، y (عمودي).",
   "move 10 steps, turn 15 degrees, go to x:y, glide. Coordinates: x (horizontal), y (vertical).",
   "ما معنى move 10 steps؟","What does move 10 steps mean?",
   "اجعل الشخصية تتحرك في مربع.","Make the sprite move in a square."),
 L("prog_sc_04","المظهر (Looks)","Looks","الكتل","Blocks",
   "say 'Hello' for 2 secs، think، change size، change color effect، show/hide، switch costume.",
   "say 'Hello' for 2 secs, think, change size, change color effect, show/hide, switch costume.",
   "فرق say و think؟","Difference between say and think?",
   "اجعل الشخصية تتحدث وتغير لونها.","Make the sprite talk and change color."),
 L("prog_sc_05","الصوت (Sound)","Sound","الكتل","Blocks",
   "play sound، change volume، play note. استيراد أصوات أو recording.",
   "play sound, change volume, play note. Import sounds or record.",
   "كيف تضيف صوتاً؟","How to add a sound?",
   "أضف صوتاً عند النقر على الشخصية.","Add a sound on sprite click."),
 L("prog_sc_06","الأحداث (Events)","Events","الكتل","Blocks",
   "when green flag clicked، when this sprite clicked، when key pressed، broadcast (رسالة).",
   "when green flag clicked, when this sprite clicked, when key pressed, broadcast (message).",
   "ما هو broadcast؟","What is broadcast?",
   "برنامج: عند نقر العلم، تتحدث الشخصية.","Program: on flag click, sprite speaks."),
 L("prog_sc_07","التحكم (Control)","Control","الكتل","Blocks",
   "wait 1 sec، repeat 10، forever، if then، if then else. loops for repetition.",
   "wait 1 sec, repeat 10, forever, if then, if then else. loops for repetition.",
   "فرق repeat و forever؟","Difference between repeat and forever?",
   "اجعل الشخصية تكرر حركة 4 مرات.","Make sprite repeat a motion 4 times."),
 L("prog_sc_08","مشروع: игра بسيطة","Project: simple game","مشروع","Project",
   "مشروع: 'catch the apple' — تفاحة تسقط، player (سلة) يمسكها بالأسهم. المتغير score. game over.",
   "Project: 'catch the apple' — falling apple, player (basket) catches with arrows. score variable. game over.",
   "اذكر 3 كتل ضرورية for the game.","Name 3 essential blocks for the game.",
   "أنشئ игра 'catch the apple'.","Create 'catch the apple' game."),
]
courses.append(("scratch","Scratch","Scratch",sc))

# Build TS
def esc(s): return json.dumps(s, ensure_ascii=False)

lines = []
lines.append("// Auto-generated programming curriculum (Python, JS, HTML/CSS, Scratch).")
lines.append("// Re-run: python scripts/generateProgramming.py")
lines.append("import type { CurriculumLesson } from '../types/fahhemny';")
lines.append("")
lines.append("export interface ProgrammingCourse {")
lines.append("  id: string;")
lines.append("  nameAr: string;")
lines.append("  nameEn: string;")
lines.append("  lessons: CurriculumLesson[];")
lines.append("}")
lines.append("")

# flattened lessons list
all_lessons = []
course_blocks = []
for cid, nameAr, nameEn, lessons in courses:
    arr = []
    for l in lessons:
        lid = l["id"]
        arr.append(lid)
        lesson_obj = f"""  {{
    id: {esc(lid)},
    academicYear: '2026-2027',
    stage: 'primary',
    grade: 0,
    track: 'both',
    term: 1,
    subject: 'programming',
    unitTitleAr: {esc(l['unitAr'])},
    unitTitleEn: {esc(l['unitEn'])},
    titleAr: {esc(l['titleAr'])},
    titleEn: {esc(l['titleEn'])},
    overviewAr: {esc('درس برمجة: ' + l['titleAr'] + ' — ' + l['unitAr'])},
    overviewEn: {esc('Programming lesson: ' + l['titleEn'] + ' — ' + l['unitEn'])},
    objectivesAr: [{esc('فهم ' + l['titleAr'])}],
    objectivesEn: [{esc('Understand ' + l['titleEn'])}],
    sections: [
      {{
        id: 's1',
        titleAr: {esc(l['titleAr'])},
        titleEn: {esc(l['titleEn'])},
        explanationAr: {esc(l['explAr'])},
        explanationEn: {esc(l['explEn'])},
        exampleAr: '',
        exampleEn: '',
      }},
    ],
    vocabulary: [],
    workedExamples: [],
    homeworkQuestions: [
      {{
        promptAr: {esc(l['hwAr'])},
        promptEn: {esc(l['hwEn'])},
        hintAr: {esc('راجع شرح الدرس والفيديو.')},
        hintEn: {esc('Review the lesson explanation and video.')},
      }},
    ],
    quizBank: [
      {{
        id: {esc(lid + '_q1')},
        setIndex: 1,
        type: 'short',
        topicAr: {esc(l['titleAr'])},
        topicEn: {esc(l['titleEn'])},
        sectionId: 's1',
        questionAr: {esc(l['qAr'])},
        questionEn: {esc(l['qEn'])},
        acceptedKeywordsAr: [{esc(l['titleAr'])}],
        acceptedKeywordsEn: [{esc(l['titleEn'])}],
        explanationAr: {esc('راجع شرح الدرس.')},
        explanationEn: {esc('Review the lesson explanation.')},
      }},
    ],
    sourceTitle: {esc('منهج البرمجة — ' + nameAr)},
    sourceUrl: '',
    verificationStatus: 'verified',
  }},"""
        all_lessons.append(lesson_obj)
    # course block with lesson ids
    course_blocks.append((cid, nameAr, nameEn, arr))

# Write courses (with full lesson objects) by re-building: easier to emit one array per course.
# We'll emit PROGRAMMING_COURSES where lessons are the full objects. Reconstruct by splitting all_lessons? 
# Simpler: emit a single flat array and group via ids. But hub needs grouping. We'll emit both:
# PROGRAMMING_COURSE_META: list of {id,nameAr,nameEn,lessonIds}
# PROGRAMMING_CURRICULUM_LESSONS: flat lessons.

lines.append("export const PROGRAMMING_COURSE_META: { id: string; nameAr: string; nameEn: string; lessonIds: string[] }[] = [")
for cid, nameAr, nameEn, ids in course_blocks:
    lines.append(f"  {{ id: {esc(cid)}, nameAr: {esc(nameAr)}, nameEn: {esc(nameEn)}, lessonIds: {json.dumps(ids)} }},")
lines.append("];")
lines.append("")

lines.append("export const PROGRAMMING_CURRICULUM_LESSONS: CurriculumLesson[] = [")
for lo in all_lessons:
    lines.append(lo)
lines.append("];")
lines.append("")

# Also export a convenience map courseId -> lessons not needed; hub will filter by ids.

with open(OUT, 'w', encoding='utf-8') as f:
    f.write("\n".join(lines))
print("Wrote", len(all_lessons), "programming lessons")