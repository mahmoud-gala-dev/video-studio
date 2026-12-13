import React, { useMemo, useState } from 'react';
import { Icon, Btn, Badge, Field, Modal, ModelPicker, Select, Spinner } from './ui';
import { useT } from './lib/i18n';
import { formatPrice } from './lib/openrouter';
import * as store from './lib/storage';

function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="row between" style={{ cursor: 'pointer', gap: 14, alignItems: 'flex-start' }}>
      <span className="grow">
        <span style={{ fontSize: 13.5, fontWeight: 600 }}>{label}</span>
        {hint ? <span className="hint" style={{ display: 'block' }}>{hint}</span> : null}
      </span>
      <span
        onClick={(e) => {
          e.preventDefault();
          onChange(!checked);
        }}
        style={{
          width: 42,
          height: 24,
          borderRadius: 99,
          background: checked ? 'var(--accent)' : 'var(--panel-3)',
          border: '1px solid ' + (checked ? 'transparent' : 'var(--line)'),
          position: 'relative',
          flex: 'none',
          transition: 'background .15s ease',
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: 2,
            insetInlineStart: checked ? 20 : 2,
            width: 18,
            height: 18,
            borderRadius: 99,
            background: '#fff',
            transition: 'inset-inline-start .15s ease',
          }}
        />
      </span>
    </label>
  );
}

const ROLE_INFO = [
  {
    key: 'script',
    ar: 'كتابة السكربت',
    en: 'Script writer',
    arh: 'يقدر يكتب عربي وإنجليزي. اختار نموذج قوي في اللغة.',
    enh: 'Writes in Arabic and English. Pick a strong language model.',
  },
  {
    key: 'prompt',
    ar: 'هندسة البرومبت',
    en: 'Prompt engineer',
    arh: 'يحوّل السكربت لبرومبتات لقطات دقيقة.',
    enh: 'Turns the script into precise shot prompts.',
  },
  {
    key: 'storyboard',
    ar: 'الستوري بورد',
    en: 'Storyboard',
    arh: 'يبني اللقطات وبرومبتات الكادرات.',
    enh: 'Builds the shot list and keyframe prompts.',
  },
  {
    key: 'analysis',
    ar: 'تحليل الفيديو والمراجع',
    en: 'Video / reference analysis',
    arh: 'لازم يقبل فيديو كمدخل (video input).',
    enh: 'Must accept video input.',
  },
  {
    key: 'image',
    ar: 'توليد الكادرات (صور)',
    en: 'Keyframe images',
    arh: 'من قائمة نماذج الصور. مفيش نماذج صور مجانية حاليًا على OpenRouter.',
    enh: 'From the image models list. No free image models on OpenRouter right now.',
  },
];

