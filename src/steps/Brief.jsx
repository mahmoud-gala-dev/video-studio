import React, { useState } from 'react';
import { Icon, Btn, Field, Select, Badge } from '../ui';
import { useT } from '../lib/i18n';
import { PLATFORMS, TONES, STYLES, VO_LANGS, ASPECTS, DURATIONS } from '../lib/prompts';
import { demoProject } from '../lib/storage';

const ASPECT_SHAPES = {
  '9:16': { width: 14, height: 24 },
  '16:9': { width: 26, height: 15 },
  '1:1': { width: 20, height: 20 },
  '4:5': { width: 17, height: 22 },
  '21:9': { width: 30, height: 13 },
};

export default function Brief({ project, update, onGenerate, goStage, hasKey, openSettings, modelsMeta }) {
  const { t, lang } = useT();
  const [instruction, setInstruction] = useState('');
  const brief = project.brief || {};

  const setBrief = (patch) => update((p) => ({ ...p, brief: { ...p.brief, ...patch } }));

  const fillExample = () => {
    const demo = demoProject();
    update((p) => ({ ...p, brief: { ...demo.brief } }));
  };

  const opts = (list) => list.map((x) => ({ value: x.id, label: lang === 'ar' ? x.ar : x.en }));

  return (
    <div className="stack">
      <div className="section-head">
        <div className="grow">
          <h1>{t('١ · الفكرة والبريف', '1 · Idea & brief')}</h1>
          <div className="section-sub">
            {t(
              'اكتب فكرتك بأي لغة. كل اللي بعدها (السكربت، البرومبت، الستوري بورد) هيتبني على البريف ده، فكل ما تدّي تفاصيل أكتر النتيجة تطلع أدق.',
              'Write the idea in any language. Everything after this (script, prompt, storyboard) is built from this brief, so more detail gives a sharper result.'
            )}
          </div>
        </div>
        <Badge tone="accent">
          {t(`${project.brief.duration || 30} ثانية`, `${project.brief.duration || 30}s`)}
        </Badge>
      </div>

      {!hasKey ? (
        <div className="panel" style={{ borderColor: 'rgba(245,165,36,.45)', background: 'rgba(245,165,36,.06)' }}>
          <div className="row between wrap gap-12">
            <div className="grow">
              <strong style={{ fontSize: 13.5 }}>{t('محتاج مفتاح OpenRouter الأول', 'You need an OpenRouter key first')}</strong>
              <div className="hint">
                {t(
                  'المفتاح بيتحفظ في متصفحك بس، ومش بيتبعت لحد. بعد ما تحطه، كل الأزرار هتشتغل.',
                  'The key is stored in your browser only and is never sent anywhere else. Once saved, every button works.'
                )}
              </div>
            </div>
            <Btn variant="primary" icon={<Icon.key size={15} />} onClick={() => openSettings({ tab: 'key' })}>
              {t('حط المفتاح', 'Add the key')}
            </Btn>
          </div>
        </div>
      ) : null}

      <div className="brief-grid">
        <div className="stack">
          <div className="card card-pad stack">
            <Field
              label={t('الفكرة', 'The idea')}
              hint={t(
                'مثال: إعلان 30 ثانية لمحمصة قهوة في القاهرة، الفنجان الأول في الفجر يغيّر شكل اليوم.',
                'Example: a 30s ad for a Cairo coffee roastery where the first cup at dawn changes the day.'
              )}
            >
              <textarea
                className="textarea idea-input"
                value={brief.idea || ''}
                onChange={(e) => setBrief({ idea: e.target.value })}
                placeholder={t('اكتب هنا… موضوع الفيديو، المنتج، الحكاية، أو اللحظة اللي عايز تصورها.', 'Type here… the topic, product, story, or the exact moment you want to film.')}
              />
            </Field>

            <div className="grid grid-2">
              <Field label={t('الجمهور', 'Audience')}>
                <input
                  className="input"
                  value={brief.audience || ''}
                  onChange={(e) => setBrief({ audience: e.target.value })}
                  placeholder={t('مين اللي هيشوف؟ العمر، المكان، الاهتمام', 'Who watches? Age, place, interest')}
                />
              </Field>
              <Field label={t('المزيكا / الصوت', 'Music / sound')}>
                <input
                  className="input"
                  value={brief.music || ''}
                  onChange={(e) => setBrief({ music: e.target.value })}
                  placeholder={t('مثال: عود هادئ يبدأ في الثانية 8', 'e.g. soft oud entering at 0:08')}
                />
              </Field>
            </div>

            <Field label={t('ملاحظات إضافية للاستوديو', 'Extra direction')}>
              <textarea
                className="textarea"
                value={brief.notes || ''}
                onChange={(e) => setBrief({ notes: e.target.value })}
                placeholder={t(
                  'حاجات ممنوعة، لوجو، وجوه، ألوان براند، لهجة معينة…',
                  'Anything banned, logo rules, faces, brand colours, a specific dialect…'
                )}
              />
            </Field>

            <div className="row gap-8">
              <Btn size="sm" variant="ghost" icon={<Icon.spark size={14} />} onClick={fillExample}>
                {t('حط مثال جاهز', 'Fill an example')}
              </Btn>
              <span className="hint">{t('بيملأ البريف بمثال كامل عشان تشوف الشكل.', 'Fills the brief with a full example so you can see the shape.')}</span>
            </div>
          </div>

          <div className="card card-pad stack">
            <Field label={t('تعليمات إضافية للتوليد (اختياري)', 'Extra instruction for generation (optional)')}>
              <input
                className="input"
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder={t('مثال: خلي البداية سؤال، والنهاية بدون كلام', 'e.g. open with a question, end with no words')}
              />
            </Field>
            <div className="row gap-8 wrap">
              <Btn
                variant="primary"
                icon={<Icon.wand size={16} />}
                disabled={!brief.idea || (modelsMeta && modelsMeta.loading)}
                onClick={() => onGenerate(instruction)}
              >
                {project.script ? t('أعد كتابة السكربت', 'Rewrite the script') : t('ابدأ الاستوديو', 'Start the studio')}
              </Btn>
              {project.script ? (
                <Btn variant="ghost" onClick={() => goStage('script')}>
                  {t('روح للسكربت', 'Go to script')}
                </Btn>
              ) : null}
            </div>
            <div className="hint">
              {t(
                'الخطوة دي بتكتب سكربت بمشاهد وتوقيتات وتعليق صوتي، وبعدها نبني البرومبت والستوري بورد عليه.',
                'This step writes a timed script with scenes and voice-over; the prompt and storyboard are built on top of it.'
              )}
            </div>
          </div>
        </div>

        <div className="stack">
          <div className="card card-pad stack">
            <Field label={t('المنصة', 'Platform')}>
              <Select value={brief.platform} onChange={(v) => setBrief({ platform: v })} options={opts(PLATFORMS)} />
            </Field>

            <Field label={t('المدة', 'Duration')}>
              <div className="chips">
                {DURATIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={`chip ${Number(brief.duration) === d ? 'is-on' : ''}`}
                    onClick={() => setBrief({ duration: d })}
                  >
                    {d}s
                  </button>
                ))}
              </div>
            </Field>

            <Field label={t('المقاس', 'Aspect ratio')}>
              <div className="aspect-row">
                {ASPECTS.map((a) => {
                  const shape = ASPECT_SHAPES[a.id] || { width: 20, height: 20 };
                  return (
                    <button
                      key={a.id}
                      type="button"
                      className={`aspect-opt ${brief.aspect === a.id ? 'is-on' : ''}`}
                      onClick={() => setBrief({ aspect: a.id })}
                    >
                      <span className="aspect-shape" style={{ width: shape.width, height: shape.height }} />
                      {a.id}
                    </button>
                  );
                })}
              </div>
            </Field>

            <Field label={t('النبرة', 'Tone')}>
              <Select value={brief.tone} onChange={(v) => setBrief({ tone: v })} options={opts(TONES)} />
            </Field>

            <Field label={t('الأسلوب البصري', 'Visual style')}>
              <Select value={brief.style} onChange={(v) => setBrief({ style: v })} options={opts(STYLES)} />
            </Field>

            <Field
              label={t('لغة التعليق الصوتي', 'Voice-over language')}
              hint={t('ده بيحدد لغة السكربت المنطوق، مش لغة الواجهة.', 'This sets the spoken language, not the interface.')}
            >
              <Select value={brief.voLang} onChange={(v) => setBrief({ voLang: v })} options={opts(VO_LANGS)} />
            </Field>
          </div>

          <div className="panel panel-quiet">
            <div className="label mb-8">{t('مسار الاستوديو', 'Studio path')}</div>
            <ol className="small" style={{ margin: 0, paddingInlineStart: 18, lineHeight: 2, color: 'var(--text-2)' }}>
              <li>{t('البريف', 'Brief')}</li>
              <li>{t('تحليل مرجع فيديو (اختياري)', 'Reference video analysis (optional)')}</li>
              <li>{t('سكربت بمشاهد وتوقيت', 'Timed script')}</li>
              <li>{t('برومبت احترافي لكل موديل', 'Pro prompt per model')}</li>
              <li>{t('ستوري بورد + كادرات', 'Storyboard + keyframes')}</li>
              <li>{t('تصدير وطباعة', 'Export & print')}</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
