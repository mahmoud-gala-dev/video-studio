import React, { useState } from 'react';
import { Icon, Btn, Badge, Field, CopyBtn, Collapse, Empty } from '../ui';
import { useT } from '../lib/i18n';
import { fallbackKeyframePrompt } from '../lib/prompts';

export default function Storyboard({
  project,
  update,
  onGenerate,
  onRevise,
  goStage,
  running,
  frames,
  genKeyframe,
  genAllKeyframes,
  imgBusy,
  imageModelId,
  openSettings,
}) {
  const { t, lang } = useT();
  const [instruction, setInstruction] = useState('');
  const board = project.storyboard;
  const brief = project.brief || {};

  if (!board) {
    return (
      <div className="stack">
        <div className="section-head">
          <div className="grow">
            <h1>{t('٥ · الستوري بورد', '5 · Storyboard')}</h1>
            <div className="section-sub">
              {t(
                'لقطة بلقطة: تأطير، حركة كاميرا، حدث، صوت، وبرومبت صورة لكل كادر.',
                'Shot by shot: framing, camera move, action, sound, and an image prompt for every keyframe.'
              )}
            </div>
          </div>
        </div>
        <Empty icon={<Icon.image size={26} />} title={t('لسه مفيش ستوري بورد', 'No storyboard yet')}>
          {project.script
            ? t('اضغط الزرار وهنقسم الفيديو للقطات ونكتب برومبت كادر لكل واحدة.', 'Press the button and the video is split into shots with a keyframe prompt for each.')
            : t('محتاج سكربت الأول.', 'You need a script first.')}
        </Empty>
        <div className="row gap-8">
          <Btn variant="primary" icon={<Icon.wand size={16} />} disabled={!project.script || running} onClick={() => onGenerate('')}>
            {t('ارسم الستوري بورد', 'Build the storyboard')}
          </Btn>
          <Btn variant="ghost" onClick={() => goStage('script')}>
            {t('السكربت', 'Script')}
          </Btn>
        </div>
      </div>
    );
  }

  const setBoard = (patch) => update((p) => ({ ...p, storyboard: { ...p.storyboard, ...patch } }));
  const setShot = (idx, patch) =>
    update((p) => ({
      ...p,
      storyboard: { ...p.storyboard, shots: p.storyboard.shots.map((s, i) => (i === idx ? { ...s, ...patch } : s)) },
    }));

  const addShot = () =>
    update((p) => ({
      ...p,
      storyboard: {
        ...p.storyboard,
        shots: [
          ...(p.storyboard.shots || []),
          {
            no: (p.storyboard.shots || []).length + 1,
            duration: 3,
            framing: 'medium',
            move: 'static',
            action: '',
            dialogue: '',
            sfx: '',
            transition: 'cut',
            keyframe_prompt: '',
            notes: '',
          },
        ],
      },
    }));

  const removeShot = (idx) =>
    update((p) => ({
      ...p,
      storyboard: {
        ...p.storyboard,
        shots: (p.storyboard.shots || []).filter((_, i) => i !== idx).map((s, i) => ({ ...s, no: i + 1 })),
      },
    }));

  const shots = board.shots || [];
  const total = shots.reduce((a, s) => a + (Number(s.duration) || 0), 0);
  const withFrames = shots.filter((_, i) => frames[`i${i}`]).length;

  const askBatch = () => {
    const ok = window.confirm(
      t(
        'توليد الكادرات بيستخدم نماذج صور مدفوعة على OpenRouter (مفيش نماذج صور مجانية حاليًا). كل كادر بيتحسب على مفتاحك. نكمل؟',
        'Generating keyframes uses paid image models on OpenRouter (there are no free image models right now). Each frame bills your key. Continue?'
      )
    );
    if (ok) genAllKeyframes();
  };

  return (
    <div className="stack">
      <div className="section-head no-print">
        <div className="grow">
          <h1>{t('٥ · الستوري بورد', '5 · Storyboard')}</h1>
          <div className="section-sub">
            {t(
              'كل كارت = لقطة. تقدر تعدّل أي حقل، تولّد الكادر بالذكاء الاصطناعي، أو تنسخ البرومبت لأي أداة صور.',
              'Each card is a shot. Edit any field, generate the frame with AI, or copy the prompt into any image tool.'
            )}
          </div>
        </div>
        <div className="row gap-6">
          <Badge>{shots.length} {t('لقطة', 'shots')}</Badge>
          <Badge tone={withFrames ? 'free' : 'paid'}>
            {withFrames}/{shots.length} {t('كادر', 'frames')}
          </Badge>
          <Badge>{total}s</Badge>
        </div>
      </div>

      <div className="card card-pad stack no-print">
        <div className="row gap-8 wrap">
          <input
            className="input grow"
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder={t('عدّل الستوري بورد… مثال: زوّد لقطة ماكرو للتفاصيل', 'Revise the board… e.g. add a macro detail shot')}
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

        <div className="row gap-8 wrap">
          <Btn icon={<Icon.image size={15} />} onClick={askBatch} disabled={!!imgBusy}>
            {imgBusy ? t('بيولّد…', 'Generating…') : t('ولّد كل الكادرات', 'Generate all keyframes')}
          </Btn>
          <Btn variant="ghost" icon={<Icon.settings size={15} />} onClick={() => openSettings({ tab: 'models' })}>
            {imageModelId ? <span className="mono tiny">{imageModelId}</span> : t('اختار نموذج صور', 'Pick an image model')}
          </Btn>
          <Btn variant="ghost" icon={<Icon.plus size={15} />} onClick={addShot}>
            {t('لقطة', 'Add shot')}
          </Btn>
          <Btn variant="ghost" icon={<Icon.print size={15} />} onClick={() => window.print()} className="row-end">
            {t('طباعة / PDF', 'Print / PDF')}
          </Btn>
        </div>
      </div>

      {board.style_bible ? (
        <div className="card card-pad stack">
          <div className="row between wrap gap-8">
            <h2 style={{ fontSize: 16 }}>{t('المرجع البصري', 'Style bible')}</h2>
            {board.palette && board.palette.length ? (
              <div className="palette">
                {board.palette.map((c, i) => (
                  <span key={i} className="swatch" style={{ background: c }} title={c} />
                ))}
              </div>
            ) : null}
          </div>
          <textarea
            className="textarea no-print"
            style={{ minHeight: 70, fontSize: 13.5 }}
            rows={Math.min(10, Math.max(3, Math.ceil((board.style_bible || '').length / 70)))}
            value={board.style_bible}
            onChange={(e) => setBoard({ style_bible: e.target.value })}
          />
          <div className="print-only bible-print">{board.style_bible}</div>
        </div>
      ) : null}

      <div className="print-only" style={{ marginBottom: 12 }}>
        <h2 style={{ fontSize: 20 }}>{project.script ? project.script.title : project.name}</h2>
        <div className="small">
          {brief.duration || 30}s · {brief.aspect || '9:16'} · {t('ستوري بورد', 'Storyboard')} · {shots.length} {t('لقطة', 'shots')}
        </div>
      </div>

      <div className="board-grid">
        {shots.map((shot, idx) => {
          const frame = frames[`i${idx}`];
          const keyPrompt = shot.keyframe_prompt || fallbackKeyframePrompt(shot, project.prompt, brief);
          const busy = imgBusy === `i${idx}`;
          return (
            <div className="shot" key={idx}>
              <div className="shot-frame">
                {frame ? (
                  <img src={frame} alt={`shot ${shot.no}`} />
                ) : (
                  <div className="shot-frame-ph">
                    <Icon.image size={22} />
                    <span>{t('مفيش كادر', 'No keyframe yet')}</span>
                    <span className="tiny">
                      {shot.framing || ''} {shot.move ? `· ${shot.move}` : ''}
                    </span>
                  </div>
                )}
                <div className="shot-badge">
                  <Badge tone="accent">#{String(shot.no).padStart(2, '0')}</Badge>
                  <Badge>{shot.duration}s</Badge>
                </div>
                <div className="shot-frame-actions no-print">
                  <Btn
                    size="sm"
                    variant="primary"
                    icon={busy ? <span className="spinner" /> : <Icon.spark size={14} />}
                    disabled={busy || !!imgBusy}
                    onClick={() => genKeyframe(idx)}
                    title={t('ولّد الكادر', 'Generate keyframe')}
                  />
                  {frame ? (
                    <a
                      className="btn btn-sm btn-ghost"
                      href={frame}
                      download={`shot-${shot.no}.jpg`}
                      title={t('نزّل', 'Download')}
                    >
                      <Icon.download size={14} />
                    </a>
                  ) : null}
                </div>
              </div>

              <div className="shot-body">
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <Field label={t('تأطير', 'Framing')}>
                    <input className="input ltr" style={{ padding: '6px 8px', fontSize: 12 }} value={shot.framing || ''} onChange={(e) => setShot(idx, { framing: e.target.value })} />
                  </Field>
                  <Field label={t('حركة', 'Move')}>
                    <input className="input ltr" style={{ padding: '6px 8px', fontSize: 12 }} value={shot.move || ''} onChange={(e) => setShot(idx, { move: e.target.value })} />
                  </Field>
                </div>
                <Field label={t('الحدث', 'Action')}>
                  <textarea
                    className="textarea"
                    style={{ minHeight: 58, fontSize: 12.5 }}
                    value={shot.action || ''}
                    onChange={(e) => setShot(idx, { action: e.target.value })}
                  />
                </Field>
                <Field label={t('الصوت / التعليق', 'Audio / dialogue')}>
                  <textarea
                    className="textarea"
                    style={{ minHeight: 46, fontSize: 12.5 }}
                    value={shot.dialogue || ''}
                    onChange={(e) => setShot(idx, { dialogue: e.target.value })}
                  />
                </Field>
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <Field label="SFX">
                    <input className="input" style={{ padding: '6px 8px', fontSize: 12 }} value={shot.sfx || ''} onChange={(e) => setShot(idx, { sfx: e.target.value })} />
                  </Field>
                  <Field label={t('انتقال', 'Transition')}>
                    <input className="input ltr" style={{ padding: '6px 8px', fontSize: 12 }} value={shot.transition || ''} onChange={(e) => setShot(idx, { transition: e.target.value })} />
                  </Field>
                </div>

                <div className="no-print">
                <Collapse
                  title={t('برومبت الكادر', 'Keyframe prompt')}
                  right={<CopyBtn text={keyPrompt} label="" copiedLabel="" />}
                >
                  <textarea
                    className="textarea ltr"
                    style={{ minHeight: 110, fontFamily: 'var(--mono)', fontSize: 11.5 }}
                    value={shot.keyframe_prompt || ''}
                    onChange={(e) => setShot(idx, { keyframe_prompt: e.target.value })}
                    placeholder={keyPrompt}
                  />
                  <div className="hint mt-8">
                    {t('لو فاضي، الاستوديو بيستخدم البرومبت البديل المبني على اللقطة.', 'If empty, the studio falls back to a prompt built from the shot.')}
                  </div>
                </Collapse>
                </div>

                <div className="print-only shot-kf">
                  <b>Keyframe prompt</b>
                  <div>{keyPrompt}</div>
                </div>

                <div className="row between no-print" style={{ marginTop: 'auto', paddingTop: 4 }}>
                  <span className="tiny muted">
                    {shot.notes ? shot.notes.slice(0, 60) : ''}
                  </span>
                  <Btn size="sm" variant="ghost" icon={<Icon.trash size={13} />} onClick={() => removeShot(idx)} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {board.notes ? (
        <div className="panel">
          <div className="label mb-8">{t('ملاحظات الإنتاج', 'Production notes')}</div>
          <div className="small" style={{ lineHeight: 1.8 }}>{board.notes}</div>
        </div>
      ) : null}

      <div className="row between wrap gap-8 no-print">
        <Btn variant="ghost" onClick={() => goStage('prompt')}>
          {t('رجوع', 'Back')}
        </Btn>
        <Btn variant="primary" icon={<Icon.download size={16} />} onClick={() => goStage('export')}>
          {t('التالي: التصدير', 'Next: export')}
        </Btn>
      </div>
    </div>
  );
}
