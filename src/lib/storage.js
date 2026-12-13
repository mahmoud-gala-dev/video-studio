// Local persistence: settings, projects, and the built-in example project.

const SETTINGS_KEY = 'vs.settings.v1';
const PROJECTS_KEY = 'vs.projects.v1';
const ACTIVE_KEY = 'vs.active.v1';

export const DEFAULT_SETTINGS = {
  apiKey: '',
  lang: 'ar',
  theme: 'dark',
  freeOnly: true,
  stream: true,
  temperature: 0.8,
  maxTokens: 4000,
  videoTransport: 'responses', // responses | chat
  models: { script: '', prompt: '', storyboard: '', analysis: '', image: '' },
  fallbacks: [],
  onboardingDone: false,
};

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      models: { ...DEFAULT_SETTINGS.models, ...(parsed.models || {}) },
      fallbacks: Array.isArray(parsed.fallbacks) ? parsed.fallbacks : [],
    };
  } catch (e) {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    /* ignore quota */
  }
}

export function emptyBrief() {
  return {
    idea: '',
    platform: 'tiktok',
    duration: 30,
    aspect: '9:16',
    tone: 'cinematic',
    style: 'cinemat',
    style2: '',
    voLang: 'ar-eg',
    audience: '',
    music: '',
    notes: '',
  };
}

export function emptyProject(name) {
  const now = Date.now();
  return {
    id: uid('prj'),
    name: name || 'مشروع جديد',
    createdAt: now,
    updatedAt: now,
    brief: {
      idea: '',
      platform: 'tiktok',
      duration: 30,
      aspect: '9:16',
      tone: 'cinematic',
      style: 'cinema',
      voLang: 'ar-eg',
      audience: '',
      music: '',
      notes: '',
    },
    reference: { videoUrl: '', imageUrls: '', audioUrl: '', note: '', analysis: null, raw: '', analyzedAt: 0 },
    script: null,
    prompt: null,
    promptTarget: 'veo3',
    storyboard: null,
    stage: 'brief',
    log: [],
  };
}

export function loadProjects() {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

export function saveProjects(list) {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(list));
    return true;
  } catch (e) {
    return false;
  }
}

export function loadActiveId() {
  try {
    return localStorage.getItem(ACTIVE_KEY) || '';
  } catch (e) {
    return '';
  }
}

export function saveActiveId(id) {
  try {
    localStorage.setItem(ACTIVE_KEY, id);
  } catch (e) {
    /* ignore */
  }
}

/* ------------------------------------------------------------ demo project */

