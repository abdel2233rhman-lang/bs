# تقرير الاختبارات (اتنفذت فعلًا)

**النتيجة: 95 من 95 اختبار نجحوا** على النسخة النهائية من الكود، بمتصفح Chromium headless (Playwright 1.63، Chrome 159) على سيرفر محلي `python -m http.server`.

للإعادة: `tests/run_tests.py` (التعليمات في README). اللقطات اللي اتراجعت بالعين اتعملت من نفس الاختبارات.

## اللي اتختبر

- الباسورد `boosy` و`1111` وكلمات غلط (`wrong` و`BOOSY1` و`111` و`١١١٢` وفاضي) ورسالة الخطأ بنصها.
- قفل الموقع: قبل الدخول `#main` مخفي ومفيش ولا صورة/فيديو/أغنية/Three.js اتطلبت من السيرفر.
- العد التنازلي: القيم، تحديث كل ثانية، التاريخ `01 / 01 / 2027`، العبارة، ساعة مصر.
- التوقيت: الهدف = 31/12/2026 22:00 UTC = 1/1/2027 00:00 بتوقيت القاهرة (اتأكد بـ Intl)؛ ساعة جهاز غلط (بعد الموعد أو قبله بشهور) مع Date header صح من السيرفر ← الموقع بيمشي بوقت السيرفر؛ سيرفر مش متاح ← بيرجع لساعة الجهاز من غير أخطاء.
- لحظة الصفر: الأرقام بتقف عند 00 وبعدها تظهر شاشة الفتح (قصاصات/قلوب/نجوم، الظرف بيتفتح، النص بالحرف، الزر) والزر بيبدأ الموقع الأصلي.
- وضع المطور: `1111` بيفتح فورًا، العلامة وزر Exit Preview، مفيش حاجة بتتخزن، الموعد مبيتغيرش، Exit بيرجع لشاشة الدخول والهدية مقفولة، وبعدها `boosy` بيرجع للعداد.
- مرور كامل على الهدية الأصلية (ديسكتوب وموبايل): 7 مشاهد، الكتابة والعصافير، الذكرى الأولى، الألبوم (تقليب كل الصفحات)، الجواب وختم الشمع، التلفزيون (3 فيديوهات: المصدر + تحميل metadata ومدتهم 23.9 / 47.4 / 20.6 ثانية، وتشغيل الفيديو الأول فعليًا والوقت بيتقدم)، التورتة (WebGL شغال، نفخ الشمع، رسالة، كونفيتي)، الختام، وإعادة التشغيل.
- مقاسات: 360×640، 390×844، 768×1024، 1024×768، 1366×768، 1920×1080، 667×375 (موبايل بالعرض): مفيش Scroll أفقي والشاشات جوه الإطار. شاشة الفتح على 390 و768 و1366 برضه.
- `prefers-reduced-motion`: الوصول لشاشة الفتح والزر شغال.
- مفيش أخطاء JavaScript ولا طلبات فاشلة (غير خطوط Google اللي مش متاحة في بيئة الاختبار).
- SHA-256 المكتوب بـ JS بيطلع نفس نتيجة Node crypto على 10 نصوص (حالات الـ padding والعربي).

## اللي **ماتختبرش** (ولازم تجربيه بنفسك)

- النشر الفعلي على GitHub Pages: مزامنة الوقت من `Date` header الحقيقي هناك اتحاكت بـ route في الاختبار، مش اتجربت على السيرفر الحقيقي.
- أجهزة حقيقية: iPhone/Safari وAndroid. الموبايل اتجرب بمحاكاة مقاس ولمس في Chromium بس. ولا Firefox ولا WebKit.
- الصوت اللي بيتسمع فعليًا (الأغنية والفيديوهات): الاختبار بيتأكد إن العنصر بيشتغل، مش إنك بتسمعي صوت.
- انتقال الفيديوهات ورا بعض عند نهاية كل فيديو (كود أصلي ماتغيرش): السيرفر المحلي ما بيدعمش Range فمقدرتش أقفز لنهاية الفيديو، فمش مجرّب.
- الأغنية: ما لمستهاش (الملف مطابق للأصلي بالبايت). ماقدرتش أتحقق إن آخر ثانيتين اتقصّوا بالفعل في الملف الحالي (مدته 48.98 ثانية). لو لسه محتاجة القص، قوليلي.
- خطوط Google (Pinyon Script / Amiri / Playpen) ما اتحملتش في بيئة الاختبار (مفيش إنترنت) فاللقطات بخطوط بديلة؛ على النت هتظهر عادي زي الأصلي.
- اتأكدت بالعين من لقطات: الباسورد، الخطأ، العداد، الفتح (موبايل وديسكتوب)، وبعض المقاسات. مش كل لقطة في كل مقاس اتراجعت يدويًا.
- الحماية الفعلية: القفل شكلي (شوف README).

