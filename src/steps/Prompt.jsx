import React, { useMemo, useState } from 'react';
import { Icon, Btn, Badge, Field, CopyBtn, Collapse, Empty } from '../ui';
import { useT } from '../lib/i18n';
import { TARGETS, formatShot, masterPromptText } from '../lib/prompts';

export default function PromptStep({ project, update, onGenerate, onRevise, goStage, running }) {
  const { t } = useT();
  const [instruction, setInstruction] = useState('');
  const [editMaster, setEditMaster] = useState(false);
  const pack = project.prompt;
  const target = project.promptTarget || 'veo3';
  const targetInfo = TARGETS.find((x) => x.id === target) || TARGETS[0];

  const masterText = useMemo(() => (pack ? masterPromptText(pack, project.brief, target) : ''), [pack, project.brief, target]);

  const setPack = (patch) => update((p) => ({ ...p, prompt: { ...p.prompt, ...patch } }));
  const setShot = (idx, patch) =>
    update((p) => ({ ...p, prompt: { ...p.prompt, shots: p.prompt.shots.map((s, i) => (i === idx ? { ...s, ...patch } : s)) } }));

  if (!pack) {
    return (
      <div className="stack">
        <div className="section-head">
          <div className="grow">
            <h1>{t('٤ · البرومبت الاحترافي', '4 · Professional video prompt')}</h1>
            <div className="section-sub">
              {t(
                'بيحوّل السكربت لبرومبتات جاهزة للصق في Veo أو Sora أو Runway أو Kling، بصياغة كل موديل.',
                'Turns the script into ready-to-paste prompts for Veo, Sora, Runway or Kling, in each model\'s own syntax.'
              )}
            </div>
          </div>
        </div>
        <Empty icon={<Icon.wand size={26} />} title={t('لسه مفيش برومبت', 'No prompt yet')}>
          {project.script
            ? t('السكربت جاهز — اضغط الزرار وهنبني البرومبت الرئيسي وبرومبت لكل لقطة.', 'The script is ready. Press the button to build the master prompt and one per shot.')
            : t('محتاج سكربت الأول. ارجع لخطوة السكربت.', 'You need a script first. Go back to the script step.')}
        </Empty>
        <div className="row gap-8">
          <Btn variant="primary" icon={<Icon.wand size={16} />} disabled={!project.script || running} onClick={() => onGenerate('')}>
            {t('ابني البرومبت', 'Build the prompt')}
          </Btn>
          <Btn variant="ghost" onClick={() => goStage('script')}>
            {t('السكربت', 'Script')}
          </Btn>
        </div>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="section-head">
        <div className="grow">
          <h1>{t('٤ · البرومبت الاحترافي', '4 · Professional video prompt')}</h1>
          <div className="section-sub">
            {t(
              'البرومبت الرئيسي هو "الإنجيل البصري" للفيديو. تحته برومبت لكل لقطة بصياغة الموديل اللي اخترته.',
              'The master prompt is the visual bible of the video. Below it, one prompt per shot in your chosen model\'s syntax.'
            )}
          </div>
        </div>
        <Badge tone="accent">{targetInfo.label}</Badge>
      </div>

      <div className="card card-pad stack">
        <Field label={t('الموديل المستهدف', 'Target model')} hint={t('الصياغة بتتغير حسب الموديل: Veo بيحب وصف سينمائي، Runway بيحب كاميرا مختصرة، Kling عايز نيجاتيف.', 'Wording adapts per model: Veo wants cinematic prose, Runway wants short camera direction, Kling wants a negative prompt.')}>
          <div className="chips">
            {TARGETS.map((tg) => (
              <button
                key={tg.id}
                type="button"
                className={`chip ${target === tg.id ? 'is-on' : ''}`}
                onClick={() => update({ promptTarget: tg.id })}
              >
                {tg.label}
              </button>
            ))}
          </div>
        </Field>

        <div className="row gap-8 wrap">
          <input
            className="input grow"
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder={t('عدّل البرومبت… مثال: إضاءة ليلية نيون، وكاميرا هاند هيلد', 'Revise… e.g. neon night lighting, handheld camera')}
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

      <div className="card card-pad stack">
        <div className="row between wrap gap-8">
          <h2 style={{ fontSize: 16 }}>{t('البرومبت الرئيسي', 'Master prompt')}</h2>
          <div className="row gap-6">
            <Btn size="sm" variant="ghost" icon={<Icon.pen size={14} />} onClick={() => setEditMaster((v) => !v)}>
              {editMaster ? t('خلصت', 'Done') : t('تعديل', 'Edit')}
            </Btn>
            <CopyBtn text={masterText} label={t('انسخ', 'Copy')} copiedLabel={t('اتنسخ', 'Copied')} />
          </div>
        </div>
        {editMaster ? (
          <textarea
            className="textarea ltr"
            style={{ minHeight: 150, fontFamily: 'var(--mono)', fontSize: 12.5 }}
            value={pack.master || ''}
            onChange={(e) => setPack({ master: e.target.value })}
          />
        ) : (
          <div className="master-box">{masterText || '—'}</div>
        )}

        {pack.negative ? (
          <div className="panel">
            <div className="row between mb-8">
              <span className="label">{t('النيجاتيف', 'Negative prompt')}</span>
              <CopyBtn text={pack.negative} label={t('انسخ', 'Copy')} copiedLabel={t('اتنسخ', 'Copied')} />
            </div>
            <div className="spec-val ltr" style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>
              {pack.negative}
            </div>
          </div>
        ) : null}
      </div>

      {pack.spec && Object.values(pack.spec).some(Boolean) ? (
        <div className="card card-pad stack">
          <h2 style={{ fontSize: 16 }}>{t('مواصفات التصوير', 'Shooting spec')}</h2>
          <div className="spec-grid">
            {Object.entries(pack.spec)
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div className="spec-item" key={k}>
                  <div className="spec-key">{k}</div>
                  <div className="spec-val">{v}</div>
                </div>
              ))}
          </div>
        </div>
      ) : null}

      <div className="stack">
        <div className="row between">
          <h2 style={{ fontSize: 16 }}>
            {t('برومبتات اللقطات', 'Shot prompts')} <span className="muted small">· {targetInfo.label}</span>
          </h2>
          <CopyBtn
            text={() => (pack.shots || []).map((s) => `— Shot ${s.no} —\n${formatShot(target, s, pack, project.brief)}`).join('\n\n')}
            label={t('انسخ الكل', 'Copy all')}
            copiedLabel={t('اتنسخ', 'Copied')}
          />
        </div>
        {(pack.shots || []).map((shot, idx) => (
          <div className="card card-pad stack" key={idx}>
            <div className="row between wrap gap-8">
              <div className="row gap-8 items-center">
                <span className="scene-no">#{String(shot.no).padStart(2, '0')}</span>
                <Badge>{shot.duration}s</Badge>
                {shot.camera ? <span className="tiny muted ltr">{shot.camera}</span> : null}
              </div>
              <CopyBtn text={formatShot(target, shot, pack, project.brief)} label={t('انسخ', 'Copy')} copiedLabel={t('اتنسخ', 'Copied')} />
            </div>
            <div className="prompt-out">{formatShot(target, shot, pack, project.brief) || '—'}</div>
            <Collapse title={t('تعديل البرومبت الخام', 'Edit the raw prompt')}>
              <Field label={t('البرومبت', 'Prompt')}>
                <textarea
                  className="textarea ltr"
                  style={{ minHeight: 120, fontFamily: 'var(--mono)', fontSize: 12.5 }}
                  value={shot.prompt || ''}
                  onChange={(e) => setShot(idx, { prompt: e.target.value })}
                />
              </Field>
              <Field label={t('نيجاتيف اللقطة', 'Shot negative')}>
                <input className="input ltr" value={shot.negative || ''} onChange={(e) => setShot(idx, { negative: e.target.value })} />
              </Field>
            </Collapse>
          </div>
        ))}
      </div>

      {pack.notes ? (
        <div className="panel">
          <div className="label mb-8">{t('ملاحظات التكييف', 'Adaptation notes')}</div>
          <div className="small" style={{ lineHeight: 1.8 }}>{pack.notes}</div>
        </div>
      ) : null}

      <Collapse title={t('المواصفات كـ JSON', 'Spec as JSON')} right={<CopyBtn text={JSON.stringify(pack, null, 2)} label={t('انسخ', 'Copy')} copiedLabel={t('اتنسخ', 'Copied')} />}>
        <pre className="prompt-out" style={{ margin: 0 }}>{JSON.stringify(pack, null, 2)}</pre>
      </Collapse>

      <div className="row between wrap gap-8">
        <Btn variant="ghost" onClick={() => goStage('script')}>
          {t('رجوع', 'Back')}
        </Btn>
        <Btn variant="primary" icon={<Icon.image size={16} />} onClick={() => goStage('storyboard')}>
          {t('التالي: الستوري بورد', 'Next: storyboard')}
        </Btn>
      </div>
    </div>
  );
}
