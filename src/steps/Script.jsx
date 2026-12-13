import React, { useMemo, useState } from 'react';
import { Icon, Btn, Badge, Field, Empty } from '../ui';
import { useT } from '../lib/i18n';
import { labelOf, VO_LANGS } from '../lib/prompts';

const countWords = (s) => (String(s || '').trim() ? String(s).trim().split(/\s+/).length : 0);

export default function Script({ project, update, onGenerate, onRevise, goStage, running }) {
  const { t, lang } = useT();
  const [instruction, setInstruction] = useState('');
  const script = project.script;
  const brief = project.brief || {};

  const wps = useMemo(() => {
    const vo = brief.voLang || 'ar-eg';
    return vo.startsWith('ar') ? 2.1 : 2.4;
  }, [brief.voLang]);

  if (!script) {
    return (
      <div className="stack">
        <div className="section-head">
          <div className="grow">
            <h1>{t('٣ · السكربت', '3 · Script')}</h1>
            <div className="section-sub">
              {t('لسه مفيش سكربت. الاستوديو بيكتبه من البريف في خطوة واحدة.', 'No script yet. The studio writes it from the brief in one step.')}
            </div>
          </div>
        </div>
        <Empty icon={<Icon.pen size={26} />} title={t('السكربت فاضي', 'Script is empty')}>
          {t(
            'ارجع للبريف واكتب الفكرة، أو ولّد هنا لو البريف جاهز. هتطلع مشاهد بتوقيت وتعليق صوتي ونص على الشاشة.',
            'Go back to the brief and write the idea, or generate here if the brief is ready. You get timed scenes, voice-over and on-screen text.'
          )}
        </Empty>
        <div className="row gap-8">
          <Btn variant="primary" icon={<Icon.wand size={16} />} disabled={!brief.idea || running} onClick={() => onGenerate('')}>
            {t('اكتب السكربت', 'Write the script')}
          </Btn>
          <Btn variant="ghost" onClick={() => goStage('brief')}>
            {t('ارجع للبريف', 'Back to brief')}
          </Btn>
        </div>
      </div>
    );
  }

  const setScript = (patch) => update((p) => ({ ...p, script: { ...p.script, ...patch } }));
  const updateScene = (idx, patch) =>
    update((p) => {
      const scenes = (p.script.scenes || []).map((s, i) => (i === idx ? { ...s, ...patch } : s));
      let acc = 0;
      const retimed = scenes.map((s, i) => {
        const start = acc;
        acc += Number(s.duration) || 0;
        return { ...s, no: i + 1, start: Math.round(start * 10) / 10 };
      });
      return { ...p, script: { ...p.script, scenes: retimed } };
    });

  const addScene = () =>
    update((p) => {
      const scenes = [...(p.script.scenes || [])];
      const last = scenes[scenes.length - 1];
      const start = last ? (last.start || 0) + (last.duration || 0) : 0;
      scenes.push({
        no: scenes.length + 1,
        start,
        duration: 3,
        vo: '',
        on_screen: '',
        action: '',
        b_roll: '',
        sfx: '',
        shot_type: 'medium',
        camera: 'static',
        transition: 'cut',
      });
      return { ...p, script: { ...p.script, scenes } };
    });

  const removeScene = (idx) =>
    update((p) => {
      const scenes = (p.script.scenes || []).filter((_, i) => i !== idx);
      let acc = 0;
      const retimed = scenes.map((s, i) => {
        const start = acc;
        acc += Number(s.duration) || 0;
        return { ...s, no: i + 1, start: Math.round(start * 10) / 10 };
      });
      return { ...p, script: { ...p.script, scenes: retimed } };
    });

  const moveScene = (idx, dir) =>
    update((p) => {
      const scenes = [...(p.script.scenes || [])];
      const j = idx + dir;
      if (j < 0 || j >= scenes.length) return p;
      const tmp = scenes[idx];
      scenes[idx] = scenes[j];
      scenes[j] = tmp;
      let acc = 0;
      const retimed = scenes.map((s, i) => {
        const start = acc;
        acc += Number(s.duration) || 0;
        return { ...s, no: i + 1, start: Math.round(start * 10) / 10 };
      });
      return { ...p, script: { ...p.script, scenes: retimed } };
    });

  const scenes = script.scenes || [];
  const total = scenes.reduce((a, s) => a + (Number(s.duration) || 0), 0);
  const target = Number(brief.duration) || 30;
  const drift = Math.abs(total - target) > 0.6;
  const totalWords = scenes.reduce((a, s) => a + countWords(s.vo), 0);
  const speakable = Math.round(total * wps);

  return (
    <div className="stack">
      <div className="section-head">
        <div className="grow">
          <h1>{t('٣ · السكربت', '3 · Script')}</h1>
          <div className="section-sub">
            {t(
              'كل حاجة قابلة للتعديل بالضغط. عدّل التعليق الصوتي والتوقيتات لحد ما تحس إنه بيتكلم صح.',
              'Everything is editable in place. Tweak the voice-over and timings until it reads right.'
            )}
          </div>
        </div>
        <div className="row gap-6">
          <Badge tone={drift ? 'paid' : 'free'}>
            {total}s / {target}s
          </Badge>
          <Badge>{scenes.length} {t('لقطة', 'shots')}</Badge>
        </div>
      </div>

      <div className="card card-pad stack">
        <div className="script-head">
          <input
            className="project-name-input title-lg"
            style={{ width: '100%', fontSize: 24 }}
            value={script.title || ''}
            onChange={(e) => setScript({ title: e.target.value })}
            placeholder={t('عنوان الفيديو', 'Video title')}
          />
          <textarea
            className="textarea"
            style={{ minHeight: 46, fontSize: 14 }}
            value={script.logline || ''}
            onChange={(e) => setScript({ logline: e.target.value })}
            placeholder={t('لوغلاين: مين عايز إيه وإيه اللي واقف في طريقه', 'Logline: who wants what, and what stands in the way')}
          />
          <div className="hook-box">
            <div className="tiny muted mb-8" style={{ textTransform: 'uppercase', letterSpacing: '.06em', fontFamily: 'var(--mono)' }}>
              {t('الخطّاف', 'Hook')}
            </div>
            <div contentEditable={false}>
              <textarea
                className="textarea"
                style={{ background: 'transparent', border: '1px solid transparent', padding: 0, fontWeight: 600, fontSize: 15 }}
                value={script.hook ? script.hook.text : ''}
                onChange={(e) => setScript({ hook: { ...(script.hook || {}), text: e.target.value } })}
                placeholder={t('أول 1.5 ثانية', 'The first 1.5 seconds')}
              />
            </div>
            {script.hook && script.hook.why ? <div className="hint">{script.hook.why}</div> : null}
          </div>
        </div>

        <div className="row gap-8 wrap">
          <input
            className="input grow"
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder={t('عدّل السكربت بتعليمات… مثال: خلّي البداية أسرع وقصّر اللقطة 3', 'Revise with an instruction… e.g. faster opening, cut shot 3')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && instruction.trim()) {
                onRevise(instruction);
                setInstruction('');
              }
            }}
          />
          <Btn
            icon={<Icon.spark size={15} />}
            disabled={!instruction.trim() || running}
            onClick={() => {
              onRevise(instruction);
              setInstruction('');
            }}
          >
            {t('عدّل', 'Revise')}
          </Btn>
          <Btn variant="ghost" icon={<Icon.refresh size={15} />} disabled={running} onClick={() => onGenerate(instruction)}>
            {t('أعد التوليد', 'Regenerate')}
          </Btn>
        </div>
      </div>

      <div className="row between wrap gap-8">
        <div className="hint">
          {t(
            `التعليق الصوتي: ${totalWords} كلمة · في ${total} ثانية تقدر تقول حوالي ${speakable} كلمة بسرعة طبيعية.`,
            `Voice-over: ${totalWords} words · in ${total}s you can say about ${speakable} words at a natural pace.`
          )}
          {totalWords > speakable + 6 ? (
            <span style={{ color: 'var(--warn)' }}> {t('— أطول من اللازم، قصّر شوية.', '— too long, trim it.')}</span>
          ) : null}
        </div>
        <div className="row gap-6">
          <Btn size="sm" variant="ghost" icon={<Icon.plus size={14} />} onClick={addScene}>
            {t('لقطة جديدة', 'Add shot')}
          </Btn>
        </div>
      </div>

      <div className="stack">
        {scenes.map((scene, idx) => {
          const words = countWords(scene.vo);
          const budget = Math.round((Number(scene.duration) || 0) * wps);
          return (
            <div className="scene" key={idx}>
              <div className="scene-head">
                <span className="scene-no">#{String(scene.no).padStart(2, '0')}</span>
                <span className="scene-time">
                  {scene.start}s → {(Number(scene.start) || 0) + (Number(scene.duration) || 0)}s
                </span>
                <div className="row gap-6" style={{ marginInlineStart: 8 }}>
                  <input
                    className="input"
                    type="number"
                    min="1"
                    max="30"
                    step="0.5"
                    value={scene.duration}
                    onChange={(e) => updateScene(idx, { duration: Number(e.target.value) || 1 })}
                    style={{ width: 72, padding: '4px 8px', fontFamily: 'var(--mono)', fontSize: 12 }}
                  />
                  <span className="tiny muted">s</span>
                </div>
                <div className="row gap-6 row-end">
                  <Btn size="sm" variant="ghost" icon={<Icon.up size={14} />} onClick={() => moveScene(idx, -1)} title={t('فوق', 'Up')} />
                  <Btn size="sm" variant="ghost" icon={<Icon.down size={14} />} onClick={() => moveScene(idx, 1)} title={t('تحت', 'Down')} />
                  <Btn size="sm" variant="ghost" icon={<Icon.trash size={14} />} onClick={() => removeScene(idx)} title={t('حذف', 'Delete')} />
                </div>
              </div>
              <div className="scene-body">
                <Field className="vo-field full" label={t('التعليق الصوتي', 'Voice-over')}>
                  <textarea
                    className="textarea"
                    value={scene.vo || ''}
                    onChange={(e) => updateScene(idx, { vo: e.target.value })}
                    placeholder={t('الجملة اللي بتتقال', 'What is spoken')}
                  />
                  <span className={`vo-count ${words > budget + 3 ? 'over' : ''}`}>
                    {words} / {budget} {t('كلمة', 'words')}
                  </span>
                </Field>
                <Field label={t('نص على الشاشة', 'On-screen text')}>
                  <input className="input" value={scene.on_screen || ''} onChange={(e) => updateScene(idx, { on_screen: e.target.value })} />
                </Field>
                <Field label={t('الحدث في الكادر', 'Action')}>
                  <textarea className="textarea" style={{ minHeight: 62 }} value={scene.action || ''} onChange={(e) => updateScene(idx, { action: e.target.value })} />
                </Field>
                <Field label={t('تأطير', 'Shot type')}>
                  <input className="input ltr" value={scene.shot_type || ''} onChange={(e) => updateScene(idx, { shot_type: e.target.value })} />
                </Field>
                <Field label={t('كاميرا', 'Camera')}>
                  <input className="input ltr" value={scene.camera || ''} onChange={(e) => updateScene(idx, { camera: e.target.value })} />
                </Field>
                <Field label={t('صوت / مزيكا', 'SFX / music')}>
                  <input className="input" value={scene.sfx || ''} onChange={(e) => updateScene(idx, { sfx: e.target.value })} />
                </Field>
                <Field label={t('انتقال', 'Transition')}>
                  <input className="input ltr" value={scene.transition || ''} onChange={(e) => updateScene(idx, { transition: e.target.value })} />
                </Field>
                <Field label={t('لقطة إضافية', 'B-roll')}>
                  <input className="input" value={scene.b_roll || ''} onChange={(e) => updateScene(idx, { b_roll: e.target.value })} />
                </Field>
              </div>
            </div>
          );
        })}
      </div>

      {script.notes ? (
        <div className="panel">
          <div className="label mb-8">{t('ملاحظات المخرج', "Director's notes")}</div>
          <div className="small" style={{ lineHeight: 1.8 }}>{script.notes}</div>
        </div>
      ) : null}

      <div className="row between wrap gap-8">
        <Btn variant="ghost" onClick={() => goStage('reference')}>
          {t('رجوع', 'Back')}
        </Btn>
        <Btn variant="primary" icon={<Icon.wand size={16} />} onClick={() => goStage('prompt')}>
          {t('التالي: البرومبت الاحترافي', 'Next: pro video prompt')}
        </Btn>
      </div>
    </div>
  );
}
