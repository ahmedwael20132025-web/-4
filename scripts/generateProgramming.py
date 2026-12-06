# -*- coding: utf-8 -*-
"""يولّد منهج قسم البرمجة (Python / JavaScript / HTML & CSS / Scratch).

كل درس يحتوي على: شرح عربي/إنجليزي، مثال كود، سؤال اختيار من متعدد،
واجبين (نظري + عملي) مع تلميح، واستعلام فيديو خاص باللغة نفسها.

التشغيل: python scripts/generateProgramming.py
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'src', 'data', 'programmingLessons.ts')

ACADEMIC_YEAR = '2026-2027'


def L(cid, unit, title_ar, title_en, expl_ar, expl_en, code, quiz, homework, video_query):
    """يبني قاموس درس واحد."""
    return {
        'id': cid,
        'unitAr': unit[0],
        'unitEn': unit[1],
        'titleAr': title_ar,
        'titleEn': title_en,
        'explAr': expl_ar,
        'explEn': expl_en,
        'code': code,
        'quiz': quiz,
        'homework': homework,
        'videoQuery': video_query,
    }


def Q(question_ar, question_en, options_ar, options_en, correct, expl_ar, expl_en):
    return {
        'questionAr': question_ar,
        'questionEn': question_en,
        'optionsAr': options_ar,
        'optionsEn': options_en,
        'correct': correct,
        'explAr': expl_ar,
        'explEn': expl_en,
    }


# ============================================================
# Python
# ============================================================
py = [
    L(
        'prog_py_01', ('أساسيات Python', 'Python basics'),
        'ما هي Python ولماذا نتعلمها؟', 'What is Python and why learn it?',
        'Python لغة برمجة تُكتب بأسلوب قريب من اللغة الإنجليزية، وتُستخدم في بناء المواقع والذكاء الاصطناعي وتحليل البيانات وأتمتة المهام. سهولة قراءتها هي السبب في أن معظم المبتدئين يبدأون بها.',
        'Python is a programming language written in a style close to English. It is used for websites, AI, data analysis and automation, and it is beginner friendly because the code reads almost like a sentence.',
        'print("أهلاً بك في Python")',
        Q(
            'في أي مجال تُستخدم Python بشكل واسع؟',
            'Where is Python widely used?',
            ['بناء المواقع والذكاء الاصطناعي وتحليل البيانات', 'الرسم على الورق فقط', 'تصميم الملابس', 'لا تُستخدم في أي مجال'],
            ['Websites, AI and data analysis', 'Drawing on paper only', 'Clothing design', 'It is not used anywhere'],
            0,
            'Python تُستخدم في الويب والذكاء الاصطناعي وتحليل البيانات والأتمتة.',
            'Python is used for the web, AI, data analysis and automation.',
        ),
        [
            ('اذكر ثلاثة برامج أو تطبيقات تعرفها مبنية بلغة Python.',
             'Name three apps or products you know that are built with Python.',
             'ابحث عن تطبيقات مشهورة مثل يوتيوب وإنستجرام وسبوتيفاي.',
             'Look up well-known products such as YouTube, Instagram and Spotify.'),
            ('شغّل أول أمر لك: اطبع اسمك باستخدام print.',
             'Run your first command: print your name with print.',
             'اكتب print("اسمك") داخل IDLE أو أي مترجم Python ثم شغّل الملف.',
             'Type print("your name") in IDLE or any Python interpreter, then run the file.'),
        ],
        'ما هي لغة بايثون Python شرح للمبتدئين بالعربي',
    ),
    L(
        'prog_py_02', ('أساسيات Python', 'Python basics'),
        'تثبيت Python وأول برنامج (Hello World)', 'Installing Python and your first program',
        'نزّل Python من python.org وثبّته مع تفعيل خيار Add Python to PATH. بعد التثبيت افتح IDLE أو VS Code، اكتب print("Hello, World!") وشغّل الملف. دالة print تُظهر النص على الشاشة.',
        'Download Python from python.org and install it with "Add Python to PATH" enabled. Then open IDLE or VS Code, write print("Hello, World!") and run the file. print shows text on the screen.',
        'print("Hello, World!")\nprint("اسمي أحمد")',
        Q(
            'ما وظيفة الدالة print في Python؟',
            'What does print do in Python?',
            ['تطبع نصاً أو قيمة على الشاشة', 'تحذف ملفاً من الجهاز', 'تغلق البرنامج', 'تقرأ رقماً من المستخدم'],
            ['It prints text or a value on the screen', 'It deletes a file', 'It closes the program', 'It reads a number from the user'],
            0,
            'print تعرض النص أو القيمة، أما قراءة الإدخال فتكون بـ input.',
            'print displays text or a value; reading input is done with input.',
        ),
        [
            ('اكتب الخطوات التي اتبعتها لتثبيت Python وإضافة المسار (PATH).',
             'Write the steps you followed to install Python and add it to PATH.',
             'اذكر الموقع، النسخة، وخيار Add Python to PATH.',
             'Mention the website, the version, and the "Add Python to PATH" option.'),
            ('اكتب برنامجاً يطبع اسمك وصفّك في سطرين منفصلين.',
             'Write a program that prints your name and your grade on two separate lines.',
             'استخدم استدعاءين منفصلين لـ print.',
             'Use two separate print calls.'),
        ],
        'تثبيت Python وكتابة أول برنامج Hello World بالعربي',
    ),
    L(
        'prog_py_03', ('أساسيات Python', 'Python basics'),
        'المتغيرات وأنواع البيانات', 'Variables and data types',
        'المتغير اسم يُخزَّن فيه قيمة مثل age = 15. الأنواع الأساسية: int للأعداد الصحيحة، float للأعداد العشرية، str للنصوص، bool لقيمتي True وFalse. دالة type() تخبرك بنوع أي قيمة.',
        'A variable is a name that stores a value, such as age = 15. Core types: int for whole numbers, float for decimals, str for text and bool for True/False. type() tells you the type of any value.',
        'name = "Ali"\nage = 15\nheight = 1.62\nis_student = True\nprint(type(name), type(age), type(height), type(is_student))',
        Q(
            'ما نوع القيمة 3.14 في Python؟',
            'What is the type of 3.14 in Python?',
            ['float', 'int', 'str', 'bool'],
            ['float', 'int', 'str', 'bool'],
            0,
            'الأعداد التي تحتوي فاصلة عشرية نوعها float، والأعداد الصحيحة نوعها int.',
            'Numbers with a decimal point are float; whole numbers are int.',
        ),
        [
            ('عرّف المتغير واذكر أنواع البيانات الأربعة الأساسية مع مثال لكل نوع.',
             'Define a variable and list the four core data types with an example of each.',
             'اكتب مثالاً قصيراً لكل نوع: int, float, str, bool.',
             'Write one short example for each: int, float, str, bool.'),
            ('أنشئ متغيرات لاسمك وعمرك وطولك، ثم اطبع نوع كل متغير بـ type().',
             'Create variables for your name, age and height, then print each type with type().',
             'اجمع المتغيرات في استدعاء واحد: print(type(a), type(b), type(c)).',
             'Combine them in one call: print(type(a), type(b), type(c)).'),
        ],
        'المتغيرات وأنواع البيانات في بايثون Python شرح بالعربي',
    ),
    L(
        'prog_py_04', ('أساسيات Python', 'Python basics'),
        'العمليات الحسابية والمنطقية', 'Arithmetic and logical operations',
        'العمليات الحسابية: + - * / // % **. المقارنة: == != > < >= <= وتنتج True أو False. العمليات المنطقية: and وor وnot، وتُستخدم لربط أكثر من شرط.',
        'Arithmetic operators: + - * / // % **. Comparison operators: == != > < >= <= and they return True or False. Logical operators: and, or, not, used to combine conditions.',
        'print(7 / 2)    # 3.5\nprint(7 // 2)   # 3\nprint(7 % 2)    # 1\nprint(7 ** 2)   # 49\nprint(7 > 3 and 7 % 2 == 1)',
        Q(
            'ما ناتج 7 // 2 في Python؟',
            'What is the result of 7 // 2 in Python?',
            ['3', '3.5', '2', '1'],
            ['3', '3.5', '2', '1'],
            0,
            'العملية // تعطي القسمة الصحيحة بدون كسر، لذلك الناتج 3.',
            '// is floor division, so the result is 3.',
        ),
        [
            ('اشرح الفرق بين / و// و% في Python بمثال لكل واحدة.',
             'Explain the difference between /, // and % in Python with an example of each.',
             'جرّب 9/2 و9//2 و9%2 في المترجم.',
             'Try 9/2, 9//2 and 9%2 in the interpreter.'),
            ('اكتب تعبيراً يطبع True إذا كان الرقم زوجياً وFalse إذا كان فردياً.',
             'Write an expression that prints True for an even number and False otherwise.',
             'استخدم باقي القسمة: n % 2 == 0.',
             'Use the remainder: n % 2 == 0.'),
        ],
        'العمليات الحسابية والمنطقية في بايثون Python بالعربي',
    ),
    L(
        'prog_py_05', ('أساسيات Python', 'Python basics'),
        'المدخلات والمخرجات (input/print)', 'Input and output (input/print)',
        'input() تقرأ نصاً من المستخدم وتعيده دائماً كنص str، لذلك نحوّله بـ int() عند الحاجة للحساب. print() تطبع النتيجة، وتنسيق f-string يدمج المتغيرات داخل الجملة.',
        'input() reads text from the user and always returns a str, so convert it with int() when you need arithmetic. print() outputs the result, and f-strings insert variables inside text.',
        'name = input("ما اسمك؟ ")\nage = int(input("كم عمرك؟ "))\nprint(f"أهلاً {name}، بعد سنة ستكون {age + 1} سنة")',
        Q(
            'لماذا نكتب int(input()) بدل input() عند قراءة العمر؟',
            'Why do we use int(input()) instead of input() when reading an age?',
            ['لأن input تعيد نصاً ونحتاج رقماً للحساب', 'لأن input لا تعمل بدون int', 'لتغيير لغة البرنامج', 'لطباعة النتيجة مرتين'],
            ['Because input returns text and we need a number for arithmetic', 'Because input does not work without int', 'To change the program language', 'To print the result twice'],
            0,
            'input تعيد str دائماً، وint() تحوّل النص إلى عدد صحيح.',
            'input always returns str, and int() converts it to a whole number.',
        ),
        [
            ('ماذا يحدث لو قرأنا العمر بـ input() ثم جمعناه على 1؟',
             'What happens if we read the age with input() and then add 1 to it?',
             'فكّر في جمع نص مع رقم.',
             'Think about adding text to a number.'),
            ('اكتب برنامجاً يسأل عن الاسم والصف ويطبع جملة ترحيب باستخدام f-string.',
             'Write a program that asks for a name and a grade and prints a welcome line with an f-string.',
             'استخدم f"أهلاً {name} أنت في صف {grade}".',
             'Use f"Welcome {name}, you are in grade {grade}".'),
        ],
        'المدخلات والمخرجات input print في بايثون شرح بالعربي',
    ),
    L(
        'prog_py_06', ('التحكم في مسار البرنامج', 'Control flow'),
        'الشروط (if / elif / else)', 'Conditions (if / elif / else)',
        'if تتحقق من شرط، وelif تفحص شرطاً آخر عندما يفشل الأول، وelse تنفَّذ إذا فشلت كل الشروط. بايثون يعتمد على المسافات البادئة (indentation) لتحديد بداية الكتلة ونهايتها.',
        'if checks a condition, elif checks another condition when the first fails, and else runs when every condition fails. Python uses indentation to define the start and end of each block.',
        'score = 75\nif score >= 90:\n    print("A")\nelif score >= 75:\n    print("B")\nelif score >= 50:\n    print("C")\nelse:\n    print("F")',
        Q(
            'ما الذي يحدد نهاية كتلة if في Python؟',
            'What defines the end of an if block in Python?',
            ['رجوع المسافة البادئة (indentation) إلى مستواها السابق', 'الفاصلة المنقوطة', 'كلمة end', 'الأقواس المعقوفة'],
            ['Dedenting (indentation back to the previous level)', 'A semicolon', 'The word end', 'Curly braces'],
            0,
            'الكتلة تنتهي عندما تعود المسافة البادئة للمستوى السابق.',
            'The block ends when the indentation returns to the previous level.',
        ),
        [
            ('اذكر الفرق بين if وelif وelse مع مثال سريع.',
             'Explain the difference between if, elif and else with a quick example.',
             'elif تُفحص فقط إذا فشل ما قبلها.',
             'elif is checked only when the previous condition failed.'),
            ('اكتب برنامجاً يقرأ درجة الطالب ويطبع التقدير A أو B أو C أو F.',
             'Write a program that reads a score and prints A, B, C or F.',
             'استخدم int(input()) ثم سلسلة if/elif/else.',
             'Use int(input()) then an if/elif/else chain.'),
        ],
        'الشروط if elif else في بايثون شرح بالعربي',
    ),
    L(
        'prog_py_07', ('التحكم في مسار البرنامج', 'Control flow'),
        'الحلقات (for / while)', 'Loops (for / while)',
        'for تتكرر بعدد معروف من المرات باستخدام range()، وwhile تتكرر ما دام الشرط صحيحاً. break تخرج من الحلقة نهائياً، وcontinue تتخطى الدورة الحالية وتكمل الدورة التالية.',
        'for repeats a known number of times using range(), while repeats as long as the condition is true. break exits the loop, continue skips the current round and continues.',
        'for i in range(1, 6):\n    print(i)\n\nn = 3\nwhile n > 0:\n    print(n)\n    n -= 1\n\nfor i in range(1, 10):\n    if i % 2 == 0:\n        continue\n    print(i)',
        Q(
            'ما وظيفة continue داخل الحلقة؟',
            'What does continue do inside a loop?',
            ['تتخطى الدورة الحالية وتكمل الدورة التالية', 'تخرج من الحلقة نهائياً', 'تعيد تشغيل البرنامج من البداية', 'تحذف الحلقة'],
            ['It skips the current round and continues with the next', 'It exits the loop permanently', 'It restarts the program', 'It deletes the loop'],
            0,
            'continue تتخطى بقية أوامر الدورة الحالية، أما break فتخرج من الحلقة.',
            'continue skips the rest of the current round; break exits the loop.',
        ),
        [
            ('اشرح الفرق بين for وwhile ومتى تختار كل واحدة.',
             'Explain the difference between for and while and when to use each.',
             'for للمرات المعلومة، while للشرط المفتوح.',
             'for for a known count, while for an open condition.'),
            ('اطبع الأعداد من 1 إلى 10 بـ for، ثم من 10 إلى 1 بـ while.',
             'Print 1 to 10 with for, then 10 down to 1 with while.',
             'range(1, 11) للتصاعدي و while n >= 1 للتنازلي.',
             'Use range(1, 11) upward and while n >= 1 downward.'),
        ],
        'الحلقات for while في بايثون شرح بالعربي',
    ),
    L(
        'prog_py_08', ('هياكل البيانات', 'Data structures'),
        'القوائم (Lists)', 'Lists',
        'القائمة تحفظ عدة قيم في مكان واحد: [4, 8, 15]. الفهرسة تبدأ من 0، و-1 تعني آخر عنصر. append تضيف عنصراً، remove تحذف بالقيمة، pop تحذف بالفهرس، وlen تعطي عدد العناصر.',
        'A list stores several values: [4, 8, 15]. Indexing starts at 0 and -1 means the last item. append adds, remove deletes by value, pop deletes by index, and len returns the number of items.',
        'nums = [4, 8, 15, 16]\nnums.append(23)\nprint(nums[0], nums[-1], len(nums))\ntotal = 0\nfor n in nums:\n    total += n\nprint(total / len(nums))',
        Q(
            'ماذا يعني nums[-1]؟',
            'What does nums[-1] mean?',
            ['آخر عنصر في القائمة', 'أول عنصر في القائمة', 'خطأ لأن الفهرس سالب', 'عدد عناصر القائمة'],
            ['The last item in the list', 'The first item in the list', 'An error because the index is negative', 'The number of items'],
            0,
            'الفهرس السالب يبدأ من آخر القائمة، لذلك -1 آخر عنصر.',
            'Negative indexes count from the end, so -1 is the last item.',
        ),
        [
            ('اذكر ثلاث عمليات مفيدة على القوائم ووظيفة كل واحدة.',
             'List three useful list operations and what each one does.',
             'اختر من append وremove وpop وlen.',
             'Pick from append, remove, pop and len.'),
            ('اكتب برنامجاً يحسب مجموع ومتوسط قائمة من خمسة أعداد.',
             'Write a program that computes the sum and average of a list of five numbers.',
             'اجمع العناصر بحلقة ثم اقسم على len(nums).',
             'Add the items in a loop then divide by len(nums).'),
        ],
        'القوائم Lists في بايثون شرح بالعربي',
    ),
    L(
        'prog_py_09', ('تنظيم الكود', 'Code organization'),
        'الدوال (Functions)', 'Functions',
        'الدالة تُعرَّف بـ def وتُعيد قيمة بـ return، ويمكن أن يكون لمعاملاتها قيمة افتراضية. الدوال تنظم الكود وتسمح بإعادة استخدامه بدل تكراره.',
        'A function is defined with def and returns a value with return. Parameters can have default values. Functions organize code and let you reuse it instead of repeating it.',
        'def is_even(n):\n    return n % 2 == 0\n\ndef greet(name="طالب"):\n    return f"أهلاً {name}"\n\nprint(is_even(10))\nprint(greet())',
        Q(
            'ما الفرق بين print وreturn؟',
            'What is the difference between print and return?',
            ['return تعيد القيمة لاستخدامها، وprint تعرضها على الشاشة فقط', 'لا يوجد فرق بينهما', 'print أسرع من return', 'return تطبع القيمة على الشاشة'],
            ['return sends the value back for reuse; print only displays it', 'There is no difference', 'print is faster than return', 'return prints the value on the screen'],
            0,
            'return تعيد القيمة للكود الذي استدعى الدالة، أما print فتعرض فقط.',
            'return hands the value back to the caller; print only displays it.',
        ),
        [
            ('لماذا نستخدم الدوال بدل تكرار نفس الكود؟',
             'Why use functions instead of repeating the same code?',
             'فكّر في الصيانة وتقليل الأخطاء.',
             'Think about maintenance and fewer mistakes.'),
            ('اكتب دالة is_even(n) ترجع True أو False، ثم اطبع الأعداد الزوجية من 1 إلى 10.',
             'Write is_even(n) returning True or False, then print the even numbers from 1 to 10.',
             'استخدم return n % 2 == 0 داخل حلقة for.',
             'Use return n % 2 == 0 inside a for loop.'),
        ],
        'الدوال Functions في بايثون شرح بالعربي',
    ),
    L(
        'prog_py_10', ('هياكل البيانات', 'Data structures'),
        'القواميس (Dictionaries) + مشروع', 'Dictionaries + mini project',
        'القاموس يخزن أزواج مفتاح وقيمة مثل {"name": "Ali", "age": 15}. الوصول يكون بالمفتاح d["name"]، وkeys() وvalues() وitems() تمر على المحتوى. استخدم get() لتجنب الخطأ عند مفتاح غير موجود.',
        'A dictionary stores key/value pairs such as {"name": "Ali", "age": 15}. Access is by key: d["name"], and keys(), values() and items() iterate the content. Use get() to avoid an error for a missing key.',
        'contacts = {"Ali": "01000000000"}\ncontacts["Sara"] = "01111111111"\nfor name, phone in contacts.items():\n    print(name, phone)\nprint(contacts.get("Omar", "غير موجود"))',
        Q(
            'متى يكون القاموس أنسب من القائمة؟',
            'When is a dictionary better than a list?',
            ['عندما نربط كل قيمة بمفتاح أو اسم محدد', 'عندما نحتاج ترتيب الأرقام فقط', 'عندما نريد قيماً مكررة', 'عندما لا نحتاج مفاتيح'],
            ['When each value is tied to a specific key', 'When we only need sorted numbers', 'When we want duplicated values', 'When we do not need keys'],
            0,
            'القاموس يربط مفتاحاً بقيمة، لذلك هو الأنسب للبحث بالاسم.',
            'A dictionary maps a key to a value, so it is best for lookups by name.',
        ),
        [
            ('اشرح الفرق بين القائمة والقاموس بمثال من الحياة اليومية.',
             'Explain the difference between a list and a dictionary with an everyday example.',
             'فكّر في دفتر الهاتف مقابل قائمة أسماء.',
             'Think of a phone book versus a plain list of names.'),
            ('مشروع: دفتر جهات اتصال — قاموس الاسم مفتاح والرقم قيمة، مع إضافة جهة وطباعة الكل.',
             'Project: a contacts book — name as key and number as value, with add and print all.',
             'استخدم items() للطباعة وcontacts[name] = phone للإضافة.',
             'Use items() to print and contacts[name] = phone to add.'),
        ],
        'القواميس Dictionaries في بايثون شرح بالعربي',
    ),
]

# ============================================================
# JavaScript
# ============================================================
js = [
    L(
        'prog_js_01', ('أساسيات JavaScript', 'JavaScript basics'),
        'ما هي JavaScript؟', 'What is JavaScript?',
        'JavaScript لغة الويب التي تجعل الصفحات تفاعلية: أزرار، رسوم متحركة، وبيانات تتغير بدون إعادة تحميل. تعمل داخل المتصفح، ويمكن تشغيلها على الخادم عبر Node.js.',
        'JavaScript is the language of the web that makes pages interactive: buttons, animations and data that changes without reloading. It runs in the browser and also on servers through Node.js.',
        'console.log("أهلاً JavaScript");\nconsole.log(2 + 2);',
        Q(
            'أين تُنفَّذ JavaScript؟',
            'Where does JavaScript run?',
            ['في المتصفح وعلى الخادم عبر Node.js', 'في المتصفح فقط', 'على الخادم فقط', 'داخل ملفات PDF فقط'],
            ['In the browser and on the server via Node.js', 'In the browser only', 'On the server only', 'Inside PDF files only'],
            0,
            'JavaScript تعمل في المتصفح، وNode.js يسمح بتشغيلها على الخادم.',
            'JavaScript runs in the browser, and Node.js lets it run on the server.',
        ),
        [
            ('اذكر ثلاث أشياء تصنعها JavaScript في صفحة ويب.',
             'Name three things JavaScript does on a web page.',
             'فكّر في الأزرار والنماذج والرسوم.',
             'Think about buttons, forms and animations.'),
            ('افتح Console في المتصفح واطبع 2 + 2 واسمك بـ console.log.',
             'Open the browser console and log 2 + 2 and your name with console.log.',
             'اضغط F12 ثم تبويب Console.',
             'Press F12 then open the Console tab.'),
        ],
        'شرح جافا سكريبت JavaScript للمبتدئين بالعربي مقدمة',
    ),
    L(
        'prog_js_02', ('أساسيات JavaScript', 'JavaScript basics'),
        'المتغيرات let / const / var', 'Variables let / const / var',
        'let لمتغير تتغير قيمته، وconst لقيمة لا تتغير، وvar قديم يُفضَّل تجنبه. المتغيرات المعرّفة بـ let أو const محصورة داخل الكتلة التي كُتبت فيها (block scope).',
        'let is for a value that changes, const is for a value that never changes, and var is legacy and best avoided. Variables declared with let or const are limited to the block where they are written.',
        'const name = "Ali";\nlet score = 10;\nscore = score + 5;\nconsole.log(name, score);',
        Q(
            'متى نستخدم const؟',
            'When should we use const?',
            ['لقيمة لا تتغير بعد تعريفها', 'لقيمة تتغير كل سطر', 'لتعريف الدوال فقط', 'عندما لا نعرف نوع القيمة'],
            ['For a value that never changes after it is defined', 'For a value that changes on every line', 'Only for defining functions', 'When the type is unknown'],
            0,
            'const تحمي القيمة من إعادة التعيين بالخطأ، وlet لما يتغير.',
            'const prevents accidental reassignment; use let for values that change.',
        ),
        [
            ('اشرح الفرق بين let وconst ولماذا نتجنب var.',
             'Explain the difference between let and const and why avoid var.',
             'اذكر إعادة التعيين ونطاق الكتلة.',
             'Mention reassignment and block scope.'),
            ('أنشئ متغيرين أحدهما const والآخر let، ثم اطبع قيمهما.',
             'Create one const and one let variable, then log both values.',
             'حاول تغيير قيمة const ولاحظ الخطأ في الكونسول.',
             'Try reassigning the const and read the error in the console.'),
        ],
        'المتغيرات let const var في جافا سكريبت شرح بالعربي',
    ),
    L(
        'prog_js_03', ('أساسيات JavaScript', 'JavaScript basics'),
        'أنواع البيانات', 'Data types',
        'الأنواع الأساسية: string وnumber وboolean وnull وundefined وobject وarray. المشغّل typeof يعطي نوع القيمة، وNaN تظهر عند عملية حسابية غير صالحة.',
        'Core types: string, number, boolean, null, undefined, object and array. typeof returns the type of a value, and NaN appears after an invalid numeric operation.',
        'const name = "Ali";\nconst age = 15;\nconst ok = true;\nconsole.log(typeof name, typeof age, typeof ok);\nconsole.log(typeof null);',
        Q(
            'ماذا يعطي typeof null في JavaScript؟',
            'What does typeof null return in JavaScript?',
            ['"object" وهي حالة معروفة في اللغة', '"null"', '"undefined"', '"boolean"'],
            ['"object", a well-known quirk in the language', '"null"', '"undefined"', '"boolean"'],
            0,
            'typeof null يعطي "object" وهذه حالة قديمة معروفة في JavaScript.',
            'typeof null returns "object"; this is a long-standing JavaScript quirk.',
        ),
        [
            ('عدّد أنواع البيانات في JavaScript مع مثال لكل نوع.',
             'List the JavaScript data types with an example of each.',
             'اكتب مثالاً قصيراً لكل نوع.',
             'Write one short example per type.'),
            ('أنشئ خمسة متغيرات من أنواع مختلفة واطبع typeof لكل واحد.',
             'Create five variables of different types and log typeof for each.',
             'استخدم console.log(typeof x) لكل متغير.',
             'Use console.log(typeof x) for each variable.'),
        ],
        'أنواع البيانات في جافا سكريبت JavaScript بالعربي',
    ),
    L(
        'prog_js_04', ('التحكم في مسار البرنامج', 'Control flow'),
        'الشروط (if / else / switch)', 'Conditions (if / else / switch)',
        'if (شرط) تنفّذ الكتلة عندما يكون الشرط صحيحاً، وelse عند الفشل، وelse if لشروط إضافية. switch تقارن قيمة واحدة بعدة حالات، وتحتاج break لإنهاء الحالة.',
        'if (condition) runs the block when the condition is true, else runs otherwise, and else if adds more conditions. switch compares one value against several cases and needs break to stop a case.',
        'const score = 75;\nif (score >= 90) {\n  console.log("A");\n} else if (score >= 75) {\n  console.log("B");\n} else {\n  console.log("C");\n}',
        Q(
            'ماذا يحدث في switch إذا نسينا break؟',
            'What happens in switch when break is missing?',
            ['يستمر التنفيذ في الحالات التالية (fall-through)', 'يتوقف البرنامج بخطأ', 'يعود للبداية', 'لا تعمل switch'],
            ['Execution falls through into the following cases', 'The program stops with an error', 'It restarts', 'switch does not run'],
            0,
            'بدون break يستمر التنفيذ من الحالة المطابقة إلى الحالات التالية.',
            'Without break, execution continues into the next cases.',
        ),
        [
            ('اذكر قيم falsy في JavaScript.',
             'Name the falsy values in JavaScript.',
             'كل ما ليس falsy فهو truthy.',
             'Anything not falsy is truthy.'),
            ('اكتب برنامجاً يصنّف درجة إلى A أو B أو C أو F باستخدام if/else.',
             'Write a program that grades a score A, B, C or F with if/else.',
             'ابدأ من أعلى درجة وتنازل بالشروط.',
             'Start from the highest score and go down.'),
        ],
        'الشروط if else switch في جافا سكريبت JavaScript بالعربي',
    ),
    L(
        'prog_js_05', ('التحكم في مسار البرنامج', 'Control flow'),
        'الحلقات (for / while / forEach)', 'Loops (for / while / forEach)',
        'for تناسب العدد المعلوم من التكرار، وwhile تستمر ما دام الشرط صحيحاً، وforEach تمر على عناصر المصفوفة، وfor...of تمر على القيم مباشرة.',
        'for fits a known number of repeats, while continues while the condition is true, forEach iterates over array items, and for...of iterates values directly.',
        'for (let i = 1; i <= 5; i++) {\n  console.log(i);\n}\n\n[10, 20, 30].forEach((n) => console.log(n));',
        Q(
            'ما الفرق بين for وforEach؟',
            'What is the difference between for and forEach?',
            ['for تسمح بالتحكم في العدادات وbreak، وforEach تمر على كل عناصر المصفوفة', 'لا فرق', 'forEach أسرع دائماً', 'for تعمل على النصوص فقط'],
            ['for gives counter control and break; forEach visits every array item', 'No difference', 'forEach is always faster', 'for only works on text'],
            0,
            'forEach تمر على كل العناصر ولا يمكن إيقافها بـ break.',
            'forEach visits all items and cannot be stopped with break.',
        ),
        [
            ('متى تختار for ومتى تختار forEach؟',
             'When do you choose for and when forEach?',
             'فكّر في الحاجة إلى break أو العداد.',
             'Think about needing break or the counter.'),
            ('اطبع الأعداد من 1 إلى 10 بطريقتين: for وforEach على مصفوفة.',
             'Print 1 to 10 twice: with for and with forEach over an array.',
             'أنشئ المصفوفة أولاً ثم استدعِ forEach.',
             'Build the array first, then call forEach.'),
        ],
        'الحلقات for while في جافا سكريبت JavaScript بالعربي',
    ),
    L(
        'prog_js_06', ('تنظيم الكود', 'Code organization'),
        'الدوال (Functions / Arrow)', 'Functions and arrow functions',
        'الدالة التقليدية function add(a, b) { return a + b; }، والاختصار const add = (a, b) => a + b؛ وكلتاهما تعيد قيمة. الدوال في JavaScript تُعامل كقيم ويمكن تمريرها كوسيط.',
        'A classic function is function add(a, b) { return a + b; }, and the shorthand is const add = (a, b) => a + b. Both return a value, and functions are values that can be passed around.',
        'function add(a, b) {\n  return a + b;\n}\nconst double = (n) => n * 2;\nconsole.log(add(2, 3), double(4));',
        Q(
            'كيف نكتب دالة سهمية ترجع مربع الرقم؟',
            'How do we write an arrow function that returns the square of a number?',
            ['const square = (n) => n * n;', 'function square = n * n;', 'const square => (n) { n * n };', 'arrow square(n) { return n; }'],
            ['const square = (n) => n * n;', 'function square = n * n;', 'const square => (n) { n * n };', 'arrow square(n) { return n; }'],
            0,
            'الصيغة const name = (params) => expression تعيد ناتج التعبير تلقائياً.',
            'const name = (params) => expression returns the expression automatically.',
        ),
        [
            ('اذكر فرقين بين function العادية وarrow function.',
             'Give two differences between a classic function and an arrow function.',
             'فكّر في الاختصار وفي this.',
             'Think about brevity and about this.'),
            ('اكتب دالة isEven(n) ترجع boolean، ثم استخدمها مع filter.',
             'Write isEven(n) returning a boolean, then use it with filter.',
             'const isEven = (n) => n % 2 === 0;',
             'const isEven = (n) => n % 2 === 0;'),
        ],
        'الدوال Functions و Arrow في جافا سكريبت بالعربي',
    ),
    L(
        'prog_js_07', ('هياكل البيانات', 'Data structures'),
        'المصفوفات (Arrays)', 'Arrays',
        'المصفوفة تحفظ عدة قيم: const arr = [1, 2, 3]. الفهرسة من 0، وpush وpop تضيف وتحذف من النهاية. map تحوّل كل عنصر، وfilter تصفي العناصر، وreduce تجمعها في قيمة واحدة.',
        'An array stores several values: const arr = [1, 2, 3]. Indexing starts at 0, push and pop add or remove at the end. map transforms each item, filter keeps matching items, and reduce folds them into one value.',
        'const nums = [1, 2, 3, 4, 5];\nconst doubled = nums.map((n) => n * 2);\nconst evens = nums.filter((n) => n % 2 === 0);\nconst total = nums.reduce((sum, n) => sum + n, 0);\nconsole.log(doubled, evens, total);',
        Q(
            'ماذا يفعل arr.map((x) => x * 2)؟',
            'What does arr.map((x) => x * 2) do?',
            ['يرجع مصفوفة جديدة بكل عنصر مضروب في 2', 'يعدّل المصفوفة الأصلية فقط', 'يحذف العناصر الفردية', 'يجمع العناصر'],
            ['Returns a new array with every item doubled', 'Only changes the original array', 'Removes odd items', 'Sums the items'],
            0,
            'map ترجع مصفوفة جديدة بنفس الطول بعد تحويل كل عنصر.',
            'map returns a new array of the same length after transforming each item.',
        ),
        [
            ('اشرح الفرق بين map وfilter وreduce.',
             'Explain the difference between map, filter and reduce.',
             'map تحوّل، filter تصفي، reduce تجمع.',
             'map transforms, filter selects, reduce accumulates.'),
            ('من مصفوفة أعداد، اطبع الأعداد الزوجية ومجموعها.',
             'From an array of numbers, print the even ones and their sum.',
             'استخدم filter ثم reduce.',
             'Use filter then reduce.'),
        ],
        'المصفوفات Arrays في جافا سكريبت JavaScript بالعربي',
    ),
    L(
        'prog_js_08', ('هياكل البيانات', 'Data structures'),
        'الكائنات (Objects)', 'Objects',
        'الكائن يجمع خصائص في مكان واحد: { name: "Ali", age: 15 }. الوصول يكون obj.name أو obj["name"]، والإضافة obj.grade = 9. Object.keys وvalues وentries تفكك الكائن.',
        'An object groups properties: { name: "Ali", age: 15 }. Access is obj.name or obj["name"], and adding is obj.grade = 9. Object.keys, values and entries break it down.',
        'const student = { name: "Ali", age: 15 };\nstudent.grade = 9;\nconsole.log(Object.keys(student));\nconsole.log(student.name, student.grade);',
        Q(
            'كيف نضيف خاصية جديدة لكائن student؟',
            'How do we add a new property to the student object?',
            ['student.grade = 9;', 'student.push(9);', 'student += grade;', 'add(student, grade);'],
            ['student.grade = 9;', 'student.push(9);', 'student += grade;', 'add(student, grade);'],
            0,
            'إضافة خاصية تكون بكتابة student.property = value.',
            'Adding a property is student.property = value.',
        ),
        [
            ('متى تستخدم object ومتى تستخدم array؟',
             'When do you use an object and when an array?',
             'object للخصائص المسمّاة، array لقائمة متسلسلة.',
             'Objects for named properties, arrays for ordered lists.'),
            ('أنشئ كائن طالب فيه الاسم والعمر والصف واطبعه بـ console.log.',
             'Create a student object with name, age and grade and log it.',
             'اجمع الخصائص داخل أقواس معقوفة.',
             'Group the properties inside curly braces.'),
        ],
        'الكائنات Objects في جافا سكريبت JavaScript بالعربي',
    ),
    L(
        'prog_js_09', ('الويب', 'The web'),
        'DOM: التفاعل مع الصفحة', 'DOM: interacting with the page',
        'DOM هو تمثيل الصفحة داخل JavaScript. نختار العنصر بـ document.getElementById أو querySelector، ونغيّر النص بـ textContent ونضيف حدثاً بـ addEventListener.',
        'The DOM is the page as JavaScript sees it. Select an element with document.getElementById or querySelector, change text with textContent, and attach events with addEventListener.',
        'const btn = document.querySelector("#btn");\nbtn.addEventListener("click", () => {\n  btn.textContent = "تم النقر";\n});',
        Q(
            'ما الفرق بين getElementById وquerySelector؟',
            'What is the difference between getElementById and querySelector?',
            ['getElementById يأخذ id فقط، وquerySelector يقبل أي محدد CSS', 'لا فرق', 'querySelector أقدم', 'getElementById يقبل أي محدد'],
            ['getElementById takes only an id; querySelector accepts any CSS selector', 'No difference', 'querySelector is older', 'getElementById accepts any selector'],
            0,
            'querySelector أعم: يقبل #id أو .class أو أي محدد CSS.',
            'querySelector is more general: it accepts #id, .class or any CSS selector.',
        ),
        [
            ('اشرح ما هو DOM بكلماتك.',
             'Explain the DOM in your own words.',
             'فكّر في شجرة عناصر الصفحة.',
             'Think of a tree of page elements.'),
            ('أنشئ زراً يغيّر لون خلفية الصفحة عند النقر باستخدام addEventListener.',
             'Create a button that changes the page background on click with addEventListener.',
             'استخدم document.body.style.background.',
             'Use document.body.style.background.'),
        ],
        'التحكم في الصفحة DOM في جافا سكريبت JavaScript بالعربي',
    ),
    L(
        'prog_js_10', ('الويب', 'The web'),
        'الأحداث (Events) + مشروع', 'Events + mini project',
        'الأحداث مثل click وinput وsubmit وkeydown تبدأ رد الفعل على تصرف المستخدم. event.target هو العنصر الذي وقع عليه الحدث، وpreventDefault تمنع السلوك الافتراضي مثل إعادة تحميل النموذج.',
        'Events such as click, input, submit and keydown start a reaction to the user. event.target is the element that fired the event, and preventDefault stops default behaviour such as form reload.',
        'const form = document.querySelector("form");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log("تم الإرسال");\n});',
        Q(
            'لماذا نستخدم preventDefault في النموذج؟',
            'Why use preventDefault on a form?',
            ['لمنع إعادة تحميل الصفحة عند الإرسال', 'لحذف النموذج', 'لإخفاء الحقول', 'لإرسال البيانات تلقائياً'],
            ['To stop the page from reloading on submit', 'To delete the form', 'To hide the fields', 'To send the data automatically'],
            0,
            'السلوك الافتراضي للنموذج هو إعادة تحميل الصفحة، وpreventDefault توقفه.',
            'The default form behaviour reloads the page; preventDefault stops it.',
        ),
        [
            ('اذكر ثلاثة أنواع أحداث واستخدام كل واحد.',
             'Name three event types and what each is used for.',
             'click وinput وsubmit أمثلة جيدة.',
             'click, input and submit are good examples.'),
            ('مشروع: قائمة مهام تستطيع إضافة مهمة وحذفها بدون إعادة تحميل الصفحة.',
             'Project: a todo list that adds and removes a task without reloading the page.',
             'ابدأ بنموذج submit ثم أنشئ عنصراً جديداً بـ createElement.',
             'Start with a form submit, then create a new element with createElement.'),
        ],
        'الأحداث Events في جافا سكريبت JavaScript بالعربي مشروع',
    ),
]

# ============================================================
# HTML & CSS
# ============================================================
hc = [
    L(
        'prog_hc_01', ('HTML', 'HTML'),
        'هيكل صفحة HTML', 'HTML page structure',
        'كل صفحة HTML تبدأ بـ <!DOCTYPE html> ثم عنصر html الذي يحتوي head وbody. عنصر head يحمل عنوان الصفحة والبيانات الوصفية، وbody يحمل المحتوى المرئي.',
        'Every HTML page starts with <!DOCTYPE html> then the html element containing head and body. head holds the title and metadata, and body holds the visible content.',
        '<!DOCTYPE html>\n<html lang="ar" dir="rtl">\n  <head>\n    <meta charset="UTF-8" />\n    <title>صفحتي</title>\n  </head>\n  <body>\n    <h1>أهلاً</h1>\n  </body>\n</html>',
        Q(
            'أين نضع عنوان الصفحة title؟',
            'Where does the page title go?',
            ['داخل head', 'داخل body', 'داخل html مباشرة', 'في نهاية الملف'],
            ['Inside head', 'Inside body', 'Directly inside html', 'At the end of the file'],
            0,
            'عنصر title يوضع داخل head مع البيانات الوصفية.',
            'title belongs inside head together with the metadata.',
        ),
        [
            ('اذكر وظيفة كل من head وbody في صفحة HTML.',
             'Describe the role of head and body in an HTML page.',
             'head للبيانات، body للمحتوى المرئي.',
             'head for metadata, body for visible content.'),
            ('أنشئ صفحة HTML كاملة بعنوان "صفحتي" وعنوان رئيسي بداخلها.',
             'Create a full HTML page titled "My page" with one main heading inside.',
             'لا تنسَ charset و dir="rtl" للعربية.',
             'Do not forget charset and dir="rtl" for Arabic.'),
        ],
        'هيكل صفحة HTML شرح بالعربي للمبتدئين',
    ),
    L(
        'prog_hc_02', ('HTML', 'HTML'),
        'العناوين والفقرات', 'Headings and paragraphs',
        'العناوين من h1 إلى h6، وh1 هو الأهم ويُستخدم مرة واحدة غالباً. الفقرة تكون بعنصر p، والسطر الجديد بـ br، والتأكيد بـ strong للعريض وem للمائل.',
        'Headings run from h1 to h6, where h1 is the most important and usually appears once. Paragraphs use p, line breaks use br, and emphasis uses strong for bold and em for italic.',
        '<h1>فهمني</h1>\n<h2>قسم البرمجة</h2>\n<p>هذه فقرة تشرح <strong>أهمية</strong> التنظيم.</p>',
        Q(
            'متى نستخدم h1؟',
            'When should h1 be used?',
            ['للعنان الرئيسي للصفحة، مرة واحدة عادة', 'لكل فقرة', 'لكل صورة', 'للنصوص الصغيرة'],
            ['For the page main heading, usually once', 'For every paragraph', 'For every image', 'For small text'],
            0,
            'h1 هو العنوان الرئيسي، وأغلب الصفحات تحتوي واحداً فقط.',
            'h1 is the main heading, and most pages have a single one.',
        ),
        [
            ('رتّب العناصر h1 إلى h6 حسب الأهمية واذكر استخدام كل واحد.',
             'Order h1 to h6 by importance and describe each use.',
             'h1 الأكبر والأهم.',
             'h1 is the largest and most important.'),
            ('أنشئ صفحة فيها h1 وh2 وh3 وفقرة واحدة على الأقل.',
             'Create a page with h1, h2, h3 and at least one paragraph.',
             'اتبع التسلسل بدون تخطي مستوى.',
             'Keep the order without skipping a level.'),
        ],
        'العناوين والفقرات في HTML شرح بالعربي',
    ),
    L(
        'prog_hc_03', ('HTML', 'HTML'),
        'الروابط والصور', 'Links and images',
        'الرابط يُكتب بـ <a href="url">نص</a>، والصورة بـ <img src="path" alt="وصف">. الخاصية alt ضرورية للوصول ولمن لا تظهر له الصورة، وtarget="_blank" تفتح الرابط في تبويب جديد.',
        'A link is <a href="url">text</a> and an image is <img src="path" alt="description">. The alt attribute is required for accessibility, and target="_blank" opens a link in a new tab.',
        '<a href="https://scratch.mit.edu" target="_blank" rel="noreferrer">Scratch</a>\n<img src="logo.png" alt="شعار فهمني" width="120" />',
        Q(
            'لماذا نكتب alt في الصورة؟',
            'Why do we write alt on an image?',
            ['لوصف الصورة لقارئ الشاشة وعند فشل تحميلها', 'لتكبير الصورة', 'لتغيير لونها', 'لا فائدة منه'],
            ['To describe the image for screen readers and when it fails to load', 'To enlarge the image', 'To change its colour', 'It has no use'],
            0,
            'alt يوصف الصورة لقارئات الشاشة ويظهر عند فشل التحميل.',
            'alt describes the image for screen readers and appears if loading fails.',
        ),
        [
            ('ما الفرق بين الرابط النصي والصورة من ناحية الوصول؟',
             'How do links and images differ for accessibility?',
             'تذكّر alt والنص الواضح للرابط.',
             'Remember alt and clear link text.'),
            ('أنشئ صفحة فيها رابط خارجي وصورة مع alt مناسب.',
             'Create a page with an external link and an image with proper alt.',
             'اجعل نص الرابط واضحاً لا "اضغط هنا".',
             'Make the link text clear, not "click here".'),
        ],
        'الروابط والصور في HTML شرح بالعربي',
    ),
    L(
        'prog_hc_04', ('HTML', 'HTML'),
        'القوائم والجداول', 'Lists and tables',
        'القوائم: ul للعناصر غير المرقمة وol للمرقمة، وكل عنصر داخل li. الجداول تُبنى بـ table ثم tr للصف وth لعنوان الخلية وtd لخلية البيانات.',
        'Lists: ul for unordered items and ol for ordered ones, each item inside li. Tables use table, tr for a row, th for a header cell and td for a data cell.',
        '<ul>\n  <li>Python</li>\n  <li>JavaScript</li>\n</ul>\n<table>\n  <tr><th>الاسم</th><th>العمر</th></tr>\n  <tr><td>Ali</td><td>15</td></tr>\n</table>',
        Q(
            'ما الفرق بين ul وol؟',
            'What is the difference between ul and ol?',
            ['ul قائمة غير مرقمة وol مرقمة', 'ul للجداول وol للصور', 'لا فرق بينهما', 'ol لا تحتاج li'],
            ['ul is unordered and ol is ordered', 'ul is for tables and ol for images', 'There is no difference', 'ol does not need li'],
            0,
            'ol ترقّم العناصر تلقائياً، أما ul فتضع نقاطاً.',
            'ol numbers the items automatically; ul shows bullets.',
        ),
        [
            ('اذكر متى تستخدم ol ومتى تستخدم ul بمثالين.',
             'Give two examples of when to use ol and ul.',
             'خطوات متتابعة = ol، عناصر بلا ترتيب = ul.',
             'Steps in order = ol, unordered items = ul.'),
            ('أنشئ قائمة مهام وجدولاً بسيطاً لاسمين وعمرين.',
             'Create a todo list and a small table with two names and ages.',
             'استخدم th لصف العناوين.',
             'Use th for the header row.'),
        ],
        'القوائم والجداول في HTML شرح بالعربي',
    ),
    L(
        'prog_hc_05', ('HTML', 'HTML'),
        'النماذج (Forms)', 'Forms',
        'النموذج يُبنى بـ form ويحتوي input بأنواعه (text, email, password, number) وtextarea وselect وbutton. عنصر label يربط النص بالحقل وهو مهم للوصول، وname هو اسم الحقل عند الإرسال.',
        'A form uses form with inputs of various types (text, email, password, number), plus textarea, select and button. A label ties text to a field and matters for accessibility, and name identifies the field on submit.',
        '<form>\n  <label for="name">الاسم</label>\n  <input id="name" name="name" type="text" required />\n  <label for="mail">البريد</label>\n  <input id="mail" name="email" type="email" />\n  <button type="submit">إرسال</button>\n</form>',
        Q(
            'لماذا نستخدم label مع الحقول؟',
            'Why pair a label with an input?',
            ['ليرتبط النص بالحقل ويسهل استخدامه بقارئ الشاشة', 'لتكبير الحقل', 'لإخفاء الحقل', 'لا سبب مهم'],
            ['So the text is tied to the field and screen readers can use it', 'To enlarge the field', 'To hide the field', 'There is no real reason'],
            0,
            'label مرتبط بالحقل عبر for/id ويحسّن الوصول والنقر.',
            'label is linked through for/id and improves access and clicking.',
        ),
        [
            ('اذكر ثلاثة أنواع من input واستخدام كل نوع.',
             'Name three input types and what each is used for.',
             'text وemail وpassword أمثلة مناسبة.',
             'text, email and password are good examples.'),
            ('أنشئ نموذجاً فيه الاسم والبريد وزر إرسال مع label لكل حقل.',
             'Create a form with name, email and a submit button, each with a label.',
             'اربط for بالـ id.',
             'Link for to the matching id.'),
        ],
        'النماذج Forms في HTML شرح بالعربي',
    ),
    L(
        'prog_hc_06', ('CSS', 'CSS'),
        'مقدمة CSS', 'Introduction to CSS',
        'CSS تنسّق صفحات HTML. ثلاث طرق للإضافة: inline داخل العنصر، وinternal داخل style في head، وexternal في ملف .css منفصل وهو الأفضل. القاعدة selector { property: value; }.',
        'CSS styles HTML pages. It can be added inline on the element, internally in a style block inside head, or externally in a .css file, which is the best option. A rule is selector { property: value; }.',
        '/* ملف styles.css */\nbody {\n  font-family: Cairo, sans-serif;\n  background: #f8fafc;\n}\nh1 {\n  color: #6d28d9;\n}',
        Q(
            'ما أفضل طريقة لإضافة CSS في مشروع؟',
            'Which way of adding CSS is best for a project?',
            ['ملف خارجي .css مرتبط بالصفحة', 'inline في كل عنصر', 'داخل body', 'لا توجد طريقة أفضل'],
            ['An external .css file linked to the page', 'Inline on each element', 'Inside body', 'No option is better'],
            0,
            'الملف الخارجي يجعل التنسيق مشتركاً وسهل الصيانة.',
            'An external file shares styling and is easy to maintain.',
        ),
        [
            ('اذكر الطرق الثلاث لإضافة CSS وميزة كل طريقة.',
             'List the three ways to add CSS and one advantage of each.',
             'inline سريع، external منظم.',
             'Inline is quick, external is organized.'),
            ('أنشئ صفحة مع ملف CSS خارجي يغيّر لون الخلفية والخط.',
             'Create a page with an external CSS file that changes the background and font.',
             'استخدم link rel="stylesheet".',
             'Use link rel="stylesheet".'),
        ],
        'مقدمة CSS شرح بالعربي للمبتدئين',
    ),
    L(
        'prog_hc_07', ('CSS', 'CSS'),
        'الألوان والخطوط', 'Colors and fonts',
        'الخصائص الأساسية: color للنص وbackground-color للخلفية وfont-family وfont-size وfont-weight. الألوان تُكتب hex مثل #6d28d9 أو rgb(109, 40, 217) أو بالاسم.',
        'Core properties: color for text, background-color for background, plus font-family, font-size and font-weight. Colours can be hex such as #6d28d9, rgb(109, 40, 217) or a name.',
        'h1 {\n  color: #6d28d9;\n  font-size: 28px;\n  font-weight: 700;\n}\np {\n  color: rgb(51, 65, 85);\n  font-family: Cairo, sans-serif;\n}',
        Q(
            'ما الفرق بين hex وrgb؟',
            'What is the difference between hex and rgb?',
            ['كلاهما يحدد اللون بصيغة مختلفة: #6d28d9 وrgb(109,40,217)', 'hex للنص وrgb للخلفية فقط', 'rgb لا يعمل في المتصفح', 'hex للأبيض فقط'],
            ['Both define a colour in a different notation: #6d28d9 and rgb(109,40,217)', 'hex for text and rgb for background only', 'rgb does not work in browsers', 'hex is only for white'],
            0,
            'الصيغتان تمثلان نفس اللون، والاختيار مسألة تفضيل.',
            'Both notations describe the same colour; the choice is a preference.',
        ),
        [
            ('اذكر ثلاث وحدات أو صيغ لتحديد الألوان في CSS.',
             'Name three ways to write colours in CSS.',
             'hex وrgb والاسم.',
             'hex, rgb and colour names.'),
            ('أنشئ صفحة بخط عربي مخصص ولونين متناسقين.',
             'Create a page with a custom Arabic font and two matching colours.',
             'استخدم Google Fonts مع font-family.',
             'Use Google Fonts together with font-family.'),
        ],
        'الألوان والخطوط في CSS شرح بالعربي',
    ),
    L(
        'prog_hc_08', ('CSS', 'CSS'),
        'Box Model', 'The box model',
        'كل عنصر في CSS صندوق من أربع طبقات: content ثم padding ثم border ثم margin. الخاصية box-sizing: border-box تجعل العرض يشمل الحشو والحدود، وهذا يسهّل الحساب.',
        'Every CSS element is a box with four layers: content, padding, border, margin. box-sizing: border-box makes the width include padding and border, which simplifies sizing.',
        '.card {\n  box-sizing: border-box;\n  width: 240px;\n  padding: 16px;\n  border: 1px solid #e2e8f0;\n  margin: 12px;\n}',
        Q(
            'ما وظيفة margin؟',
            'What does margin do?',
            ['المسافة خارج العنصر بينه وبين ما حوله', 'المسافة داخل العنصر حول المحتوى', 'سماكة الحد', 'لون الخلفية'],
            ['The space outside the element towards its neighbours', 'The space inside the element around content', 'The border thickness', 'The background colour'],
            0,
            'margin خارجي وpadding داخلي.',
            'margin is outside and padding is inside.',
        ),
        [
            ('اشرح الفرق بين padding وmargin وborder.',
             'Explain the difference between padding, margin and border.',
             'ارسم الصندوق على ورقة.',
             'Sketch the box on paper.'),
            ('أنشئ بطاقة فيها padding وborder وmargin واضحة.',
             'Create a card with clear padding, border and margin.',
             'أضف box-sizing: border-box.',
             'Add box-sizing: border-box.'),
        ],
        'Box Model في CSS شرح بالعربي',
    ),
    L(
        'prog_hc_09', ('CSS', 'CSS'),
        'Flexbox', 'Flexbox',
        'display: flex يحوّل العنصر إلى حاوية مرنة. justify-content يوزّع العناصر على المحور الأساسي، وalign-items على المحور المتعامد، وflex-direction يحدد الاتجاه، وgap يضبط المسافات.',
        'display: flex turns an element into a flexible container. justify-content distributes items on the main axis, align-items on the cross axis, flex-direction sets the direction and gap controls spacing.',
        '.nav {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 12px;\n}',
        Q(
            'ما وظيفة justify-content في Flexbox؟',
            'What does justify-content do in Flexbox?',
            ['توزّع العناصر على المحور الأساسي', 'تحدد لون العناصر', 'تغيّر حجم الخط', 'تحذف المسافات'],
            ['Distributes items along the main axis', 'Sets item colours', 'Changes the font size', 'Removes spacing'],
            0,
            'justify-content تعمل على المحور الأساسي، وalign-items على المتعامد.',
            'justify-content works on the main axis, align-items on the cross axis.',
        ),
        [
            ('اذكر ثلاث خصائص من Flexbox ووظيفة كل واحدة.',
             'Name three Flexbox properties and what each does.',
             'justify-content وalign-items وgap.',
             'justify-content, align-items and gap.'),
            ('أنشئ شريط تنقل أفقياً بـ Flexbox فيه ثلاث روابط.',
             'Create a horizontal navbar with Flexbox containing three links.',
             'استخدم display: flex مع gap.',
             'Use display: flex with gap.'),
        ],
        'Flexbox في CSS شرح بالعربي',
    ),
    L(
        'prog_hc_10', ('مشروع', 'Project'),
        'مشروع: صفحة شخصية', 'Project: personal page',
        'نجمع HTML وCSS في صفحة شخصية فيها رأس (header) وقسم تعريفي ومهارات ووسيلة تواصل. نستخدم Flexbox للتخطيط وألواناً متناسقة، ثم ننشر الصفحة على GitHub Pages.',
        'We combine HTML and CSS in a personal page with a header, an about section, skills and contact. We use Flexbox for layout and a consistent palette, then publish the page with GitHub Pages.',
        '<header class="hero">\n  <h1>أحمد</h1>\n  <p>طالب ومبرمج مبتدئ</p>\n</header>\n<section id="skills">\n  <h2>مهاراتي</h2>\n  <ul><li>Python</li><li>HTML</li></ul>\n</section>',
        Q(
            'اذكر أربعة أقسام مناسبة للصفحة الشخصية.',
            'Name four suitable sections of a personal page.',
            ['رأس، تعريف، مهارات، تواصل', 'رأس، صور، ألعاب، إعلانات', 'جداول فقط', 'لا حاجة لأقسام'],
            ['Header, about, skills, contact', 'Header, images, games, ads', 'Tables only', 'No sections needed'],
            0,
            'التقسيم الواضح يساعد الزائر ويحسّن بنية الصفحة.',
            'Clear sections help visitors and improve page structure.',
        ),
        [
            ('ارسم مخطط صفحتك على الورق قبل كتابة الكود.',
             'Sketch your page layout on paper before writing code.',
             'حدد الأقسام والألوان.',
             'Decide the sections and colours.'),
            ('أنشئ صفحتك الشخصية بـ HTML وCSS وانشرها على GitHub Pages.',
             'Build your personal page with HTML and CSS and publish it on GitHub Pages.',
             'ارفع الملفات في مستودع وفعّل Pages من الإعدادات.',
             'Push the files to a repo and enable Pages in settings.'),
        ],
        'مشروع صفحة شخصية HTML CSS شرح بالعربي',
    ),
]

# ============================================================
# Scratch
# ============================================================
sc = [
    L(
        'prog_sc_01', ('أساسيات Scratch', 'Scratch basics'),
        'ما هو Scratch؟', 'What is Scratch?',
        'Scratch بيئة برمجة مرئية من MIT تعتمد على الكتل (blocks) بدل كتابة الكود، وهي مناسبة للأطفال من 8 سنوات. بها نصنع قصصاً وألعاباً ورسوماً متحركة، والموقع scratch.mit.edu مجاني.',
        'Scratch is a visual programming environment from MIT that uses blocks instead of typed code, designed for children aged 8 and up. You build stories, games and animations, and scratch.mit.edu is free.',
        'عند النقر على العلم الأخضر:\n  قل "أهلاً" لمدة 2 ثانية',
        Q(
            'لماذا يعد Scratch مناسباً للمبتدئين؟',
            'Why is Scratch good for beginners?',
            ['لأنه يستخدم كتل جاهزة بدل كتابة الكود', 'لأنه يحتاج خبرة في الرياضيات', 'لأنه يعمل بدون حاسوب', 'لأنه باللغة الإنجليزية فقط'],
            ['Because it uses ready-made blocks instead of typing code', 'Because it needs advanced maths', 'Because it works without a computer', 'Because it is English only'],
            0,
            'الكتل الجاهزة تلغي أخطاء الكتابة وتوضيح بنية البرنامج.',
            'Ready blocks remove typing errors and make program structure clear.',
        ),
        [
            ('اذكر ثلاثة أشياء يمكن صنعها بـ Scratch.',
             'Name three things you can build with Scratch.',
             'قصة، لعبة، رسم متحرك.',
             'A story, a game, an animation.'),
            ('أنشئ حساباً على scratch.mit.edu واستكشف مشروعين جاهزين.',
             'Create an account on scratch.mit.edu and explore two shared projects.',
             'اطّلع على قسم Explore.',
             'Browse the Explore section.'),
        ],
        'ما هو Scratch شرح بالعربي للمبتدئين',
    ),
    L(
        'prog_sc_02', ('أساسيات Scratch', 'Scratch basics'),
        'واجهة Scratch', 'The Scratch interface',
        'الواجهة أربعة أجزاء: Stage (المسرح) حيث تظهر النتيجة، وSprites (الشخصيات)، وBlocks palette (مكتبة الكتل)، وScripts area (منطقة تركيب الكتل).',
        'The interface has four parts: the Stage where the result appears, the Sprites, the Blocks palette and the Scripts area where blocks are assembled.',
        'افتح المشروع الجديد:\n  Stage يسار ← النتيجة\n  Sprites أسفل ← الشخصيات\n  Blocks يمين ← الكتل\n  Scripts وسط ← التركيب',
        Q(
            'أين نضع كتل الأوامر لتشكيل البرنامج؟',
            'Where do we place command blocks to form the program?',
            ['في منطقة Scripts', 'في مكتبة الكتل', 'على المسرح', 'في قائمة الملفات'],
            ['In the Scripts area', 'In the Blocks palette', 'On the Stage', 'In the File menu'],
            0,
            'نحن نسحب الكتل من المكتبة إلى منطقة Scripts لتركيبها.',
            'We drag blocks from the palette into the Scripts area.',
        ),
        [
            ('اذكر أسماء الأجزاء الأربعة في واجهة Scratch ووظيفة كل جزء.',
             'Name the four parts of the Scratch interface and each role.',
             'Stage, Sprites, Blocks, Scripts.',
             'Stage, Sprites, Blocks, Scripts.'),
            ('جرّب كتلة say وحدد أين تظهر النتيجة.',
             'Try the say block and note where the result appears.',
             'النتيجة تظهر على المسرح.',
             'The result shows on the Stage.'),
        ],
        'واجهة Scratch شرح الأجزاء بالعربي',
    ),
    L(
        'prog_sc_03', ('الكتل', 'Blocks'),
        'الحركة (Motion)', 'Motion',
        'كتل الحركة: move 10 steps للتحرك للأمام، turn 15 degrees للدوران، go to x:0 y:0 للانتقال لنقطة محددة، وglide للانتقال بسلاسة. المسرح إحداثياته x أفقياً وy عمودياً والمركز 0,0.',
        'Motion blocks: move 10 steps to move forward, turn 15 degrees to rotate, go to x:0 y:0 to jump to a point, and glide to move smoothly. The stage uses x horizontally and y vertically with 0,0 at the centre.',
        'عند النقر على العلم الأخضر:\n  اذهب إلى x:0 y:0\n  كرر 4 مرات:\n    تحرك 100 خطوة\n    استدر 90 درجة',
        Q(
            'ماذا تعني قيمتا x وy على المسرح؟',
            'What do x and y mean on the stage?',
            ['x أفقية وy عمودية والمركز 0,0', 'x عمودية وy أفقية', 'كلتاهما للطول', 'لا معنى لهما'],
            ['x is horizontal, y is vertical, centre is 0,0', 'x is vertical and y horizontal', 'Both are length', 'They mean nothing'],
            0,
            'المركز 0,0، والقيم الموجبة لليمين والأعلى.',
            'The centre is 0,0; positive values go right and up.',
        ),
        [
            ('اشرح ما تفعله move وturn وgo to.',
             'Explain what move, turn and go to do.',
             'تنقل، تدوير، انتقال لنقطة.',
             'Move, rotate, jump to a point.'),
            ('اجعل الشخصية ترسم مربعاً بحركة 100 خطوة واستدارة 90 درجة أربع مرات.',
             'Make the sprite trace a square with 100 steps and 90 degree turns, four times.',
             'استخدم كتلة التكرار repeat 4.',
             'Use the repeat 4 block.'),
        ],
        'كتل الحركة Motion في Scratch شرح بالعربي',
    ),
    L(
        'prog_sc_04', ('الكتل', 'Blocks'),
        'المظهر (Looks)', 'Looks',
        'كتل المظهر تغيّر شكل الشخصية: say للحديث، وthink للتفكير، وchange size لتغيير الحجم، وchange color effect لتغيير اللون، وswitch costume لتغيير المظهر، وshow/hide للإظهار والإخفاء.',
        'Looks blocks change how the sprite appears: say to talk, think to show a thought, change size, change color effect, switch costume, and show/hide.',
        'عند النقر على العلم الأخضر:\n  قل "مرحباً" لمدة 2 ثانية\n  غيّر تأثير اللون بـ 25\n  غيّر الحجم بـ 20',
        Q(
            'ما الفرق بين say وthink؟',
            'What is the difference between say and think?',
            ['say تظهر فقاعة كلام وthink فقاعة تفكير', 'لا فرق', 'think للصوت فقط', 'say تخفي الشخصية'],
            ['say shows a speech bubble and think shows a thought bubble', 'No difference', 'think is for sound only', 'say hides the sprite'],
            0,
            'الاثنان يعرضان نصاً لكن بشكل فقاعة مختلف.',
            'Both show text but with a different bubble style.',
        ),
        [
            ('اذكر أربع كتل من فئة Looks ووظيفة كل واحدة.',
             'Name four Looks blocks and what each does.',
             'say, think, size, costume.',
             'say, think, size, costume.'),
            ('اجعل الشخصية تتحدث وتغيّر لونها وحجمها في تسلسل واحد.',
             'Make the sprite talk and change colour and size in one sequence.',
             'رتّب الكتل من الأعلى للأسفل.',
             'Order the blocks from top to bottom.'),
        ],
        'كتل المظهر Looks في Scratch شرح بالعربي',
    ),
    L(
        'prog_sc_05', ('الكتل', 'Blocks'),
        'الصوت (Sound)', 'Sound',
        'كتل الصوت: play sound لتشغيل صوت، وchange volume لضبط مستوى الصوت، وplay note لترديد نغمة. يمكن استيراد أصوات جاهزة أو تسجيل صوتك من تبويب Sounds.',
        'Sound blocks: play sound, change volume and play note. You can import ready sounds or record your own voice from the Sounds tab.',
        'عند النقر على الشخصية:\n  شغّل صوت Pop\n  غيّر مستوى الصوت بـ -10',
        Q(
            'من أين نضيف صوتاً جديداً للشخصية؟',
            'Where do we add a new sound to a sprite?',
            ['من تبويب Sounds ثم اختيار أو تسجيل صوت', 'من تبويب Costumes', 'من قائمة File', 'لا يمكن إضافة صوت'],
            ['From the Sounds tab by choosing or recording one', 'From the Costumes tab', 'From the File menu', 'Sounds cannot be added'],
            0,
            'تبويب Sounds يحتوي المكتبة والتسجيل.',
            'The Sounds tab holds the library and the recorder.',
        ),
        [
            ('اذكر ثلاث كتل صوتية واستخدام كل واحدة.',
             'Name three sound blocks and their use.',
             'play sound, volume, note.',
             'play sound, volume, note.'),
            ('أضف صوتاً يُشغَّل عند النقر على الشخصية.',
             'Add a sound that plays when the sprite is clicked.',
             'ابدأ بـ when this sprite clicked.',
             'Start with when this sprite clicked.'),
        ],
        'كتل الصوت Sound في Scratch شرح بالعربي',
    ),
    L(
        'prog_sc_06', ('الكتل', 'Blocks'),
        'الأحداث (Events)', 'Events',
        'الأحداث تبدأ تشغيل البرنامج: when green flag clicked للبداية، وwhen this sprite clicked عند النقر على الشخصية، وwhen key pressed عند الضغط على مفتاح، وbroadcast لإرسال رسالة بين الشخصيات.',
        'Events start the program: when green flag clicked, when this sprite clicked, when key pressed and broadcast to send a message between sprites.',
        'عند النقر على العلم الأخضر:\n  بثّ الرسالة "ابدأ"\n\nعند تلقي "ابدأ":\n  قل "انطلقنا!"',
        Q(
            'ما وظيفة broadcast؟',
            'What does broadcast do?',
            ['يرسل رسالة تشغّل سكربتات الشخصيات الأخرى', 'يشغّل الموسيقى', 'يحذف الشخصية', 'يوقف المشروع'],
            ['It sends a message that starts scripts in other sprites', 'It plays music', 'It deletes the sprite', 'It stops the project'],
            0,
            'broadcast يربط سكربتات عدة شخصيات بحدث واحد.',
            'broadcast links scripts across sprites to one event.',
        ),
        [
            ('اذكر ثلاث كتل من فئة Events ومتى تُستخدم.',
             'Name three Events blocks and when they are used.',
             'العلم، النقر، الرسالة.',
             'Flag, click, message.'),
            ('اجعل الشخصية تتحدث عند النقر على العلم الأخضر.',
             'Make the sprite speak when the green flag is clicked.',
             'استخدم when green flag clicked ثم say.',
             'Use when green flag clicked then say.'),
        ],
        'كتل الأحداث Events في Scratch شرح بالعربي',
    ),
    L(
        'prog_sc_07', ('الكتل', 'Blocks'),
        'التحكم (Control)', 'Control',
        'كتل التحكم: wait للتوقف لحظات، وrepeat لتكرار عدد محدد، وforever للتكرار الدائم، وif then وif then else لاتخاذ القرار. الحلقات هي أساس الحركة المتكررة في الألعاب.',
        'Control blocks: wait to pause, repeat to loop a fixed number of times, forever to loop endlessly, and if then / if then else for decisions. Loops are the base of repeated motion in games.',
        'عند النقر على العلم الأخضر:\n  كرر 4 مرات:\n    تحرك 50 خطوة\n    انتظر 0.5 ثانية\n    استدر 90 درجة',
        Q(
            'ما الفرق بين repeat وforever؟',
            'What is the difference between repeat and forever?',
            ['repeat بعدد محدد وforever بلا نهاية', 'لا فرق', 'forever تنفّذ مرة واحدة', 'repeat للصوت فقط'],
            ['repeat runs a fixed number of times, forever never stops', 'No difference', 'forever runs once', 'repeat is only for sound'],
            0,
            'repeat 10 تنتهي بعد عشر مرات، وforever تستمر حتى إيقاف المشروع.',
            'repeat 10 finishes after ten rounds; forever continues until stopped.',
        ),
        [
            ('اذكر ثلاث كتل تحكم ووظيفة كل واحدة.',
             'Name three control blocks and what each does.',
             'wait, repeat, if then.',
             'wait, repeat, if then.'),
            ('اجعل الشخصية تكرر حركة أربع مرات مع انتظار بين كل حركة.',
             'Make the sprite repeat a motion four times with a wait between rounds.',
             'ضع wait داخل repeat.',
             'Put wait inside repeat.'),
        ],
        'كتل التحكم Control في Scratch شرح بالعربي',
    ),
    L(
        'prog_sc_08', ('مشروع', 'Project'),
        'مشروع: لعبة بسيطة', 'Project: simple game',
        'نصنع لعبة "التقط التفاحة": التفاحة تنزل من أعلى المسرح، والسلة تتحرك بالأسهم، والمتغير score يزيد عند اللمس، وتنتهي الجولة عند وصول التفاحة للأسفل.',
        'We build "catch the apple": the apple falls from the top, the basket moves with the arrow keys, the score variable increases on touch, and the round ends when the apple reaches the bottom.',
        'عند النقر على العلم الأخضر:\n  اجعل score = 0\n  forever:\n    غيّر y للتفاحة بـ -5\n    إذا لامست السلة:\n      غيّر score بـ 1\n      اذهب إلى أعلى المسرح',
        Q(
            'اذكر ثلاث كتل ضرورية لبناء اللعبة.',
            'Name three blocks needed to build the game.',
            ['forever وif لمس و المتغير score', 'say وthink فقط', 'switch costume فقط', 'لا نحتاج أي كتلة'],
            ['forever, if touching, and the score variable', 'say and think only', 'switch costume only', 'No blocks are needed'],
            0,
            'التكرار والشرط والمتغير هي أساس اللعبة.',
            'Looping, a condition and a variable are the core of the game.',
        ),
        [
            ('اكتب خطوات اللعبة بالترتيب قبل تنفيذها.',
             'Write the game steps in order before building it.',
             'ابدأ من العلم الأخضر ثم التكرار.',
             'Start at the green flag then the loop.'),
            ('أنشئ لعبة "التقط التفاحة" وارفعها على Scratch.',
             'Build the catch-the-apple game and share it on Scratch.',
             'استخدم متغير score وأضف شرط اللمس.',
             'Use a score variable and add the touching condition.'),
        ],
        'عمل لعبة بسيطة في Scratch شرح بالعربي',
    ),
]

courses = [
    ('python', 'Python', 'Python', 'python', 'https://docs.python.org/3/tutorial/', py),
    ('javascript', 'JavaScript', 'JavaScript', 'javascript', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript', js),
    ('html_css', 'HTML & CSS', 'HTML & CSS', 'html_css', 'https://developer.mozilla.org/en-US/docs/Learn_web_development', hc),
    ('scratch', 'Scratch', 'Scratch', 'scratch', 'https://scratch.mit.edu/', sc),
]


def esc(value):
    return json.dumps(value, ensure_ascii=False)


lines = []
lines.append('// منهج قسم البرمجة (Python / JavaScript / HTML & CSS / Scratch).')
lines.append('// يُعاد توليده بالأمر: python scripts/generateProgramming.py')
lines.append("import type { CurriculumLesson } from '../types/fahhemny';")
lines.append('')
lines.append('export interface ProgrammingCourse {')
lines.append('  id: string;')
lines.append('  nameAr: string;')
lines.append('  nameEn: string;')
lines.append('  lessons: CurriculumLesson[];')
lines.append('}')
lines.append('')

all_lessons = []
course_rows = []
for cid, name_ar, name_en, lang, docs, lessons in courses:
    ids = []
    for item in lessons:
        lid = item['id']
        ids.append(lid)
        hw_blocks = []
        for p_ar, p_en, h_ar, h_en in item['homework']:
            hw_blocks.append(
                '      {\n'
                f'        promptAr: {esc(p_ar)},\n'
                f'        promptEn: {esc(p_en)},\n'
                f'        hintAr: {esc(h_ar)},\n'
                f'        hintEn: {esc(h_en)},\n'
                '      },'
            )
        quiz = item['quiz']
        lesson_ts = (
            '  {\n'
            f"    id: {esc(lid)},\n"
            f"    academicYear: '{ACADEMIC_YEAR}',\n"
            "    stage: 'primary',\n"
            "    grade: 0,\n"
            "    track: 'both',\n"
            "    term: 1,\n"
            "    subject: 'programming',\n"
            f"    unitTitleAr: {esc(item['unitAr'])},\n"
            f"    unitTitleEn: {esc(item['unitEn'])},\n"
            f"    titleAr: {esc(item['titleAr'])},\n"
            f"    titleEn: {esc(item['titleEn'])},\n"
            f"    overviewAr: {esc('درس برمجة: ' + item['titleAr'] + ' — ' + item['unitAr'])},\n"
            f"    overviewEn: {esc('Programming lesson: ' + item['titleEn'] + ' — ' + item['unitEn'])},\n"
            f"    objectivesAr: [{esc('فهم ' + item['titleAr'])}, {esc('التطبيق العملي لـ ' + item['titleAr'])}],\n"
            f"    objectivesEn: [{esc('Understand ' + item['titleEn'])}, {esc('Practise ' + item['titleEn'] + ' hands-on')}],\n"
            '    sections: [\n'
            '      {\n'
            "        id: 's1',\n"
            f"        titleAr: {esc(item['titleAr'])},\n"
            f"        titleEn: {esc(item['titleEn'])},\n"
            f"        explanationAr: {esc(item['explAr'])},\n"
            f"        explanationEn: {esc(item['explEn'])},\n"
            f"        exampleAr: {esc(item['code'])},\n"
            f"        exampleEn: {esc(item['code'])},\n"
            '      },\n'
            '    ],\n'
            '    vocabulary: [],\n'
            '    workedExamples: [],\n'
            '    homeworkQuestions: [\n'
            + '\n'.join(hw_blocks) + '\n'
            '    ],\n'
            '    quizBank: [\n'
            '      {\n'
            f"        id: {esc(lid + '_q1')},\n"
            '        setIndex: 1,\n'
            "        type: 'mcq',\n"
            f"        topicAr: {esc(item['titleAr'])},\n"
            f"        topicEn: {esc(item['titleEn'])},\n"
            "        sectionId: 's1',\n"
            f"        questionAr: {esc(quiz['questionAr'])},\n"
            f"        questionEn: {esc(quiz['questionEn'])},\n"
            f"        optionsAr: {esc(quiz['optionsAr'])},\n"
            f"        optionsEn: {esc(quiz['optionsEn'])},\n"
            f"        correctIndex: {quiz['correct']},\n"
            f"        explanationAr: {esc(quiz['explAr'])},\n"
            f"        explanationEn: {esc(quiz['explEn'])},\n"
            '      },\n'
            '    ],\n'
            f"    videoLanguage: {esc(lang)},\n"
            f"    videoQuery: {esc(item['videoQuery'])},\n"
            f"    sourceTitle: {esc('منهج قسم البرمجة — ' + name_ar)},\n"
            f"    sourceUrl: {esc(docs)},\n"
            "    verificationStatus: 'verified',\n"
            '  },'
        )
        all_lessons.append(lesson_ts)
    course_rows.append((cid, name_ar, name_en, ids))

lines.append('export const PROGRAMMING_COURSE_META: { id: string; nameAr: string; nameEn: string; lessonIds: string[] }[] = [')
for cid, name_ar, name_en, ids in course_rows:
    lines.append(f'  {{ id: {esc(cid)}, nameAr: {esc(name_ar)}, nameEn: {esc(name_en)}, lessonIds: {json.dumps(ids)} }},')
lines.append('];')
lines.append('')
lines.append('export const PROGRAMMING_CURRICULUM_LESSONS: CurriculumLesson[] = [')
lines.extend(all_lessons)
lines.append('];')
lines.append('')

with open(OUT, 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines))
print('Wrote', len(all_lessons), 'programming lessons')
