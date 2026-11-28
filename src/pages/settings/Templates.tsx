// Ayarlar → Şablonlar: kendi şablonların (ad, simge, açıklama, varsayılan, içerik) ve yerleşiklerin kopyası.
import { useEffect, useRef, useState } from 'react';
import { BookmarkPlus, Copy, LayoutTemplate, Pencil, Star, Trash2 } from 'lucide-react';
import { ConfirmButton, Dialog, Field, useToast } from '../../components/ui';
import { BUILTIN_TEMPLATES, KIND_LABEL, KIND_ORDER, KIND_PLURAL, summary, useDefaultTemplate, useTemplateMutations, useTemplates, type IdeaSnap, type OppSnap, type PageSnap, type ProjectSnap, type Template, type TemplateKind } from '../../lib/templates';
import { IDEA_CATEGORY_LABEL } from '../../lib/types';

const WHERE: Record<TemplateKind, string> = {
  journal: 'Daily Plan → “Start from a template”. Star one to fill every new day automatically.',
  project: 'My Projects → “From template”.',
  opportunity: 'Opportunities → New → Enter manually → “From a template”.',
  idea: 'Ideas → “From template”.',
  page: 'Pages sidebar “+”, Pages → New, or “From template” inside a page.',
};
const ICONS = ['📄', '💡', '🔍', '🎨', '🗒️', '🛠️', '🏁', '📸', '✨', '📚', '🌸', '🔮', '☀️', '📣', '🖼️', '✦'];

export function TemplateSettings() {
  const q = useTemplates();
  const def = useDefaultTemplate();
  const mut = useTemplateMutations();
  const toast = useToast();
  const [kind, setKind] = useState<TemplateKind>('journal');
  const [edit, setEdit] = useState<Template | null>(null);
  const root = useRef<HTMLElement>(null);
  useEffect(() => { if (location.hash === '#templates') root.current?.scrollIntoView({ block: 'start' }); }, []);
  const mine = (q.data ?? []).filter((t) => t.kind === kind);
  const builtin = BUILTIN_TEMPLATES.filter((t) => t.kind === kind);
  const defId = def.get(kind);
  const copy = async (t: Template) => {
    try { await mut.save({ kind: t.kind, name: t.builtin ? t.name : `${t.name} (copy)`, icon: t.icon, description: t.description, content: t.content }); toast.ok(t.builtin ? 'Copied to your templates. Edit it freely ✦' : 'Template duplicated'); } catch (x) { toast.fail(x); }
  };
  const row = (t: Template) => (
    <li key={t.id} className="tpl-row">
      <span className="tpl-ico" aria-hidden="true">{t.icon ?? '📄'}</span>
      <span className="tpl-txt"><b>{t.name}</b><small>{t.description || summary(t)}</small><small className="tpl-sum">{summary(t)}</small></span>
      <span className="row" style={{ gap: 2, flexWrap: 'nowrap' }}>
        <button type="button" className={`btn btn-ghost btn-sm icon-btn${defId === t.id ? ' on' : ''}`} aria-pressed={defId === t.id} aria-label={defId === t.id ? `Unset ${t.name} as default` : `Use ${t.name} by default`} title={defId === t.id ? 'Default · click to unset' : 'Use by default'} onClick={() => def.set(kind, defId === t.id ? null : t.id)}><Star size={14} fill={defId === t.id ? 'currentColor' : 'none'} /></button>
        <button type="button" className="btn btn-ghost btn-sm icon-btn" aria-label={t.builtin ? `Copy ${t.name} to my templates` : `Duplicate ${t.name}`} title={t.builtin ? 'Copy to my templates to edit' : 'Duplicate'} onClick={() => copy(t)}><Copy size={14} /></button>
        {!t.builtin && <button type="button" className="btn btn-ghost btn-sm icon-btn" aria-label={`Edit ${t.name}`} title="Edit" onClick={() => setEdit(t)}><Pencil size={14} /></button>}
        {!t.builtin && <ConfirmButton className="btn btn-ghost btn-sm icon-btn" label={<Trash2 size={14} />} confirmText={`Delete “${t.name}”?`} onConfirm={() => mut.remove(t.id).then(() => { if (defId === t.id) def.set(kind, null); toast.ok('Template deleted'); }).catch(toast.fail)} />}
      </span>
    </li>
  );
  return (
    <section className="glass panel" id="templates" ref={root}>
      <div className="panel-head"><h2><LayoutTemplate size={18} style={{ verticalAlign: '-3px' }} /> Templates</h2></div>
      <p className="small muted" style={{ marginTop: 0 }}>Save any page, journal day, project, opportunity or idea as a template from its <b>⋯ More → Save as template</b> menu. Starred templates are used by default.</p>
      <div className="seg" style={{ flexWrap: 'wrap' }} role="tablist" aria-label="Template type">{KIND_ORDER.map((k) => <button type="button" role="tab" aria-selected={kind === k} key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{KIND_PLURAL[k]}</button>)}</div>
      <p className="small muted tpl-where"><b>Where to use:</b> {WHERE[kind]}</p>
      {q.error && <p className="small tpl-warn">Your own templates can’t load yet. Apply migration <code>0022_templates.sql</code> once, then they appear here.</p>}
      <h3 className="tpl-h">My templates</h3>
      {mine.length ? <ul className="tpl-list">{mine.map(row)}</ul> : <p className="small muted tpl-empty"><BookmarkPlus size={13} style={{ verticalAlign: '-2px' }} /> No {KIND_LABEL[kind].toLowerCase()} templates yet. Copy a built-in one below to start from it, or save one from a {KIND_LABEL[kind].toLowerCase()}.</p>}
      <h3 className="tpl-h">Built-in</h3>
      <ul className="tpl-list">{builtin.map(row)}</ul>
      {edit && <EditTemplate t={edit} onClose={() => setEdit(null)} />}
    </section>
  );
}

