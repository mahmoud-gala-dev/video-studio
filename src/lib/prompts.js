// Prompt engineering for the studio: brief -> script -> pro video prompt -> storyboard.
// Every generation returns strict JSON, which is normalised below so the UI never breaks.

export const PLATFORMS = [
  { id: 'tiktok', ar: 'تيك توك', en: 'TikTok', ar_label: 'تيك توك / ريلز عمودي' },
  { id: 'reels', ar: 'ريلز / شورتس', en: 'Reels / Shorts' },
  { id: 'youtube', ar: 'يوتيوب (أفقي)', en: 'YouTube (landscape)' },
  { id: 'facebook', ar: 'فيسبوك', en: 'Facebook' },
  { id: 'x', ar: 'إكس (تويتر)', en: 'X (Twitter)' },
  { id: 'linkedin', ar: 'لينكدإن', en: 'LinkedIn' },
  { id: 'ad', ar: 'إعلان تجاري', en: 'Commercial ad' },
  { id: 'explainer', ar: 'فيديو شرح', en: 'Explainer' },
  { id: 'doc', ar: 'فيلم قصير / وثائقي', en: 'Short film / documentary' },
];

export const TONES = [
  { id: 'cinematic', ar: 'سينمائي', en: 'Cinematic' },
  { id: 'energetic', ar: 'حماسي سريع', en: 'Energetic' },
  { id: 'emotional', ar: 'عاطفي', en: 'Emotional' },
  { id: 'funny', ar: 'كوميدي', en: 'Funny' },
  { id: 'luxury', ar: 'فخم وراقٍ', en: 'Luxury' },
  { id: 'documentary', ar: 'وثائقي', en: 'Documentary' },
  { id: 'educational', ar: 'تعليمي واضح', en: 'Educational' },
  { id: 'horror', ar: 'رهبة / تشويق', en: 'Suspense' },
  { id: 'tech', ar: 'تقني مستقبلي', en: 'Tech / futuristic' },
  { id: 'minimal', ar: 'هادئ ومينيمال', en: 'Calm / minimal' },
];

export const STYLES = [
  { id: 'photoreal', ar: 'واقعي فوتوغرافي', en: 'Photoreal' },
  { id: 'cinema', ar: 'فيلم روائي', en: 'Cinematic film' },
  { id: 'product', ar: 'إعلان منتج', en: 'Product ad' },
  { id: 'anime', ar: 'أنمي', en: 'Anime' },
  { id: '3d', ar: 'ثري دي', en: '3D render' },
  { id: 'mograph', ar: 'موشن جرافيك', en: 'Motion graphics' },
  { id: 'retro', ar: 'فيلم قديم 35مم', en: 'Retro 35mm' },
  { id: 'noir', ar: 'نوار أبيض وأسود', en: 'Black & white noir' },
  { id: 'documentary', ar: 'يدوي وثائقي', en: 'Handheld documentary' },
  { id: 'clay', ar: 'طين / ستوب موشن', en: 'Clay / stop motion' },
];

export const VO_LANGS = [
  { id: 'ar-eg', ar: 'عربي مصري', en: 'Egyptian Arabic' },
  { id: 'ar-fusha', ar: 'عربي فصحى', en: 'Modern Standard Arabic' },
  { id: 'en', ar: 'إنجليزي', en: 'English' },
  { id: 'bi', ar: 'ثنائي (عربي + إنجليزي)', en: 'Bilingual (AR + EN)' },
  { id: 'none', ar: 'بدون تعليق صوتي', en: 'No voice-over' },
];

export const ASPECTS = [
  { id: '9:16', ar: '9:16 عمودي', en: '9:16 vertical' },
  { id: '16:9', ar: '16:9 أفقي', en: '16:9 landscape' },
  { id: '1:1', ar: '1:1 مربع', en: '1:1 square' },
  { id: '4:5', ar: '4:5 بورتريه', en: '4:5 portrait' },
  { id: '21:9', ar: '21:9 عريض', en: '21:9 anamorphic' },
];

export const TARGETS = [
  { id: 'veo3', label: 'Veo 3 / 3.1 (Google)', audio: true, negative: true },
  { id: 'sora2', label: 'Sora 2 (OpenAI)', audio: true, negative: false },
  { id: 'runway4', label: 'Runway Gen-4', audio: false, negative: false },
  { id: 'kling', label: 'Kling 2.5', audio: false, negative: true },
  { id: 'pika', label: 'Pika 2.2', audio: false, negative: true },
  { id: 'hailuo', label: 'Hailuo / MiniMax', audio: true, negative: false },
  { id: 'luma', label: 'Luma Ray 2', audio: false, negative: false },
  { id: 'generic', label: 'Generic / any model', audio: true, negative: true },
];

