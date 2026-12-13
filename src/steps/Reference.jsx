import React, { useRef, useState } from 'react';
import { Icon, Btn, Field, Badge, Empty } from '../ui';
import { useT } from '../lib/i18n';

const MAX_UPLOAD = 22 * 1024 * 1024;

function readFile(file, kind) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.split(',')[1] || '';
      const mime = (dataUrl.match(/^data:([^;]+)/) || [])[1] || file.type || '';
      const format = (mime.split('/')[1] || '').replace('mpeg', 'mp3').replace('x-wav', 'wav');
      resolve({ name: file.name, size: file.size, dataUrl, base64, format, kind, mime });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function Reference({ project, update, uploads, setUploads, onAnalyze, onRevise, goStage, videoModels, running }) {
  const { t, lang } = useT();
  const ref = project.reference || {};
  const [instruction, setInstruction] = useState('');
  const videoInput = useRef(null);
  const imageInput = useRef(null);
  const audioInput = useRef(null);

  const setRef = (patch) => update((p) => ({ ...p, reference: { ...p.reference, ...patch } }));

  const addFiles = async (files, kind) => {
    const list = Array.from(files || []);
    for (const file of list) {
      if (file.size > MAX_UPLOAD) {
        // eslint-disable-next-line no-alert
        alert(
          t(
            `الملف "${file.name}" أكبر من 22 ميجا. ارفعه على لينك (Drive/YouTube) وحط اللينك بدلًا منه.`,
            `"${file.name}" is bigger than 22 MB. Host it on a link (Drive/YouTube) and paste the link instead.`
          )
        );
        continue;
      }
      try {
        // eslint-disable-next-line no-await-in-loop
        const parsed = await readFile(file, kind);
        setUploads((u) => ({ ...u, [kind]: [...u[kind], parsed] }));
      } catch (e) {
        /* ignore */
      }
    }
  };

  const removeUpload = (kind, idx) => {
    setUploads((u) => ({ ...u, [kind]: u[kind].filter((_, i) => i !== idx) }));
  };

  const analysis = ref.analysis;
  const hasInput =
    !!ref.videoUrl ||
    !!ref.imageUrls ||
    !!ref.audioUrl ||
    uploads.videos.length ||
    uploads.images.length ||
    uploads.audios.length;

  const videoCapable = (videoModels || []).length;

  return (
    <div className="stack">
      <div className="section-head">
        <div className="grow">
          <h1>{t('٢ · تحليل مرجع (اختياري)', '2 · Reference analysis (optional)')}</h1>
          <div className="section-sub">
            {t(
              'حط لينك فيديو أو صورة أو مقطع صوتي، والاستوديو يحلله ويستخرج الإيقاع ولغة الكاميرا والألوان، وبعدها يبني السكربت والبرومبت على نفس الروح من غير تقليد.',
              'Add a video link, an image or an audio clip. The studio extracts the pacing, camera language and palette, then builds the script and prompt in the same spirit without copying.'
            )}
          </div>
        </div>
        <Badge tone={videoCapable ? 'video' : 'paid'}>
          {videoCapable
            ? t(`${videoCapable} نموذج بيقبل فيديو`, `${videoCapable} video-capable models`)
            : t('مفيش نموذج فيديو مجاني', 'No free video model')}
        </Badge>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)' }}>
        <div className="card card-pad stack">
          <Field
            label={t('لينك فيديو', 'Video URL')}
            hint={t(
              'يوتيوب أو لينك مباشر لملف mp4. بعض المزوّدين بيقبل يوتيوب بس، ولو اللينك مش عام الاستوديو هيقولك.',
              'YouTube or a direct mp4 link. Some providers only accept YouTube; if the link is not public the studio will tell you.'
            )}
          >
            <input
              className="input ltr"
              value={ref.videoUrl || ''}
              onChange={(e) => setRef({ videoUrl: e.target.value })}
              placeholder="https://www.youtube.com/watch?v=…"
            />
          </Field>

          <Field label={t('لينكات صور (كل لينك في سطر)', 'Image URLs (one per line)')}>
            <textarea
              className="textarea ltr"
              value={ref.imageUrls || ''}
              onChange={(e) => setRef({ imageUrls: e.target.value })}
              placeholder={'https://…/frame-1.jpg\nhttps://…/frame-2.jpg'}
            />
          </Field>

          <Field label={t('لينك صوت', 'Audio URL')} hint={t('mp3/wav مباشر. لو معندكش لينك، ارفع ملف تحت.', 'Direct mp3/wav. No link? Upload a file below.')}>
            <input
              className="input ltr"
              value={ref.audioUrl || ''}
              onChange={(e) => setRef({ audioUrl: e.target.value })}
              placeholder="https://…/track.mp3"
            />
          </Field>

          <div className="row gap-8 wrap">
            <Btn size="sm" icon={<Icon.video size={15} />} onClick={() => videoInput.current && videoInput.current.click()}>
              {t('ارفع فيديو', 'Upload video')}
            </Btn>
            <Btn size="sm" icon={<Icon.image size={15} />} onClick={() => imageInput.current && imageInput.current.click()}>
              {t('ارفع صورة', 'Upload image')}
            </Btn>
            <Btn size="sm" icon={<Icon.bolt size={15} />} onClick={() => audioInput.current && audioInput.current.click()}>
              {t('ارفع صوت', 'Upload audio')}
            </Btn>
            <input ref={videoInput} type="file" accept="video/*" hidden onChange={(e) => addFiles(e.target.files, 'videos')} />
            <input ref={imageInput} type="file" accept="image/*" multiple hidden onChange={(e) => addFiles(e.target.files, 'images')} />
            <input ref={audioInput} type="file" accept="audio/*" hidden onChange={(e) => addFiles(e.target.files, 'audios')} />
          </div>

          {['videos', 'images', 'audios'].some((k) => uploads[k].length) ? (
            <div className="stack" style={{ gap: 6 }}>
              {['videos', 'images', 'audios'].map((kind) =>
                uploads[kind].map((u, i) => (
                  <div key={`${kind}-${i}`} className="row between gap-8 panel" style={{ padding: '6px 10px' }}>
                    <span className="small grow" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {u.name} <span className="muted tiny">· {(u.size / 1024 / 1024).toFixed(1)} MB</span>
                    </span>
                    <Btn size="sm" variant="ghost" icon={<Icon.x size={14} />} onClick={() => removeUpload(kind, i)} />
                  </div>
                ))
              )}
            </div>
          ) : null}

          <div className="hint">
            {t(
              'الملفات المرفوعة بتتحوّل base64 وبتتبعت مرة واحدة للتحليل، مش بتتخزن في المشروع. الفيديوهات الكبيرة ممكن ترفض من المزوّد.',
              'Uploaded files are base64-encoded and sent once for the analysis; they are not saved in the project. Big videos may be rejected by the provider.'
            )}
          </div>
        </div>

        <div className="card card-pad stack">
          <Field label={t('عايز تستخرج إيه بالتحديد؟', 'What should it extract?')}>
            <textarea
              className="textarea"
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              placeholder={t(
                'مثال: ركّز على إيقاع القطع والإضاءة، وقولي إزاي أقلد الإحساس من غير ما أبان مقتبس.',
                'e.g. focus on the cut rhythm and lighting, and tell me how to get the same feeling without looking like a copy.'
              )}
            />
          </Field>

          <div className="row gap-8 wrap">
            <Btn variant="primary" icon={<Icon.wand size={16} />} disabled={!hasInput || running} onClick={() => onAnalyze(instruction)}>
              {analysis ? t('أعد التحليل', 'Re-analyse') : t('حلّل المرجع', 'Analyse reference')}
            </Btn>
            {analysis ? (
              <Btn variant="ghost" onClick={() => goStage('script')}>
                {t('روح للسكربت', 'Go to script')}
              </Btn>
            ) : null}
          </div>

          {!videoCapable ? (
            <div className="panel panel-quiet small">
              {t(
                'ملاحظة: مفيش نموذج مجاني بيقبل فيديو حاليًا في فلترك. افتح الإعدادات واختار نموذج تحليل، أو اقفل "مجاني بس".',
                'Note: no free model in your filter accepts video right now. Open Settings to pick an analysis model, or turn off "free only".'
              )}
            </div>
          ) : null}

          {!analysis ? (
            <Empty icon={<Icon.video size={26} />} title={t('لسه مفيش تحليل', 'No analysis yet')}>
              {t(
                'تقدر تتخطى الخطوة دي وتكمل على البريف لوحدها. التحليل بيفيد أكتر لما يكون عندك فيديو مرجعي عاجبك.',
                'You can skip this step and work from the brief alone. The analysis helps most when you have a reference video you like.'
              )}
            </Empty>
          ) : null}
        </div>
      </div>

      {analysis ? (
        <div className="card card-pad stack">
          <div className="row between wrap gap-8">
            <h2 style={{ fontSize: 17 }}>{t('نتيجة التحليل', 'Analysis result')}</h2>
            <div className="row gap-6">
              <Badge tone="accent">{analysis.genre || t('مرجع', 'reference')}</Badge>
              <Btn size="sm" variant="ghost" icon={<Icon.trash size={14} />} onClick={() => setRef({ analysis: null })}>
                {t('امسح', 'Clear')}
              </Btn>
            </div>
          </div>

          <p className="logline">{analysis.summary}</p>

          <div className="spec-grid">
            {[
              [t('الإيقاع', 'Pacing'), analysis.pacing],
              [t('لغة الكاميرا', 'Camera language'), analysis.camera_language],
              [t('الإضاءة', 'Lighting'), analysis.lighting],
              [t('المونتاج', 'Editing'), analysis.editing],
              [t('الصوت', 'Audio'), analysis.audio],
              [t('الأسلوب', 'Visual style'), analysis.visual_style],
            ]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div className="spec-item" key={k}>
                  <div className="spec-key">{k}</div>
                  <div className="spec-val">{v}</div>
                </div>
              ))}
          </div>

          {analysis.palette && analysis.palette.length ? (
            <div className="row gap-8 items-center">
              <span className="label">{t('الألوان', 'Palette')}</span>
              <div className="palette">
                {analysis.palette.map((c, i) => (
                  <span key={i} className="swatch" style={{ background: c }} title={c} />
                ))}
              </div>
            </div>
          ) : null}

          <div className="grid grid-2">
            {analysis.what_to_reuse && analysis.what_to_reuse.length ? (
              <div className="panel">
                <div className="label mb-8">{t('نستفيد منه', 'Borrow this')}</div>
                <ul className="small" style={{ margin: 0, paddingInlineStart: 18, lineHeight: 1.9 }}>
                  {analysis.what_to_reuse.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {analysis.what_to_avoid && analysis.what_to_avoid.length ? (
              <div className="panel">
                <div className="label mb-8">{t('نتجنبه', 'Avoid this')}</div>
                <ul className="small" style={{ margin: 0, paddingInlineStart: 18, lineHeight: 1.9 }}>
                  {analysis.what_to_avoid.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <div className="row gap-6">
            <input
              className="input grow"
              placeholder={t('عدّل التحليل بتعليمات… مثال: ركّز أكتر على الإضاءة', 'Revise the analysis… e.g. focus more on lighting')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                  onRevise(e.currentTarget.value);
                  e.currentTarget.value = '';
                }
              }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