export default function Settings({
  settings,
  setSettings,
  tab,
  setTab,
  onClose,
  models,
  textModels,
  videoModels,
  imageModels,
  modelsMeta,
  reloadModels,
  keyState,
  checkKey,
  projects,
  setProjects,
  setActiveId,
  showToast,
}) {
  const { t, lang } = useT();
  const [showKey, setShowKey] = useState(false);
  const [keyDraft, setKeyDraft] = useState(settings.apiKey || '');

  const set = (patch) => setSettings((s) => ({ ...s, ...patch }));

  const keyData = keyState && keyState.data;
  const freeReq = keyData && keyData.free_model_daily_requests;

  const modelMeta = (m) => `${formatPrice(m)} · ${m.ctx ? `${Math.round(m.ctx / 1000)}k` : '?'}`;

  const textPickerModels = useMemo(() => {
    const list = textModels && textModels.length ? textModels : models;
    return [...list].sort((a, b) => (a.free === b.free ? b.ctx - a.ctx : a.free ? -1 : 1));
  }, [textModels, models]);

  const exportAll = () => {
    const blob = new Blob([JSON.stringify(projects, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `video-studio-projects-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    showToast(t('تم تنزيل نسخة من كل المشاريع', 'All projects downloaded'), 'ok');
  };

  const clearAll = () => {
    const ok = window.confirm(
      t('هتمسح كل المشاريع والإعدادات من المتصفح. مفيش رجوع.', 'This deletes every project and setting from this browser. It cannot be undone.')
    );
    if (!ok) return;
    localStorage.removeItem('vs.projects.v1');
    localStorage.removeItem('vs.settings.v1');
    localStorage.removeItem('vs.active.v1');
    localStorage.removeItem('vs.models.cache.v1');
    localStorage.removeItem('vs.imagemodels.cache.v1');
    const fresh = store.emptyProject(t('مشروع جديد', 'New project'));
    setProjects([fresh]);
    setActiveId(fresh.id);
    setSettings({ ...store.DEFAULT_SETTINGS });
    showToast(t('تم المسح', 'Cleared'), 'ok');
    onClose();
  };

  const saveKey = () => {
    const clean = keyDraft.trim();
    set({ apiKey: clean });
    if (clean) showToast(t('تم حفظ المفتاح في المتصفح', 'Key saved in this browser'), 'ok');
  };

  return (
    <Modal
      title={t('الإعدادات', 'Settings')}
      subtitle={t('كل حاجة بتتخزن على جهازك. المفتاح بيتبعت لـ OpenRouter بس.', 'Everything stays on your device. The key is sent only to OpenRouter.')}
      onClose={onClose}
      footer={
        <>
          <Btn variant="primary" onClick={onClose}>
            {t('تمام', 'Done')}
          </Btn>
          <span className="hint grow">
            {t('الاستوديو بيشتغل بالكامل في المتصفح، مفيش سيرفر بيشوف مفتاحك.', 'The studio runs entirely in your browser; no server ever sees your key.')}
          </span>
        </>
      }
    >
      <div className="tabs">
        {[
          ['key', t('المفتاح', 'API key')],
          ['models', t('النماذج', 'Models')],
          ['advanced', t('متقدم', 'Advanced')],
          ['data', t('البيانات', 'Data')],
        ].map(([id, label]) => (
          <button key={id} type="button" className={`tab ${tab === id ? 'is-on' : ''}`} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'key' ? (
        <div className="stack">
          <Field
            label={t('مفتاح OpenRouter', 'OpenRouter API key')}
            hint={t(
              'المفتاح بيتخزن في localStorage على جهازك وبس، ومش بيتبعت لأي حاجة غير openrouter.ai. اعمل مفتاح مخصص للاستوديو من صفحة المفاتيح وحط له حد صرف.',
              'The key is stored in this browser only and is sent only to openrouter.ai. Create a dedicated key on the keys page and set a spend limit on it.'
            )}
          >
            <div className="row gap-6">
              <input
                className="input grow"
                type={showKey ? 'text' : 'password'}
                value={keyDraft}
                placeholder="sk-or-v1-…"
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => setKeyDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && saveKey()}
                style={{ fontFamily: 'var(--mono)', direction: 'ltr' }}
              />
              <Btn size="sm" variant="ghost" onClick={() => setShowKey((v) => !v)}>
                {showKey ? t('إخفاء', 'Hide') : t('إظهار', 'Show')}
              </Btn>
              <Btn size="sm" variant="primary" onClick={saveKey}>
                {t('حفظ', 'Save')}
              </Btn>
            </div>
          </Field>

          <div className="row gap-8">
            <Btn size="sm" icon={<Icon.refresh size={15} />} onClick={checkKey} disabled={keyState && keyState.loading}>
              {keyState && keyState.loading ? t('بيفحص…', 'Checking…') : t('اختبر المفتاح', 'Test key')}
            </Btn>
            <a className="link small" href="https://openrouter.ai/settings/keys" target="_blank" rel="noreferrer">
              {t('اعمل مفتاح جديد', 'Create a new key')} ↗
            </a>
          </div>

          {keyState && keyState.error ? (
            <div className="panel" style={{ borderColor: 'rgba(251,113,133,.45)' }}>
              <div className="small" style={{ color: 'var(--danger)' }}>{keyState.error}</div>
            </div>
          ) : null}

          {keyData ? (
            <div className="panel">
              <div className="row between mb-8">
                <strong style={{ fontSize: 13.5 }}>{t('حالة المفتاح', 'Key status')}</strong>
                <Badge tone={keyData.is_free_tier ? 'paid' : 'free'}>
                  {keyData.is_free_tier ? t('حساب مجاني', 'free tier') : t('فيه رصيد', 'credited')}
                </Badge>
              </div>
              <div className="grid grid-3">
                {freeReq ? (
                  <div className="spec-item">
                    <div className="spec-key">{t('طلبات مجانية النهاردة', 'free requests today')}</div>
                    <div className="spec-val">
                      {freeReq.used} / {freeReq.limit} · {t('باقي', 'left')} {freeReq.remaining}
                    </div>
                  </div>
                ) : null}
                <div className="spec-item">
                  <div className="spec-key">{t('رصيد المفتاح', 'key limit')}</div>
                  <div className="spec-val">{keyData.limit_remaining != null ? `$${keyData.limit_remaining.toFixed(2)}` : t('غير محدود', 'unlimited')}</div>
                </div>
                <div className="spec-item">
                  <div className="spec-key">{t('الاستهلاك الشهري', 'monthly usage')}</div>
                  <div className="spec-val">{keyData.usage_monthly != null ? `$${Number(keyData.usage_monthly).toFixed(3)}` : '-'}</div>
                </div>
              </div>
              <div className="hint mt-8">
                {t(
                  'النماذج المجانية: 20 طلب في الدقيقة و50 طلب في اليوم. لو شحنت 10 كريدت أو أكتر الحد اليومي يبقى 1000.',
                  'Free models: 20 requests per minute and 50 per day. With 10+ credits purchased the daily cap becomes 1000.'
                )}
              </div>
            </div>
          ) : null}

          <div className="panel panel-quiet">
            <div className="small" style={{ lineHeight: 1.8 }}>
              {t(
                'ملاحظة: النماذج المجانية على OpenRouter قد تستخدم النصوص المُرسلة في التدريب. ماتحطش أسرار أو بيانات عملاء في البريف لو ده يقلقك.',
                'Note: free OpenRouter models may use submitted text for training. Avoid putting secrets or client data in the brief if that matters to you.'
              )}
            </div>
          </div>
        </div>
      ) : null}

      {tab === 'models' ? (
        <div className="stack">
          <div className="row between wrap gap-8">
            <div>
              <strong style={{ fontSize: 13.5 }}>{t('قائمة النماذج الحية', 'Live model list')}</strong>
              <div className="hint">
                {modelsMeta && modelsMeta.loading
                  ? t('بيحمّل من OpenRouter…', 'Loading from OpenRouter…')
                  : modelsMeta && modelsMeta.ts
                  ? t(
                      `${models.length} نموذج · آخر تحديث ${new Date(modelsMeta.ts).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB')}`,
                      `${models.length} models · updated ${new Date(modelsMeta.ts).toLocaleString('en-GB')}`
                    )
                  : t('مش متاح', 'Unavailable')}
              </div>
            </div>
            <Btn size="sm" icon={<Icon.refresh size={15} />} onClick={reloadModels} disabled={modelsMeta && modelsMeta.loading}>
              {t('تحديث', 'Refresh')}
            </Btn>
          </div>

          {modelsMeta && modelsMeta.error ? (
            <div className="small" style={{ color: 'var(--warn)' }}>{modelsMeta.error}</div>
          ) : null}

          <Toggle
            checked={settings.freeOnly}
            onChange={(v) => set({ freeOnly: v })}
            label={t('اعرض النماذج المجانية بس', 'Show free models only')}
            hint={t(
              'القوائم بتتفلتر على النماذج اللي سعرها صفر. اقفل الخيار لو عايز تشوف المدفوع كمان.',
              'Pickers are filtered to zero-price models. Turn it off to see paid models too.'
            )}
          />

          <hr className="divider" />

          {ROLE_INFO.map((role) => {
            const pool =
              role.key === 'image' ? imageModels : role.key === 'analysis' ? videoModels && videoModels.length ? videoModels : textPickerModels : textPickerModels;
            return (
              <Field key={role.key} label={t(role.ar, role.en)} hint={t(role.arh, role.enh)}>
                <ModelPicker
                  value={settings.models[role.key]}
                  onChange={(id) => set({ models: { ...settings.models, [role.key]: id } })}
                  models={pool}
                  renderMeta={modelMeta}
                  placeholder={t('اختار نموذج', 'Pick a model')}
                  emptyText={t('مفيش نماذج مطابقة. اقفل "مجاني بس" أو اضغط تحديث.', 'No matching models. Turn off "free only" or refresh.')}
                />
              </Field>
            );
          })}

          <hr className="divider" />

          <Field
            label={t('نماذج بديلة (احتياطي)', 'Fallback models')}
            hint={t(
              'لو النموذج الأساسي رجّع خطأ أو تجاوز الحد، الاستوديو بيجرب اللي بعده تلقائيًا.',
              'If the main model errors out or is rate limited, the studio tries the next one automatically.'
            )}
          >
            <div className="stack" style={{ gap: 8 }}>
              {[0, 1].map((i) => (
                <ModelPicker
                  key={i}
                  value={(settings.fallbacks || [])[i] || ''}
                  onChange={(id) => {
                    const next = [...(settings.fallbacks || [])];
                    next[i] = id;
                    set({ fallbacks: next.filter(Boolean) });
                  }}
                  models={textPickerModels}
                  renderMeta={modelMeta}
                  placeholder={i === 0 ? t('بديل أول', 'First fallback') : t('بديل تاني', 'Second fallback')}
                  emptyText="—"
                />
              ))}
            </div>
          </Field>

          <div className="panel panel-quiet">
            <div className="hint">
              {t(
                'نصيحة: سيب نماذج السكربت والبرومبت والستوري بورد على نفس النموذج القوي، وخلي تحليل الفيديو على نموذج بيقبل فيديو (زي اللي في فلتر video input).',
                'Tip: keep script, prompt and storyboard on the same strong model, and keep video analysis on a model that accepts video input.'
              )}
            </div>
          </div>
        </div>
      ) : null}

      {tab === 'advanced' ? (
        <div className="stack">
          <Field label={t('درجة الإبداع (temperature)', 'Creativity (temperature)')} hint={t('0.6 = ملتزم بالبريف، 1.1 = أجرأ', '0.6 = faithful to the brief, 1.1 = bolder')}>
            <div className="row gap-12">
              <input
                type="range"
                min="0"
                max="1.4"
                step="0.05"
                value={settings.temperature}
                onChange={(e) => set({ temperature: Number(e.target.value) })}
                className="grow"
              />
              <Badge>{Number(settings.temperature).toFixed(2)}</Badge>
            </div>
          </Field>

          <Field label={t('أقصى طول للرد (tokens)', 'Max reply tokens')} hint={t('السكربت والستوري بورد محتاجين 3000-6000.', 'Scripts and storyboards need 3000-6000.')}>
            <input
              className="input"
              type="number"
              min="500"
              max="32000"
              step="500"
              value={settings.maxTokens}
              onChange={(e) => set({ maxTokens: Number(e.target.value) || 4000 })}
              style={{ direction: 'ltr', fontFamily: 'var(--mono)' }}
            />
          </Field>

          <Toggle
            checked={settings.stream}
            onChange={(v) => set({ stream: v })}
            label={t('اعرض الرد وهو بيتكتب', 'Stream the reply live')}
            hint={t('بيخليك تشوف النموذج بيشتغل بدل ما تستنى في السكات.', 'Shows the model thinking instead of a silent wait.')}
          />

          <Field
            label={t('طريقة إرسال الفيديو', 'Video request transport')}
            hint={t(
              'OpenRouter بيوثّق الفيديو على Responses API. لو المزوّد رفض، جرّب chat completions.',
              'OpenRouter documents video through the Responses API. If a provider rejects it, try chat completions.'
            )}
          >
            <Select
              value={settings.videoTransport}
              onChange={(v) => set({ videoTransport: v })}
              options={[
                { value: 'responses', label: t('Responses API (موصى به)', 'Responses API (recommended)') },
                { value: 'chat', label: t('Chat completions', 'Chat completions') },
              ]}
            />
          </Field>

          <hr className="divider" />
          <Field label={t('لغة الواجهة', 'Interface language')}>
            <Select
              value={settings.lang}
              onChange={(v) => set({ lang: v })}
              options={[
                { value: 'ar', label: 'العربية' },
                { value: 'en', label: 'English' },
              ]}
            />
          </Field>
        </div>
      ) : null}

      {tab === 'data' ? (
        <div className="stack">
          <div className="row gap-8 wrap">
            <Btn size="sm" icon={<Icon.download size={15} />} onClick={exportAll}>
              {t('نزّل كل المشاريع (JSON)', 'Export all projects')}
            </Btn>
            <Btn size="sm" icon={<Icon.alert size={15} />} variant="danger" onClick={clearAll}>
              {t('امسح كل البيانات', 'Clear all data')}
            </Btn>
          </div>

          <div className="panel">
            <div className="label mb-8">{t('المشاريع على الجهاز', 'Projects on this device')}</div>
            <div className="stack" style={{ gap: 6 }}>
              {projects.map((p) => (
                <div key={p.id} className="row between gap-8" style={{ fontSize: 12.5 }}>
                  <span className="grow" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {p.name}
                    <span className="muted tiny"> · {new Date(p.updatedAt || p.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB')}</span>
                  </span>
                  <Btn
                    size="sm"
                    variant="ghost"
                    icon={<Icon.trash size={14} />}
                    onClick={() => {
                      setProjects((prev) => prev.filter((x) => x.id !== p.id));
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="hint">
            {t(
              'المشاريع بتتخزن في localStorage، والكادرات المولّدة في IndexedDB. مفيش نسخ احتياطي سحابي: نزّل JSON لو عايز تحتفظ بشغل مهم.',
              'Projects live in localStorage and generated keyframes in IndexedDB. There is no cloud backup: export JSON for anything important.'
            )}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