export const DURATIONS = [15, 20, 30, 45, 60, 90, 120, 180];

const label = (list, id, lang) => {
  const item = list.find((x) => x.id === id);
  if (!item) return id || '';
  return lang === 'ar' ? item.ar : item.en;
};

export const labelOf = label;

/* --------------------------------------------------------------- helpers */

const num = (v, fallback = 0) => {
  const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : fallback;
};

const str = (v) => {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map(str).filter(Boolean).join('، ');
  if (typeof v === 'object') return Object.values(v).map(str).filter(Boolean).join(' · ');
  return String(v);
};

const arr = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]);

export function briefBlock(brief = {}, lang = 'ar') {
  const lines = [];
  const add = (k, v) => {
    if (v != null && String(v).trim() !== '') lines.push(`${k}: ${v}`);
  };
  add('IDEA / الموضوع', brief.idea);
  add('PLATFORM', label(PLATFORMS, brief.platform, 'en'));
  add('TARGET DURATION (seconds)', num(brief.duration, 30));
  add('ASPECT RATIO', brief.aspect);
  add('TONE', label(TONES, brief.tone, 'en'));
  add('VISUAL STYLE', label(STYLES, brief.style, 'en'));
  add('SPOKEN LANGUAGE', label(VO_LANGS, brief.voLang, 'en'));
  add('AUDIENCE', brief.audience);
  add('MUSIC / SOUND MOOD', brief.music);
  add('EXTRA NOTES', brief.notes);
  return lines.join('\n');
}

function analysisBlock(analysis) {
  if (!analysis) return '';
  const parts = [];
  if (analysis.summary) parts.push(`Reference summary: ${analysis.summary}`);
  if (analysis.genre) parts.push(`Genre: ${analysis.genre}`);
  if (analysis.pacing) parts.push(`Pacing: ${analysis.pacing}`);
  if (analysis.visual_style) parts.push(`Visual style: ${analysis.visual_style}`);
  if (analysis.camera_language) parts.push(`Camera language: ${analysis.camera_language}`);
  if (analysis.lighting) parts.push(`Lighting: ${analysis.lighting}`);
  if (analysis.editing) parts.push(`Editing: ${analysis.editing}`);
  if (analysis.audio) parts.push(`Audio: ${analysis.audio}`);
  if (arr(analysis.palette).length) parts.push(`Palette: ${arr(analysis.palette).join(', ')}`);
  if (arr(analysis.what_to_reuse).length) parts.push(`Borrow this: ${arr(analysis.what_to_reuse).join(' | ')}`);
  if (arr(analysis.what_to_avoid).length) parts.push(`Avoid: ${arr(analysis.what_to_avoid).join(' | ')}`);
  return parts.length ? `\nREFERENCE ANALYSIS (already studied, use it):\n${parts.join('\n')}` : '';
}

const JSON_ONLY = 'Return ONLY one valid JSON object. No markdown fences, no explanation, no text before or after.';

/* ----------------------------------------------------------------- script */