export function demoProject() {
  const now = Date.now();
  return {
    id: 'prj_demo',
    name: 'مثال: حكاية فنجان',
    demo: true,
    createdAt: now,
    updatedAt: now,
    brief: {
      idea: 'إعلان قصير لمحمصة قهوة مختصة في القاهرة: الفنجان الأول في الصباح يغيّر شكل اليوم.',
      platform: 'reels',
      duration: 30,
      aspect: '9:16',
      tone: 'cinematic',
      style: 'cinema',
      voLang: 'ar-eg',
      audience: 'شباب 22-35 في القاهرة والإسكندرية، بيحبوا القهوة المختصة',
      music: 'عود هادئ + إيقاع خفيف يبدأ عند الثانية 8',
      notes: 'بدون وجوه معروفة، بدون لوجو داخل الكادر، إضاءة طبيعية',
    },
    reference: {
      videoUrl: '',
      imageUrls: '',
      audioUrl: '',
      note: '',
      raw: '',
      analyzedAt: now,
      analysis: {
        summary:
          'مرجع إعلاني هادئ يعتمد على الكلوز-أب والحرارة: بخار، حبيبات، ضوء الفجر. القطع بطيء في البداية ثم يتسارع مع أول رشفة.',
        genre: 'إعلان منتج سينمائي قصير',
        pacing: 'حوالي 9 قطع في 30 ثانية، متوسط 3.3 ثانية للقطة، تسريع بعد الثانية 20',
        visual_style: 'واقعي دافئ، حبيبات فيلم خفيفة، عمق ميداني ضحل',
        palette: ['#0f0e0c', '#d9a05b', '#f3e7d3', '#7a3f1d'],
        camera_language: 'ماكرو للتفاصيل، كلوز-أب لليدين، بوش-إن بطيء على الفنجان',
        lighting: 'ضوء نافذة جانبي ناعم + بقعة شمس مباشرة على البخار',
        audio: 'بخار، احتكاك الحبيبات، عود منخفض، صمت لحظة قبل الرشفة',
        editing: 'ماتش-كت بين البخار والشمس، قطع على الحركة، نص قصير جدًا',
        what_to_reuse: ['بوش-إن بطيء على البخار', 'ماتش-كت على الحركة', 'لحظة صمت قبل الرشفة'],
        what_to_avoid: ['تكرار لوجو في كل لقطة', 'ألوان مشبعة زيادة', 'ستوك لقطات عامة'],
      },
    },
    script: {
      title: 'أول رشفة',
      logline: 'قهوة واحدة في الفجر تغيّر إيقاع يوم كامل.',
      hook: { text: 'قبل ما الشمس تطلع… حاجة واحدة بتفرق', why: 'وعد غامض + صورة فجر تخلق سؤالًا فوريًا' },
      format: 'vertical 9:16 hook-atmosphere-product-payoff',
      audience_fit: 'صورة الفجر والهدوء تناسب جمهور يبحث عن طقس صباحي وليس إعلانًا صارخًا',
      scenes: [
        {
          no: 1,
          start: 0,
          duration: 4,
          vo: 'قبل ما الشمس تطلع… في حاجة واحدة بتفرق.',
          on_screen: '٥:٤٠ ص',
          action: 'شقة هادئة قبل الفجر، ضوء أزرق خفيف من الشباك، ستارة تتحرك بهواء بسيط',
          b_roll: 'كلوز-أب على ساعة مطبخ قديمة',
          sfx: 'هواء خفيف + تكات ساعة',
          shot_type: 'wide',
          camera: 'slow push-in',
          transition: 'cut',
        },
        {
          no: 2,
          start: 4,
          duration: 5,
          vo: '',
          on_screen: '',
          action: 'يد تنزل بكيس حبوب القهوة على رخام بارد، ثم تفتحه وتخرج حبيبات بملعقة نحاسية',
          b_roll: 'ماكرو على الحبيبات وهي بتقع',
          sfx: 'احتكاك ورق + حبيبات',
          shot_type: 'macro',
          camera: 'static, shallow focus',
          transition: 'match cut',
        },
        {
          no: 3,
          start: 9,
          duration: 5,
          vo: 'حبة واحدة، تحميص مختلف، ومزاج اليوم كله بيتغير.',
          on_screen: '',
          action: 'ماء ساخن يلمس القهوة في فلتر، البخار يتصاعد في ضوء الشمس الأول',
          b_roll: 'قطرة تتجمع وتقع',
          sfx: 'ماء يغلي + بخار',
          shot_type: 'close-up',
          camera: 'slow push-in',
          transition: 'cut',
        },
        {
          no: 4,
          start: 14,
          duration: 6,
          vo: 'مش مجرد قهوة… ده أول قرار في اليوم.',
          on_screen: 'أول قرار',
          action: 'الفنجان يتحرك من الرخام إلى يد، البخار يتمايل أمام ضوء النافذة',
          b_roll: 'ظل الفنجان على الرخام',
          sfx: 'عود يدخل بهدوء',
          shot_type: 'medium close-up',
          camera: 'handheld follow',
          transition: 'whip pan',
        },
        {
          no: 5,
          start: 20,
          duration: 6,
          vo: 'لو بدأت صح… كل اللي بعدها يمشي صح.',
          on_screen: '',
          action: 'يد تحمل الفنجان قدام شباك مفتوح، شمس الصبح تدخل على الوجه من الجانب',
          b_roll: 'شارع فاضي تحت، أول عربية',
          sfx: 'إيقاع يتصاعد + أصوات شارع بعيدة',
          shot_type: 'close-up',
          camera: 'orbit',
          transition: 'fade',
        },
        {
          no: 6,
          start: 26,
          duration: 4,
          vo: 'اطلب المحمصة… وابدأ يومك صح.',
          on_screen: 'المحمصة · توصيل كل صبح',
          action: 'الفنجان على الطاولة جانب كيس القهوة، بخار خفيف، ضوء دافئ',
          b_roll: '',
          sfx: 'عود ينتهي بنغمة واحدة',
          shot_type: 'medium',
          camera: 'static',
          transition: 'fade out',
        },
      ],
      cta: 'اطلب من المحمصة قبل ١٠ مساءً، توصلك قبل الفجر.',
      notes: 'كل اللقطات طبيعية الإضاءة. ممنوع أي نص إنجليزي في الكادر. الفنجان نفسه هو البطل، مش الشخص.',
    },
    promptTarget: 'veo3',
    prompt: {
      master:
        'A quiet Cairo apartment at 5:40 AM, before sunrise, in warm, tactile photorealism: cold blue ambient light from a window turning amber as the sun rises. A single ceramic cup of specialty coffee is the hero of the film. Shallow depth of field, 50mm and 85mm macro lenses, natural window light with a hard sun spot catching steam, fine 35mm film grain, deep shadows, skin-warm highlights, muted browns and cream. Camera language: slow push-ins, macro detail, handheld follow, one orbit. The rhythm breathes: long, still openings that accelerate into the first sip. Nothing glossy, nothing staged, no on-screen text, no logos.',
      negative:
        'text, watermark, logo, subtitles, extra fingers, distorted hands, warped faces, flicker, jitter, morphing, oversaturation, plastic skin, low resolution, duplicate limbs, stock-footage look',
      spec: {
        subject: 'يد واحدة تحمل فنجان سيراميك فاتح، رخام أبيض بعروق رمادية، كيس قهوة ورقي بني',
        action: 'تحضير القهوة من الحبوب حتى أول رشفة في ضوء الفجر',
        setting: 'شقة في القاهرة، مطبخ صغير، شباك مفتوح على شارع فاضي، قبل الشروق',
        camera: 'push-in بطيء، ماكرو، هاند هيلد، أوربت واحد',
        lens: '50mm f/1.8 للقطات المتوسطة، 85mm ماكرو للتفاصيل',
        lighting: 'ضوء نافذة جانبي ناعم أزرق في البداية، ثم شمس مباشرة دافئة على البخار',
        grade: 'ظلال زرقاء باردة تتحول لدافئ كريمي، حبيبات 35مم خفيفة، تشبع منخفض',
        mood: 'هادئ، حميمي، واثق',
        style: 'واقعي سينمائي، إعلان منتج طبيعي بلا لمعان',
        motion: 'منخفض إلى متوسط، حركة كاميرا سلسة، بخار يتحرك ببطء',
        audio: 'بخار، احتكاك حبيبات، عود منخفض يتصاعد عند الثانية 20',
        aspect: '9:16',
        duration: '30',
      },
      shots: [
        {
          no: 1,
          duration: 4,
          prompt:
            'Empty Cairo apartment kitchen at 5:40 AM before sunrise, wide static frame, cold blue window light, a thin curtain breathing in a slow draft, an old wall clock in the corner. 50mm lens, deep shadow in the corners, faint film grain. Nothing moves except the curtain and dust in the air. Quiet, held, expectant.',
          negative: 'people, text, bright light, clutter',
          camera: 'wide, very slow push-in',
          lighting: 'cold blue ambient, single soft window source',
          transition: 'cut',
        },
        {
          no: 2,
          duration: 5,
          prompt:
            'Macro shot on cold grey-veined marble: a hand lowers a brown paper bag of roasted coffee beans, opens it, and lifts glossy dark beans with a small brass spoon. Beans fall and settle. Hard morning sun rakes across the marble, dust visible in the beam. 85mm macro, shallow focus, warm highlights against cool shadow.',
          negative: 'extra fingers, deformed hand, text on the bag',
          camera: 'macro, static, shallow focus',
          lighting: 'hard raking sun from the left, deep shadow',
          transition: 'match cut',
        },
        {
          no: 3,
          duration: 5,
          prompt:
            'Hot water meets ground coffee inside a paper filter; steam rises and catches the first amber sunlight from a window. Slow push-in on the bloom, tiny bubbles breaking. 85mm macro, backlit steam, dark kitchen behind, warm cream and brown palette, fine grain.',
          negative: 'text, watermark, splashing chaos, overexposed highlights',
          camera: 'close-up, slow push-in',
          lighting: 'backlit sun through steam',
          transition: 'cut',
        },
        {
          no: 4,
          duration: 6,
          prompt:
            'A light ceramic cup is lifted from the marble into a hand; steam drifts across the window light. Handheld follow from the marble up to chest height, background falling into soft blue shadow. 50mm lens, natural light, warm skin tones, calm confident movement, no face in frame.',
          negative: 'faces, text, logos, camera shake',
          camera: 'medium close-up, handheld follow',
          lighting: 'soft window light plus warm sun edge',
          transition: 'whip pan',
        },
        {
          no: 5,
          duration: 6,
          prompt:
            'Slow orbit around a hand holding the cup in front of an open window as morning sun enters from the side and lands on the wrist and the rim of the cup. Street below is empty except for one distant car. 50mm, warm amber key, cool blue fill, shallow focus on the steam, gentle parallax.',
          negative: 'text, logos, crowds, oversaturation',
          camera: 'close-up, slow orbit',
          lighting: 'warm side sun, cool fill',
          transition: 'fade',
        },
        {
          no: 6,
          duration: 4,
          prompt:
            'The cup rests on a wooden table beside the closed brown bag of beans, faint steam still rising, warm morning light across the frame, calm and resolved. Static medium shot, 50mm, soft falloff into shadow, cream and brown palette, no text, no logo.',
          negative: 'text, watermark, logo, hands',
          camera: 'medium, static',
          lighting: 'warm morning light, soft',
          transition: 'fade out',
        },
      ],
      notes:
        'Veo: استخدم negative prompt كما هو، ووصف الصوت في آخر كل برومبت. Sora: حوّل كل لقطة لسطر Action + Camera. Runway: اختصر لوصف واحد وقصّر المدة لـ5 ثواني كحد أقصى.',
    },
    storyboard: {
      style_bible:
        'واقعي دافئ بحبيبات 35مم، ظلال زرقاء تتحول لكريمي دافئ مع الشروق. عدسات 50مم و85مم ماكرو، عمق ميداني ضحل، إضاءة طبيعية فقط، بدون لمعان تجاري. الفنجان هو البطل: سيراميك فاتح على رخام أبيض بعروق رمادية.',
      palette: ['#0f0e0c', '#7a3f1d', '#d9a05b', '#f3e7d3'],
      shots: [
        {
          no: 1,
          duration: 4,
          framing: 'wide',
          move: 'push-in بطيء جدًا',
          action: 'مطبخ فاضي قبل الفجر، ضوء أزرق بارد، ستارة تتحرك بهواء خفيف',
          dialogue: 'قبل ما الشمس تطلع… في حاجة واحدة بتفرق.',
          sfx: 'هواء + تكات ساعة',
          transition: 'cut',
          keyframe_prompt:
            'Empty Cairo apartment kitchen at 5:40 AM before sunrise, wide composition, cold blue window light, thin curtain lifted by a draft, old wall clock on the wall, grey-veined marble counter empty, 50mm lens, deep shadows, fine 35mm film grain, muted blue palette, quiet and expectant, no people, no text, no watermark, no logo, 9:16',
          notes: 'بدون أي شخص في الكادر',
        },
        {
          no: 2,
          duration: 5,
          framing: 'macro',
          move: 'static',
          action: 'يد تفتح كيس القهوة وتطلع حبيبات بملعقة نحاسية على رخام بارد',
          dialogue: '',
          sfx: 'ورق + حبيبات',
          transition: 'match cut',
          keyframe_prompt:
            'Macro still frame on cold grey-veined white marble: a hand with rolled sleeve lifts glossy dark roasted coffee beans with a small brass spoon from an open plain brown paper bag, hard morning sun raking from the left, dust in the beam, 85mm macro, extremely shallow depth of field, warm highlights against cool shadow, fine grain, no text on the bag, no watermark, no logo, 9:16',
          notes: 'الملعقة نحاسية، الكيس بدون أي كتابة',
        },
        {
          no: 3,
          duration: 5,
          framing: 'close-up',
          move: 'push-in بطيء',
          action: 'ماء ساخن على القهوة في فلتر، بخار في ضوء الشمس',
          dialogue: 'حبة واحدة، تحميص مختلف، ومزاج اليوم كله بيتغير.',
          sfx: 'ماء + بخار',
          transition: 'cut',
          keyframe_prompt:
            'Close-up of hot water hitting ground coffee in a paper filter, thick steam backlit by the first amber sunrise through a kitchen window, tiny bubbles on the bloom, dark kitchen behind, 85mm macro, backlit steam, warm cream and deep brown palette, fine film grain, no text, no watermark, no logo, 9:16',
          notes: 'البخار لازم يبان في الإضاءة الخلفية',
        },
        {
          no: 4,
          duration: 6,
          framing: 'medium close-up',
          move: 'handheld follow',
          action: 'الفنجان يتشال من الرخام لإيد، البخار يتمايل قدام ضوء النافذة',
          dialogue: 'مش مجرد قهوة… ده أول قرار في اليوم.',
          sfx: 'عود يدخل',
          transition: 'whip pan',
          keyframe_prompt:
            'Medium close-up: a hand lifts a light ceramic cup of coffee from white marble, steam drifting across soft window light, no face in frame, background falling into blue shadow, 50mm lens, natural light, warm skin tones, shallow focus, calm confident mood, fine grain, no text, no watermark, no logo, 9:16',
          notes: 'ممنوع يبان وش',
        },
        {
          no: 5,
          duration: 6,
          framing: 'close-up',
          move: 'orbit بطيء',
          action: 'يد حاملة الفنجان قدام شباك مفتوح، شمس الصبح من الجانب',
          dialogue: 'لو بدأت صح… كل اللي بعدها يمشي صح.',
          sfx: 'إيقاع يتصاعد + شارع بعيد',
          transition: 'fade',
          keyframe_prompt:
            'Close-up from behind a hand holding a ceramic coffee cup in front of an open window, warm morning sun entering from the side and hitting the wrist and the cup rim, empty street far below, 50mm, amber key light with cool blue fill, gentle parallax, shallow focus on the steam, no text, no watermark, no logo, 9:16',
          notes: 'الشمس من اليمين، الظل على الشمال',
        },
        {
          no: 6,
          duration: 4,
          framing: 'medium',
          move: 'static',
          action: 'الفنجان على ترابيزة خشب جانب كيس القهوة، بخار خفيف',
          dialogue: 'اطلب المحمصة… وابدأ يومك صح.',
          sfx: 'نغمة عود واحدة',
          transition: 'fade out',
          keyframe_prompt:
            'Medium still frame: a light ceramic cup of coffee on a wooden table beside a closed plain brown bag of beans, faint steam rising, warm morning light across the frame, soft falloff into shadow, cream and brown palette, 50mm, calm resolved mood, fine grain, no text, no watermark, no logo, 9:16',
          notes: 'نهاية هادية، بدون نص في الكادر',
        },
      ],
      notes:
        'حافظ على نفس الفنجان والرخام والكيس في كل اللقطات. الإضاءة تتحول من أزرق بارد (لقطة 1) لدافئ (لقطة 6).',
    },
    stage: 'storyboard',
    log: [],
  };
}