const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);

function EditTemplate({ t, onClose }: { t: Template; onClose: () => void }) {
  const mut = useTemplateMutations();
  const toast = useToast();
  const c = t.content as PageSnap & ProjectSnap & OppSnap & IdeaSnap;
  const [name, setName] = useState(t.name);
  const [icon, setIcon] = useState(t.icon ?? '📄');
  const [desc, setDesc] = useState(t.description ?? '');
  const [body, setBody] = useState(c.body ?? '');
  const [cat, setCat] = useState(c.category ?? 'art');
  const [title, setTitle] = useState(c.title ?? '');
  const [docs, setDocs] = useState((c.required_docs ?? []).join('\n'));
  const [oppTasks, setOppTasks] = useState((t.kind === 'opportunity' ? c.tasks ?? [] : []).map((x) => `${x.title}${(x as { days_before_deadline?: number }).days_before_deadline != null ? ` | ${(x as { days_before_deadline?: number }).days_before_deadline}` : ''}`).join('\n'));
  const [projTasks, setProjTasks] = useState((t.kind === 'project' ? c.tasks ?? [] : []).map((x) => x.title).join('\n'));
  const [req, setReq] = useState(c.requirements ?? '');
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!name.trim()) return toast.fail(new Error('Give the template a name.'));
    setBusy(true);
    let content: Template['content'] = t.content;
    if (t.kind === 'idea') content = { ...c, body, category: cat, title: title || undefined };
    if (t.kind === 'opportunity') content = { ...c, requirements: req, required_docs: lines(docs), tasks: lines(oppTasks).map((l) => { const [ti, d] = l.split('|').map((x) => x.trim()); const n = Number(d); return { title: ti, days_before_deadline: Number.isFinite(n) && d !== '' ? Math.max(0, Math.round(n)) : 3 }; }) };
    if (t.kind === 'project') { const old = new Map((c.tasks ?? []).map((x) => [x.title, x])); content = { ...c, tasks: lines(projTasks).map((ti) => old.get(ti) ?? { title: ti }) }; }
    try { await mut.update(t.id, { name: name.trim(), icon, description: desc.trim() || null, content }); toast.ok('Template saved'); onClose(); } catch (x) { toast.fail(x); setBusy(false); }
  }
  const pageOutline = (t.kind === 'page' || t.kind === 'journal') ? (c.blocks ?? []).filter((b) => b.content?.text).slice(0, 12).map((b) => `${b.type.startsWith('h') ? '▸ ' : '· '}${(b.content.text ?? '').slice(0, 70)}`) : [];
  return (
    <Dialog title={`Edit template`} onClose={onClose} wide>
      <div style={{ display: 'grid', gap: 12 }}>
        <div className="grid-2">
          <Field label="Name"><input id="te-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /></Field>
          <Field label="Short description"><input id="te-desc" className="input" value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={140} /></Field>
        </div>
        <div className="field"><span>Icon</span><div className="row" style={{ gap: 4, flexWrap: 'wrap' }}>{[...new Set([icon, ...ICONS])].map((i) => <button type="button" key={i} className={`tpl-ic${icon === i ? ' on' : ''}`} aria-pressed={icon === i} aria-label={`Icon ${i}`} onClick={() => setIcon(i)}>{i}</button>)}</div></div>
        {t.kind === 'idea' && <>
          <Field label="Idea title (optional)"><input id="te-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="Details"><textarea id="te-body" className="textarea" style={{ minHeight: 140 }} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
          <Field label="Category"><select id="te-cat" className="select" value={cat} onChange={(e) => setCat(e.target.value)}>{Object.entries(IDEA_CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        </>}
        {t.kind === 'opportunity' && <>
          <Field label="Required documents (one per line)"><textarea id="te-docs" className="textarea" value={docs} onChange={(e) => setDocs(e.target.value)} /></Field>
          <Field label="Preparation tasks (one per line, “task | days before deadline”)"><textarea id="te-otasks" className="textarea" value={oppTasks} onChange={(e) => setOppTasks(e.target.value)} placeholder="Fill in the form | 3" /></Field>
          <Field label="Requirements note"><textarea id="te-req" className="textarea" value={req} onChange={(e) => setReq(e.target.value)} /></Field>
        </>}
        {t.kind === 'project' && <>
          <p className="small muted" style={{ margin: 0 }}>Pages: {(c.pages ?? []).map((p) => `${p.icon ?? '📄'} ${p.title}`).join(' · ') || 'none'}. To change page content, edit a project like this one and save it again (choose “Replace”).</p>
          <Field label="Starter tasks (one per line)"><textarea id="te-ptasks" className="textarea" value={projTasks} onChange={(e) => setProjTasks(e.target.value)} /></Field>
        </>}
        {(t.kind === 'page' || t.kind === 'journal') && <div className="small muted"><b>Content preview</b> ({summary(t)}). To change it, edit a {KIND_LABEL[t.kind].toLowerCase()} the way you like and save it again, choosing “Replace {t.name}”.
          <pre className="tpl-pre">{pageOutline.join('\n') || '(empty)'}</pre></div>}
        <div className="foot"><span /><div className="row"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary" disabled={busy} onClick={save}>Save</button></div></div>
      </div>
    </Dialog>
  );
}