export function scriptMessages(brief, { analysis, instruction } = {}) {
  const seconds = num(brief.duration, 30);
  const voLang = label(VO_LANGS, brief.voLang, 'en');
  const system = [
    'You are a world-class short-form video writer and creative director. You write scripts that are impossible to scroll past: a hook in the first 1.5 seconds, a clear promise, rising tension, and a payoff that lands.',
    'Hard rules:',
    `- The total of all scene durations must equal ${seconds} seconds. Never exceed it.`,
    '- Spoken pace: about 2.4 words per second in English, about 2.1 in Arabic. Count the words in the voice-over and keep each scene inside its duration.',
    '- Every scene does ONE job. No filler, no clichés, no "in today\'s world", no "welcome back".',
    '- Voice-over is written to be spoken aloud: short sentences, natural rhythm. Never put stage directions inside the voice-over text.',
    '- On-screen text is at most 6 words and never repeats the voice-over word for word.',
    '- Every visual action must be filmable by a text-to-video model: a concrete subject doing a concrete action in a concrete place at a stated time of day.',
    '- If the spoken language is Egyptian Arabic, write natural Egyptian colloquial Arabic, not formal Arabic.',
    JSON_ONLY,
  ].join('\n');

  const schema = `{
  "title": "short title of the video",
  "logline": "one sentence: who wants what and what stands in the way",
  "hook": { "text": "the first line or first visual, max 12 words", "why": "why it stops the scroll" },
  "format": "e.g. vertical 9:16 hook-demo-payoff",
  "audience_fit": "one line on why this fits the audience",
  "scenes": [
    {
      "no": 1,
      "start": 0,
      "duration": 3,
      "vo": "voice-over line, empty string if none",
      "on_screen": "on-screen text, max 6 words, empty string if none",
      "action": "what we literally see: subject + action + place + time of day",
      "b_roll": "optional secondary shot in the same scene",
      "sfx": "sound effect or music cue",
      "shot_type": "wide / medium / close-up / macro / POV / aerial",
      "camera": "static / slow push-in / handheld follow / orbit / crane down",
      "transition": "cut / match cut / whip pan / fade / none"
    }
  ],
  "cta": "final call to action",
  "notes": "director notes: casting, location, wardrobe, what to avoid"
}`;

  const user = [
    'Write the video script for this brief.',
    '',
    'BRIEF',
    briefBlock(brief),
    analysisBlock(analysis),
    '',
    `SPOKEN LANGUAGE OF THE VOICE-OVER: ${voLang}. Write every "vo" field in that language. Write every other field in English so the production crew understands it.`,
    instruction ? `\nEXTRA DIRECTION FROM THE DIRECTOR (apply it):\n${instruction}` : '',
    '',
    `Schema (same keys, same order, ${seconds}s total):`,
    schema,
  ].join('\n');

  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

export function normalizeScript(raw) {
  const o = raw || {};
  const scenes = arr(o.scenes).map((s, i) => ({
    no: num(s.no, i + 1),
    start: num(s.start, 0),
    duration: Math.max(1, num(s.duration, 3)),
    vo: str(s.vo || s.voiceover || s.voice_over || s.narration),
    on_screen: str(s.on_screen || s.onscreen || s.text),
    action: str(s.action || s.visual || s.description),
    b_roll: str(s.b_roll || s.broll),
    sfx: str(s.sfx || s.sound || s.music),
    shot_type: str(s.shot_type || s.shot),
    camera: str(s.camera || s.camera_move),
    transition: str(s.transition),
  }));
  // keep timing consistent: recompute start from durations when they drift
  let t = 0;
  scenes.forEach((s, i) => {
    if (!s.no) s.no = i + 1;
    s.start = Math.round(t * 10) / 10;
    t += s.duration;
  });
  return {
    title: str(o.title),
    logline: str(o.logline),
    hook: { text: str((o.hook && o.hook.text) || o.hook), why: str(o.hook && o.hook.why) },
    format: str(o.format),
    audience_fit: str(o.audience_fit),
    scenes,
    cta: str(o.cta),
    notes: str(o.notes),
  };
}

/* ------------------------------------------------------------- prompt pack */

export function promptMessages(brief, script, { analysis, instruction } = {}) {
  const system = [
    'You are a prompt engineer for state-of-the-art text-to-video models (Google Veo, OpenAI Sora, Runway Gen-4, Kling, Pika, Hailuo, Luma). You turn a script into generation prompts that a model can actually execute.',
    'Rules for every shot prompt:',
    '- One shot = one camera setup = one main action. Never describe two actions in one shot.',
    '- Name the subject physically (age, build, wardrobe, expression), the place, and the time of day. No vague adjectives like "beautiful" or "amazing".',
    '- Always state: camera framing, camera movement, lens, lighting, colour grade, and motion intensity.',
    '- Describe sound only when the model supports audio; keep it on the "audio" field.',
    '- Never use brand names, real people, logos, or on-screen text: they get rejected or rendered badly.',
    '- Keep each shot prompt between 45 and 90 words of dense, physical description. No lists of adjectives, no poetry.',
    JSON_ONLY,
  ].join('\n');

  const scenesText = (script && script.scenes ? script.scenes : [])
    .map(
      (s) =>
        `Scene ${s.no} (${s.duration}s) | shot: ${s.shot_type || '-'} | camera: ${s.camera || '-'} | action: ${s.action || '-'}${
          s.vo ? ` | VO: ${s.vo}` : ''
        }${s.on_screen ? ` | on-screen: ${s.on_screen}` : ''}${s.sfx ? ` | sfx: ${s.sfx}` : ''}`
    )
    .join('\n');

  const schema = `{
  "master_prompt": "one dense paragraph (90-140 words) that describes the whole video: subject, world, style, light, palette, camera language, rhythm, and the feeling. Model-agnostic, reusable as the style bible of the piece.",
  "negative": "comma-separated list of what to avoid: text, watermark, logo, extra fingers, distorted faces, jitter, flicker, morphing, low resolution, oversaturation, duplicate limbs",
  "spec": {
    "subject": "physical description of the main subject",
    "action": "the through-line action of the video",
    "setting": "place, era, weather, time of day",
    "camera": "camera language for the piece",
    "lens": "e.g. 35mm anamorphic, 50mm, 85mm macro",
    "lighting": "key/fill, direction, quality, practicals",
    "grade": "colour grade and palette",
    "mood": "the emotional tone in a few words",
    "style": "visual style reference in plain words, no brand names",
    "motion": "low / medium / high, plus how the camera and subject move",
    "audio": "ambience, music mood, key sound effects",
    "aspect": "9:16",
    "duration": "total seconds"
  },
  "shots": [
    {
      "no": 1,
      "duration": 3,
      "prompt": "45-90 word generation prompt for this single shot",
      "negative": "shot-specific negatives, empty string if none",
      "camera": "framing + movement",
      "lighting": "lighting of this shot",
      "transition": "transition into the next shot"
    }
  ],
  "notes": "how to adapt this for different models, plus what to watch out for"
}`;

  const user = [
    'Turn this script into a professional video generation prompt package.',
    '',
    'BRIEF',
    briefBlock(brief),
    analysisBlock(analysis),
    '',
    `SCRIPT TITLE: ${(script && script.title) || ''}`,
    `LOGLINE: ${(script && script.logline) || ''}`,
    `HOOK: ${(script && script.hook && script.hook.text) || ''}`,
    '',
    'SCENES',
    scenesText || '(no scenes: build them from the brief)',
    instruction ? `\nEXTRA DIRECTION FROM THE DIRECTOR (apply it):\n${instruction}` : '',
    '',
    'Schema:',
    schema,
  ].join('\n');

  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

export function normalizePromptPack(raw, script) {
  const o = raw || {};
  const specIn = o.spec || {};
  const spec = {
    subject: str(specIn.subject),
    action: str(specIn.action),
    setting: str(specIn.setting),
    camera: str(specIn.camera),
    lens: str(specIn.lens),
    lighting: str(specIn.lighting),
    grade: str(specIn.grade),
    mood: str(specIn.mood),
    style: str(specIn.style),
    motion: str(specIn.motion),
    audio: str(specIn.audio),
    aspect: str(specIn.aspect),
    duration: str(specIn.duration),
  };
  let shots = arr(o.shots).map((s, i) => ({
    no: num(s.no, i + 1),
    duration: Math.max(1, num(s.duration, 3)),
    prompt: str(s.prompt || s.text || s.description),
    negative: str(s.negative),
    camera: str(s.camera),
    lighting: str(s.lighting),
    transition: str(s.transition),
  }));
  if (!shots.length && script && script.scenes) {
    shots = script.scenes.map((s, i) => ({
      no: i + 1,
      duration: s.duration,
      prompt: s.action || '',
      negative: '',
      camera: s.camera || '',
      lighting: '',
      transition: s.transition || '',
    }));
  }
  return {
    master: str(o.master_prompt || o.master || o.prompt),
    negative: str(o.negative),
    spec,
    shots,
    notes: str(o.notes),
  };
}

/* -------------------------------------------------------------- storyboard */

export function storyboardMessages(brief, script, pack, { analysis, instruction } = {}) {
  const system = [
    'You are a storyboard artist and director of photography. You break a script into a shot-by-shot board that a crew (or an AI image model) can execute without asking questions.',
    'Rules:',
    '- One row per shot. Durations must add up to the target duration.',
    '- framing must be a real camera term (extreme wide, wide, medium, medium close-up, close-up, extreme close-up, macro, over-the-shoulder, POV, aerial, top-down).',
    '- move must be a real camera move (static, push-in, pull-out, pan left/right, tilt up/down, handheld follow, orbit, crane, dolly zoom, whip pan).',
    '- keyframe_prompt must be a complete image-generation prompt for that single frame: subject, wardrobe, pose, place, time of day, lens, lighting, palette, and the style bible. End it with the exact phrase "no text, no watermark, no logo" and the aspect ratio.',
    '- Keep the same characters, wardrobe and palette across shots: repeat the physical description so the frames match.',
    JSON_ONLY,
  ].join('\n');

  const shotsText = (pack && pack.shots ? pack.shots : [])
    .map((s) => `Shot ${s.no} (${s.duration}s) | ${s.camera || ''} | ${s.prompt}`)
    .join('\n');

  const schema = `{
  "style_bible": "one paragraph that locks the look: palette, light, texture, grain, lens, era, wardrobe language",
  "palette": ["#1a1a1a", "#e8d8b0", "#c04a2b"],
  "shots": [
    {
      "no": 1,
      "duration": 3,
      "framing": "medium close-up",
      "move": "slow push-in",
      "action": "what happens inside the frame",
      "dialogue": "voice-over or on-screen words for this shot, empty string if none",
      "sfx": "sound for this shot",
      "transition": "cut",
      "keyframe_prompt": "complete image prompt for the keyframe",
      "notes": "lens, light, wardrobe reminders"
    }
  ],
  "notes": "production notes: what must match between shots, what to avoid"
}`;

  const user = [
    'Build the storyboard for this video.',
    '',
    'BRIEF',
    briefBlock(brief),
    analysisBlock(analysis),
    '',
    `MASTER LOOK: ${(pack && pack.master) || ''}`,
    `NEGATIVE: ${(pack && pack.negative) || ''}`,
    pack && pack.spec ? `SPEC: ${Object.entries(pack.spec).map(([k, v]) => `${k}=${v}`).filter(([, v]) => v).join('; ')}` : '',
    '',
    'SHOTS',
    shotsText || '(build from the script)',
    instruction ? `\nEXTRA DIRECTION FROM THE DIRECTOR (apply it):\n${instruction}` : '',
    '',
    'Schema:',
    schema,
  ].join('\n');

  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

export function normalizeStoryboard(raw, pack) {
  const o = raw || {};
  let shots = arr(o.shots).map((s, i) => ({
    no: num(s.no, i + 1),
    duration: Math.max(1, num(s.duration, 3)),
    framing: str(s.framing || s.shot_type),
    move: str(s.move || s.camera),
    action: str(s.action),
    dialogue: str(s.dialogue || s.vo),
    sfx: str(s.sfx),
    transition: str(s.transition),
    keyframe_prompt: str(s.keyframe_prompt || s.keyframe || s.image_prompt),
    notes: str(s.notes),
  }));
  if (!shots.length && pack && pack.shots) {
    shots = pack.shots.map((s, i) => ({
      no: i + 1,
      duration: s.duration,
      framing: '',
      move: s.camera,
      action: s.prompt,
      dialogue: '',
      sfx: '',
      transition: s.transition,
      keyframe_prompt: s.prompt,
      notes: '',
    }));
  }
  const palette = arr(o.palette)
    .map((c) => str(c).trim())
    .filter((c) => /^#?[0-9a-fA-F]{3,8}$/.test(c.replace('#', '')))
    .map((c) => (c.startsWith('#') ? c : `#${c}`));
  return {
    style_bible: str(o.style_bible),
    palette,
    shots,
    notes: str(o.notes),
  };
}

/* ------------------------------------------------------------ reference AI */

export function analysisMessages(brief, refs, instruction) {
  const system = [
    'You are a film analyst and creative director. You watch or listen to the reference material and extract exactly what a production team needs to make something in the same spirit without copying it.',
    'Be concrete and technical: name camera moves, lens character, light sources and directions, cut rhythm, colour values.',
    'If the material is a video: estimate the cut rate and describe the structure beat by beat.',
    'If the material is an image: describe composition, light, palette, texture.',
    'If the material is audio: describe instrumentation, tempo, energy and how it would drive the edit.',
    JSON_ONLY,
  ].join('\n');

  const schema = `{
  "summary": "2-3 sentences on what this reference is and how it works",
  "genre": "genre / category",
  "pacing": "cut rate and rhythm, e.g. 14 cuts in 30s, accelerating after the hook",
  "visual_style": "the look in plain words",
  "palette": ["#hex", "#hex", "#hex"],
  "camera_language": "framing and moves used",
  "lighting": "sources, direction, quality, contrast",
  "audio": "music, ambience, sound design",
  "editing": "structure, transitions, text usage",
  "what_to_reuse": ["specific techniques worth borrowing"],
  "what_to_avoid": ["what would make it feel copied or cheap"]
}`;

  const lines = [
    'Analyse the attached reference material for a video project.',
    '',
    'PROJECT BRIEF (for context)',
    briefBlock(brief),
    '',
    instruction ? `WHAT I NEED FROM THE ANALYSIS:\n${instruction}` : 'WHAT I NEED: the full analysis below, tuned to this brief.',
    '',
    'Schema:',
    schema,
  ].join('\n');

  return {
    system,
    text: lines,
  };
}

export function normalizeAnalysis(raw) {
  const o = raw || {};
  return {
    summary: str(o.summary),
    genre: str(o.genre),
    pacing: str(o.pacing),
    visual_style: str(o.visual_style),
    palette: arr(o.palette).map((c) => str(c)).filter(Boolean),
    camera_language: str(o.camera_language),
    lighting: str(o.lighting),
    audio: str(o.audio),
    editing: str(o.editing),
    what_to_reuse: arr(o.what_to_reuse).map(str).filter(Boolean),
    what_to_avoid: arr(o.what_to_avoid).map(str).filter(Boolean),
  };
}

/* ----------------------------------------------------------------- revise */

export function reviseMessages(kind, current, instruction, brief) {
  const systems = {
    script: 'You are revising an existing video script JSON. Apply the director instruction exactly, keep the schema identical, keep the total duration unchanged unless asked.',
    prompt: 'You are revising an existing video prompt package JSON. Apply the instruction exactly, keep the schema identical.',
    storyboard: 'You are revising an existing storyboard JSON. Apply the instruction exactly, keep the schema identical and keep the shot count unless asked.',
    analysis: 'You are revising an existing reference analysis JSON. Apply the instruction exactly, keep the schema identical.',
  };
  const system = `${systems[kind] || systems.script}\n${JSON_ONLY}`;
  const user = [
    `BRIEF\n${briefBlock(brief || {})}`,
    '',
    'CURRENT JSON',
    JSON.stringify(current, null, 2),
    '',
    `INSTRUCTION\n${instruction}`,
    '',
    'Return the complete updated JSON object.',
  ].join('\n');
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

/* ------------------------------------------------ per-target prompt format */

function aspectLabel(brief, spec) {
  return (spec && spec.aspect) || (brief && brief.aspect) || '9:16';
}

function sentence(s) {
  const t = String(s || '').trim().replace(/\s+/g, ' ');
  if (!t) return '';
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

/** Compose the final prompt text for one shot in the syntax the target model expects. */
export function formatShot(targetId, shot, pack, brief) {
  const spec = (pack && pack.spec) || {};
  const aspect = aspectLabel(brief, spec);
  const body = (shot && shot.prompt) || (shot && shot.action) || '';
  const cam = (shot && shot.camera) || spec.camera || '';
  const light = (shot && shot.lighting) || spec.lighting || '';
  const neg = (shot && shot.negative) || (pack && pack.negative) || '';
  const style = spec.style || '';
  const grade = spec.grade || '';
  const lens = spec.lens || '';
  const audio = spec.audio || '';
  const dur = (shot && shot.duration) || 4;

  switch (targetId) {
    case 'veo3':
      return [
        sentence(body),
        `Camera: ${[cam, lens].filter(Boolean).join(', ')}.`,
        light ? `Lighting: ${sentence(light)}` : '',
        grade ? `Color grade: ${sentence(grade)}` : '',
        style ? `Style: ${sentence(style)}` : '',
        `Aspect ratio ${aspect}, ${dur} seconds, no on-screen text.`,
        audio ? `Audio: ${sentence(audio)}` : '',
        neg ? `\nNegative prompt: ${neg}` : '',
      ]
        .filter(Boolean)
        .join(' ');
    case 'sora2':
      return [
        `Shot (${dur}s, ${aspect})`,
        `Action: ${sentence(body)}`,
        `Camera: ${sentence([cam, lens].filter(Boolean).join(', '))}`,
        light ? `Light: ${sentence(light)}` : '',
        style ? `Look: ${sentence([style, grade].filter(Boolean).join(', '))}` : '',
        audio ? `Sound: ${sentence(audio)}` : '',
        'No on-screen text, no logos.',
      ]
        .filter(Boolean)
        .join('\n');
    case 'runway4':
      return [
        `${cam ? `${sentence(cam)}. ` : ''}${sentence(body)}`,
        `${[lens, light, grade, style].filter(Boolean).map(sentence).join(' ')}`,
        `Aspect ratio ${aspect}. Duration ${dur}s. Keep motion clean, no morphing, no text.`,
      ]
        .filter(Boolean)
        .join(' ');
    case 'kling':
      return [
        `Subject & action: ${sentence(body)}`,
        `Camera: ${sentence(cam)}`,
        `Lens & light: ${sentence([lens, light].filter(Boolean).join(', '))}`,
        `Style: ${sentence([style, grade].filter(Boolean).join(', '))}`,
        `Aspect ratio ${aspect}, ${dur}s.`,
        neg ? `Negative prompt: ${neg}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    case 'pika':
      return [
        sentence(body),
        [cam, style].filter(Boolean).map(sentence).join(' '),
        `-ar ${aspect} -motion 2 -fps 24 -neg "${neg || 'text, watermark, logo'}"`,
      ]
        .filter(Boolean)
        .join(' ');
    case 'hailuo':
      return [
        `${sentence(body)}`,
        `[${cam || 'static shot'}]`,
        [light, grade, style].filter(Boolean).map(sentence).join(' '),
        `Aspect ${aspect}, ${dur}s.`,
      ]
        .filter(Boolean)
        .join(' ');
    case 'luma':
      return [
        sentence(body),
        cam ? `Camera move: ${sentence(cam)}.` : '',
        [lens, light, style].filter(Boolean).map(sentence).join(' '),
        `Aspect ${aspect}, ${dur}s.`,
      ]
        .filter(Boolean)
        .join(' ');
    default:
      return [
        sentence(body),
        cam ? `Camera: ${sentence(cam)}` : '',
        light ? `Lighting: ${sentence(light)}` : '',
        [style, grade].filter(Boolean).length ? `Style: ${sentence([style, grade].filter(Boolean).join(', '))}` : '',
        `Aspect ratio ${aspect}, ${dur} seconds.`,
        neg ? `Avoid: ${neg}` : '',
      ]
        .filter(Boolean)
        .join(' ');
  }
}

export function masterPromptText(pack, brief, targetId) {
  if (!pack) return '';
  const spec = pack.spec || {};
  const aspect = aspectLabel(brief, spec);
  const head = sentence(pack.master);
  const lines = [
    head,
    spec.setting ? `Setting: ${sentence(spec.setting)}` : '',
    spec.lens ? `Lens: ${sentence(spec.lens)}` : '',
    spec.lighting ? `Lighting: ${sentence(spec.lighting)}` : '',
    spec.grade ? `Grade: ${sentence(spec.grade)}` : '',
    spec.motion ? `Motion: ${sentence(spec.motion)}` : '',
    spec.audio ? `Audio: ${sentence(spec.audio)}` : '',
    `Aspect ratio ${aspect}.`,
  ].filter(Boolean);
  if (targetId && targetId !== 'generic') {
    const t = TARGETS.find((x) => x.id === targetId);
    if (t && t.negative && pack.negative) lines.push(`Negative prompt: ${pack.negative}`);
  }
  return lines.join('\n');
}

/** Fallback keyframe prompt when the model did not return one. */
export function fallbackKeyframePrompt(shot, pack, brief) {
  const spec = (pack && pack.spec) || {};
  return [
    sentence(shot.action || shot.prompt),
    spec.subject ? `Subject: ${sentence(spec.subject)}` : '',
    `Framing: ${shot.framing || 'medium shot'}.`,
    spec.lens ? `Lens: ${sentence(spec.lens)}` : '',
    spec.lighting ? `Lighting: ${sentence(spec.lighting)}` : '',
    spec.grade ? `Grade: ${sentence(spec.grade)}` : '',
    spec.style ? `Style: ${sentence(spec.style)}` : '',
    `Aspect ratio ${(brief && brief.aspect) || '9:16'}.`,
    'no text, no watermark, no logo',
  ]
    .filter(Boolean)
    .join(' ');
}

/* ----------------------------------------------------------------- export */

export function packageMarkdown(project, lang = 'ar') {
  const ar = lang === 'ar';
  const b = project.brief || {};
  const s = project.script || {};
  const p = project.prompt || {};
  const sb = project.storyboard || {};
  const out = [];
  const H = (t) => out.push(`\n## ${t}\n`);

  out.push(`# ${s.title || project.name || (ar ? 'مشروع فيديو' : 'Video project')}`);
  out.push(
    [
      `${ar ? 'الفكرة' : 'Idea'}: ${b.idea || ''}`,
      `${ar ? 'المنصة' : 'Platform'}: ${label(PLATFORMS, b.platform, lang)}`,
      `${ar ? 'المدة' : 'Duration'}: ${b.duration || 30}s`,
      `${ar ? 'المقاس' : 'Aspect'}: ${b.aspect || ''}`,
      `${ar ? 'النبرة' : 'Tone'}: ${label(TONES, b.tone, lang)}`,
      `${ar ? 'الأسلوب' : 'Style'}: ${label(STYLES, b.style, lang)}`,
      `${ar ? 'لغة التعليق' : 'Voice-over'}: ${label(VO_LANGS, b.voLang, lang)}`,
    ].join('  \n')
  );

  if (project.reference && project.reference.analysis) {
    const a = project.reference.analysis;
    H(ar ? 'تحليل المرجع' : 'Reference analysis');
    out.push(a.summary || '');
    if (a.pacing) out.push(`- ${ar ? 'الإيقاع' : 'Pacing'}: ${a.pacing}`);
    if (a.camera_language) out.push(`- ${ar ? 'لغة الكاميرا' : 'Camera'}: ${a.camera_language}`);
    if (a.lighting) out.push(`- ${ar ? 'الإضاءة' : 'Lighting'}: ${a.lighting}`);
    if (a.what_to_reuse && a.what_to_reuse.length)
      out.push(`- ${ar ? 'نستخدم' : 'Reuse'}: ${a.what_to_reuse.join(' | ')}`);
  }

  if (s.scenes && s.scenes.length) {
    H(ar ? 'السكربت' : 'Script');
    if (s.logline) out.push(`**${ar ? 'اللوغلاين' : 'Logline'}:** ${s.logline}\n`);
    if (s.hook && s.hook.text) out.push(`**${ar ? 'الخطّاف' : 'Hook'}:** ${s.hook.text}\n`);
    out.push(`| # | ${ar ? 'البداية' : 'Start'} | ${ar ? 'المدة' : 'Dur'} | ${ar ? 'التعليق الصوتي' : 'Voice-over'} | ${ar ? 'على الشاشة' : 'On screen'} | ${ar ? 'الحركة' : 'Action'} |`);
    out.push('|---|---|---|---|---|---|');
    s.scenes.forEach((sc) => {
      out.push(
        `| ${sc.no} | ${sc.start}s | ${sc.duration}s | ${(sc.vo || '').replace(/\|/g, '/')} | ${(sc.on_screen || '').replace(/\|/g, '/')} | ${(sc.action || '').replace(/\|/g, '/')} |`
      );
    });
    if (s.cta) out.push(`\n**CTA:** ${s.cta}`);
  }

  if (p.master || (p.shots && p.shots.length)) {
    H(ar ? 'البرومبت الاحترافي' : 'Professional video prompt');
    if (p.master) out.push(`${p.master}\n`);
    if (p.spec) {
      out.push(
        Object.entries(p.spec)
          .filter(([, v]) => v)
          .map(([k, v]) => `- **${k}**: ${v}`)
          .join('\n')
      );
    }
    if (p.negative) out.push(`\n**${ar ? 'نفي' : 'Negative'}:** ${p.negative}`);
    const target = project.promptTarget || 'generic';
    if (p.shots && p.shots.length) {
      out.push(`\n### ${ar ? 'برومبتات اللقطات' : 'Shot prompts'} (${target})`);
      p.shots.forEach((shot) => {
        out.push(`\n**${ar ? 'لقطة' : 'Shot'} ${shot.no} · ${shot.duration}s**\n`);
        out.push('```\n' + formatShot(target, shot, p, b) + '\n```');
      });
    }
  }

  if (sb.shots && sb.shots.length) {
    H(ar ? 'الستوري بورد' : 'Storyboard');
    if (sb.style_bible) out.push(`${sb.style_bible}\n`);
    if (sb.palette && sb.palette.length) out.push(`${ar ? 'الألوان' : 'Palette'}: ${sb.palette.join(' · ')}\n`);
    sb.shots.forEach((shot) => {
      out.push(`\n### ${ar ? 'لقطة' : 'Shot'} ${shot.no} · ${shot.duration}s`);
      out.push(
        [
          `- ${ar ? 'التأطير' : 'Framing'}: ${shot.framing || '-'}`,
          `- ${ar ? 'حركة الكاميرا' : 'Camera move'}: ${shot.move || '-'}`,
          `- ${ar ? 'الحدث' : 'Action'}: ${shot.action || '-'}`,
          shot.dialogue ? `- ${ar ? 'الصوت' : 'Audio'}: ${shot.dialogue}` : '',
          shot.sfx ? `- SFX: ${shot.sfx}` : '',
          `- ${ar ? 'الانتقال' : 'Transition'}: ${shot.transition || '-'}`,
        ]
          .filter(Boolean)
          .join('\n')
      );
      if (shot.keyframe_prompt) out.push(`\n> ${ar ? 'برومبت الكادر' : 'Keyframe prompt'}: ${shot.keyframe_prompt}`);
    });
  }

  out.push(`\n---\n${ar ? 'أُنشئ بواسطة استوديو الفيديو' : 'Made with Video Studio'} · OpenRouter`);
  return out.join('\n');
}

export function srtFromScript(script) {
  if (!script || !script.scenes) return '';
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const ts = (sec) => {
    const s = Math.max(0, sec);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const ss = Math.floor(s % 60);
    const ms = Math.round((s - Math.floor(s)) * 1000);
    return `${pad(h)}:${pad(m)}:${pad(ss)},${pad(ms, 3)}`;
  };
  return script.scenes
    .filter((s) => (s.vo || '').trim())
    .map((s, i) => `${i + 1}\n${ts(s.start)} --> ${ts(s.start + s.duration)}\n${s.vo.trim()}\n`)
    .join('\n');
}

export function shotCsv(project) {
  const shots = (project.storyboard && project.storyboard.shots) || [];
  const rows = [
    ['shot', 'duration', 'framing', 'camera_move', 'action', 'dialogue', 'sfx', 'transition', 'keyframe_prompt'],
  ];
  shots.forEach((s) => {
    rows.push([
      s.no,
      s.duration,
      s.framing,
      s.move,
      s.action,
      s.dialogue,
      s.sfx,
      s.transition,
      s.keyframe_prompt,
    ]);
  });
  const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
  return rows.map((r) => r.map(esc).join(',')).join('\n');
}
