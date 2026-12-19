/* ------------------------------------------------------------------
   كل النصوص والصور والكابشنز في الملف ده بس.
   عدّل هنا من غير ما تلمس باقي الكود.
   ------------------------------------------------------------------ */
window.BB = window.BB || {};

BB.content = {
  name: 'بسبوسه',
  nameEn: 'Basbousa',

  hero: {
    sub: 'نتمنالك سعادة مالهاش آخر ولحظات حلوة كتير جاية',
    open: 'افتح الهدية'
  },

  /* المشهد 2: أول ذكرى */
  firstMemory: {
    title: 'أول ذكرى',
    photo: {
      src: 'assets/images/childhood/basbousa-2012.jpg',
      w: 832, h: 1268,
      alt: 'بسبوسه وهي صغيرة بتبتسم وقاعدة على الأرض',
      caption: 'بسبوسه  ١٥ / ٩ / ٢٠١٢'          // التاريخ مكتوب على الصورة نفسها
    },
    next: 'افتح الألبوم'
  },

  /* المشهد 3: الألبوم. كل عنصر = صفحة. ضيف صفحات جديدة بنفس الشكل.
     layout: big | tilt | tilt2 | tall | wide | duo | collage | now */
  album: {
    title: 'ألبوم بسبوسه',
    cover: 'ذكرياتنا',
    photos: {
      girl:     { src: 'assets/images/childhood/basbousa-2012.jpg',  w: 832,  h: 1268, alt: 'بسبوسه وهي صغيرة بتبتسم',                       caption: '١٥ / ٩ / ٢٠١٢' },
      siblings: { src: 'assets/images/childhood/siblings-2013.jpg',  w: 1100, h: 1485, alt: 'بسبوسه وأخوها واقفين جنب بعض وهما صغيرين',       caption: 'احنا الاتنين زمان' },
      brick:    { src: 'assets/images/childhood/siblings-brick.jpg', w: 1080, h: 1092, alt: 'بسبوسه وأخوها صغيرين قدام حيطة طوب',             caption: 'احنا زمان' },
      three:    { src: 'assets/images/recent/three-of-us.jpg',       w: 1200, h: 675,  alt: 'سيلفي لأخوها مع بسبوسه وبنت تانية قدام باب حديد', caption: 'احنا التلاتة' },
      now:      { src: 'assets/images/childhood/together-now.jpg',   w: 720,  h: 1280, alt: 'بسبوسه وأخوها سيلفي في البيت',                   caption: 'واحنا دلوقتي' },
      cafe:     { src: 'assets/images/recent/cafe-green.jpg',        w: 675,  h: 1200, alt: 'بسبوسه وأخوها قاعدين في كافيه حيطته خضرا',       caption: 'احنا الاتنين' },
      drinks:   { src: 'assets/images/recent/drinks-selfie.jpg',     w: 674,  h: 1200, alt: 'سيلفي لبسبوسه وأخوها ومعاهم مشروبات',            caption: 'احنا الاتنين' },
      mirror:   { src: 'assets/images/recent/mirror-selfie.jpg',     w: 675,  h: 1200, alt: 'بسبوسه وأخوها سيلفي في المراية بالليل',          caption: 'احنا الاتنين' }
    },
    pages: [
      { layout: 'big',     photos: ['girl'] },
      { layout: 'tilt',    photos: ['siblings'] },
      { layout: 'tilt2',   photos: ['brick'] },
      { layout: 'wide',    photos: ['three'] },
      { layout: 'now',     photos: ['now'] },
      { layout: 'duo',     photos: ['cafe', 'drinks'] },
      { layout: 'tall',    photos: ['mirror'] },
      { layout: 'collage', photos: ['siblings', 'cafe', 'girl'], title: 'ذكرياتنا' }
    ],
    next: 'كمّل للجواب'
  },

  /* المشهد 4: الجواب */
  letter: {
    hint: 'دوس على الختم',
    lines: [
      'عيد ميلاد اختي اغلى ما لينا في البيت',
      'كل سنة وانتي طيبة يا بسبوسه',
      'البيت من غيرك ملوش طعم ولا ضحكة',
      'ربنا يخليكي لينا ويفرحك دايما ويحقق كل اللي في بالك',
      'فاكرة صورنا وانتي صغيرة كنتي بتضحكي ازاي وكبرنا واحنا لسه نفس الحب',
      'انتي سندي وصاحبتي وحتة من قلبي',
      'ربنا يجعل سنتك الجاية احلى سنة ويكتبلك كل خير وتفضلي جنبي طول العمر'
    ],
    signature: 'أخوكي',
    next: 'كمّل للفيديو'
  },

  /* المشهد 5: التلفزيون */
  tv: {
    title: 'ذكريات متصورة',
    clips: [
      { src: 'assets/video/tv.mp4',   poster: 'assets/video/tv-thumb.jpg',   label: 'الفيديو الأول' },
      { src: 'assets/video/tv-2.mp4', poster: 'assets/video/tv-2-thumb.jpg', label: 'الفيديو التاني' },
      { src: 'assets/video/tv-3.mp4', poster: 'assets/video/tv-3-thumb.jpg', label: 'الفيديو التالت' }
    ],
    next: 'كمّل للتورتة'
  },

  /* المشهد 6: التورتة */
  cake: {
    wishEn: 'Make a Wish, Basbousa',
    wishAr: 'اتمني أمنية يا بسبوسه',
    blow: 'انفخ الشمع',
    relight: 'ولّع الشمع تاني',
    done: 'كل سنة وانتي طيبة يا بسبوسه',
    doneSub: 'أمنيتك في ايد ربنا وفي قلوبنا كلنا',
    next: 'كمّل للختام'
  },

  /* المشهد 7: الختام */
  finale: {
    title: 'عيد ميلاد اختي اغلى ما لينا في البيت',
    lines: ['كل سنة وانتي طيبة يا بسبوسه', 'انتي سندي وصاحبتي وحتة من قلبي'],
    signature: 'أخوكي',
    replay: 'شوف الهدية من الأول'
  }
};