## تفاصيل كل اختبار

| # | الاختبار | النتيجة |
|---|---|---|
| 1 | sha256 JS == Node crypto (10 strings, padding edge cases, Arabic) | ✅ |
| 2 | target instant == 2026-12-31T22:00:00Z (Jan 1 2027 00:00 Cairo, UTC+2) | ✅ |
| 3 | Intl confirms target = 01/01/2027, 00:00 in Africa/Cairo | ✅ |
| 4 | gate visible on first load, stage=password | ✅ |
| 5 | html.locked present and #main display:none | ✅ |
| 6 | title phrase 'في مفاجأة مستنياكي ❤️' shown | ✅ |
| 7 | sealed envelope + input + 'دخول' button exist | ✅ |
| 8 | NO gift media (images/videos/song/three.js) requested before unlock | ✅ |
| 9 | wrong password 'wrong' -> friendly message, stays locked | ✅ |
| 10 | wrong password 'BOOSY1' -> friendly message, stays locked | ✅ |
| 11 | wrong password '111' -> friendly message, stays locked | ✅ |
| 12 | wrong password '١١١٢' -> friendly message, stays locked | ✅ |
| 13 | empty submit -> same friendly message | ✅ |
| 14 | 'boosy' -> countdown stage, gift still locked | ✅ |
| 15 | countdown values correct (11d 23h 09/10m) | ✅ |
| 16 | shows 01 / 01 / 2027 + tagline + Days/Hours/Minutes/Seconds | ✅ |
| 17 | seconds tick every second | ✅ |
| 18 | Egypt clock shown (Cairo time = UTC+2) | ✅ |
| 19 | device clock wrong (Jan 5 2027) but server says Dec 19 -> uses server: still counting down | ✅ |
| 20 | device clock early but server past target -> goes straight to reveal | ✅ |
| 21 | server unreachable -> falls back to device clock (no crash) | ✅ |
| 22 | 6s before target: countdown shows 00:00:00:0x | ✅ |
| 23 | hits zero -> automatically moves to reveal (numbers froze at 00 first) | ✅ |
| 24 | confetti particles active at reveal | ✅ |
| 25 | reveal text exact | ✅ |
| 26 | envelope opened (class is-open) + big button 'افتحي الهدية' visible & enabled | ✅ |
| 27 | gift still locked before pressing the button | ✅ |
| 28 | click 'افتحي الهدية' -> html.locked removed, #main visible, dev flag off | ✅ |
| 29 | no Developer Preview badge for normal visitor | ✅ |
| 30 | original hero scene starts (loader gone, 'ready' class) | ✅ |
| 31 | hero texts from content.js intact | ✅ |
| 32 | no JS/console errors across 'boosy' full flow | ✅ |
| 33 | '1111' bypasses countdown immediately -> gift visible | ✅ |
| 34 | 'Developer Preview' badge + 'Exit Preview' visible | ✅ |
| 35 | BB.dev === true | ✅ |
| 36 | dev mode stores nothing about unlocking (no flag in local/sessionStorage/cookies) | ✅ |
| 37 | real unlock date untouched | ✅ |
| 38 | Exit Preview -> back to password screen, gift locked again, badge gone | ✅ |
| 39 | after exiting preview, 'boosy' still shows countdown (preview didn't open the real gift) | ✅ |
| 40 | no JS/console errors in dev flow | ✅ |
| 41 | [mobile_360 360x640] gate: no horizontal scroll, panels inside viewport | ✅ |
| 42 | [mobile_390 390x844] gate: no horizontal scroll, panels inside viewport | ✅ |
| 43 | [tablet_768 768x1024] gate: no horizontal scroll, panels inside viewport | ✅ |
| 44 | [tablet_land_1024 1024x768] gate: no horizontal scroll, panels inside viewport | ✅ |
| 45 | [desktop_1366 1366x768] gate: no horizontal scroll, panels inside viewport | ✅ |
| 46 | [desktop_1920 1920x1080] gate: no horizontal scroll, panels inside viewport | ✅ |
| 47 | [phone_landscape 667x375] gate: no horizontal scroll, panels inside viewport | ✅ |
| 48 | [mobile_390] reveal screen: no horizontal scroll | ✅ |
| 49 | [tablet_768] reveal screen: no horizontal scroll | ✅ |
| 50 | [desktop_1366] reveal screen: no horizontal scroll | ✅ |
| 51 | prefers-reduced-motion: reveal reached and button usable quickly | ✅ |
| 52 | [gift/desktop] 7 scenes present | ✅ |
| 53 | [gift/desktop] handwritten hero lines + birds exist | ✅ |
| 54 | [gift/desktop] 'افتح الهدية' scrolls to scene 2 (first memory) | ✅ |
| 55 | [gift/desktop] song element wired (audio.js) and playing after click | ✅ |
| 56 | [gift/desktop] first memory polaroid image loaded with caption | ✅ |
| 57 | [gift/desktop] 'افتح الألبوم' -> scene 3 | ✅ |
| 58 | [gift/desktop] album page-turn x8 works without error | ✅ |
| 59 | [gift/desktop] no broken <img> in the DOM so far | ✅ |
| 60 | [gift/desktop] album -> letter scene | ✅ |
| 61 | [gift/desktop] envelope opens (wax seal) and letter shows | ✅ |
| 62 | [gift/desktop] letter -> TV scene | ✅ |
| 63 | [gift/desktop] TV has 3 video channels | ✅ |
| 64 | [gift/desktop] video 1 source set (tv.mp4), metadata loaded duration=23.9s | ✅ |
| 65 | [gift/desktop] video 2 source set (tv-2.mp4), metadata loaded duration=47.4s | ✅ |
| 66 | [gift/desktop] video 3 source set (tv-3.mp4), metadata loaded duration=20.6s | ✅ |
| 67 | [gift/desktop] TV -> cake scene | ✅ |
| 68 | [gift/desktop] cake scene ready (webgl=True, ready=True)  | ✅ |
| 69 | [gift/desktop] blow candles -> congratulation msg + confetti + next button | ✅ |
| 70 | [gift/desktop] -> finale scene with final message | ✅ |
| 71 | [gift/desktop] no horizontal scroll during the whole gift | ✅ |
| 72 | [gift/desktop] 'replay' returns to scene 1 and dev badge stays | ✅ |
| 73 | [gift/desktop] no JS errors during whole gift walk | ✅ |
| 74 | [gift/mobile] 7 scenes present | ✅ |
| 75 | [gift/mobile] handwritten hero lines + birds exist | ✅ |
| 76 | [gift/mobile] 'افتح الهدية' scrolls to scene 2 (first memory) | ✅ |
| 77 | [gift/mobile] song element wired (audio.js) and playing after click | ✅ |
| 78 | [gift/mobile] first memory polaroid image loaded with caption | ✅ |
| 79 | [gift/mobile] 'افتح الألبوم' -> scene 3 | ✅ |
| 80 | [gift/mobile] album page-turn x8 works without error | ✅ |
| 81 | [gift/mobile] no broken <img> in the DOM so far | ✅ |
| 82 | [gift/mobile] album -> letter scene | ✅ |
| 83 | [gift/mobile] envelope opens (wax seal) and letter shows | ✅ |
| 84 | [gift/mobile] letter -> TV scene | ✅ |
| 85 | [gift/mobile] TV has 3 video channels | ✅ |
| 86 | [gift/mobile] video 1 source set (tv.mp4), metadata loaded duration=23.9s | ✅ |
| 87 | [gift/mobile] video 2 source set (tv-2.mp4), metadata loaded duration=47.4s | ✅ |
| 88 | [gift/mobile] video 3 source set (tv-3.mp4), metadata loaded duration=20.6s | ✅ |
| 89 | [gift/mobile] TV -> cake scene | ✅ |
| 90 | [gift/mobile] cake scene ready (webgl=True, ready=True)  | ✅ |
| 91 | [gift/mobile] blow candles -> congratulation msg + confetti + next button | ✅ |
| 92 | [gift/mobile] -> finale scene with final message | ✅ |
| 93 | [gift/mobile] no horizontal scroll during the whole gift | ✅ |
| 94 | [gift/mobile] 'replay' returns to scene 1 and dev badge stays | ✅ |
| 95 | [gift/mobile] no JS errors during whole gift walk | ✅ |
