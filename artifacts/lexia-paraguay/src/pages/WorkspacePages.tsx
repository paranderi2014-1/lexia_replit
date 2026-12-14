import { useMemo, useRef, useState } from 'react';
import { Link } from 'wouter';
import { AlertTriangle, Archive, ArrowUpRight, BookOpen, CalendarClock, Check, Copy, FilePlus2, FileText, FolderOpen, Heart, Info, Landmark, MessageSquareText, NotebookPen, Plus, Search, Send, ShieldAlert, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { CaseFile, Conversation, Deadline, DocumentAttachment, Draft, id, MatterTask, Message, Note, officialSources, Source, useStoredList } from '../lib/data';

type PageProps = { notify: (message: string) => void };
const makePage = (title: string, description: string, eyebrow = 'ESPACIO LOCAL') => ({ title, description, eyebrow });

export function Notice({ children }: { children: React.ReactNode }) {
  return <div className="notice" role="note"><Info size={16} /> <span>{children}</span></div>;
}

export function Heading({ title, description, eyebrow = 'ESPACIO LOCAL', children }: { title: string; description: string; eyebrow?: string; children?: React.ReactNode }) {
  return <div className="page-head"><div><div className="eyebrow">{eyebrow}</div><h1 className="page-title">{title}</h1><p className="page-description">{description}</p></div>{children}</div>;
}

export function HomePage() {
  const [cases] = useStoredList<CaseFile>('cases');
  const [tasks] = useStoredList<MatterTask>('tasks');
  const [deadlines] = useStoredList<Deadline>('deadlines');
  const [notes] = useStoredList<Note>('notes');
  const [drafts] = useStoredList<Draft>('drafts');
  const recent = [
    ...cases.map(item => ({ id: item.id, title: item.title, type: 'Expediente', href: '/expedientes', date: item.createdAt })),
    ...tasks.map(item => ({ id: item.id, title: item.title, type: 'Tarea', href: '/despacho', date: item.dueDate })),
    ...deadlines.map(item => ({ id: item.id, title: item.title, type: 'Recordatorio', href: '/vigilancia', date: item.dueAt })),
    ...notes.map(item => ({ id: item.id, title: item.title, type: 'Nota', href: '/notas', date: item.updatedAt })),
    ...drafts.map(item => ({ id: item.id, title: item.title, type: 'Borrador', href: '/redactor', date: item.updatedAt })),
  ].sort((a,b) => (b.date || '').localeCompare(a.date || '')).slice(0,5);
  const quick = [
    { label: 'Iniciar una consulta', detail: 'Conversación local de demostración', href: '/chat', icon: MessageSquareText },
    { label: 'Abrir expediente', detail: 'Organizá tus propios registros', href: '/expedientes', icon: FolderOpen },
    { label: 'Consultar fuentes', detail: 'Directorio de portales oficiales', href: '/fuentes', icon: Landmark },
  ];
  return <div className="main-content">
    <Heading title="Tu espacio de trabajo." description="Un entorno privado en este dispositivo para ordenar investigación y trabajo jurídico. El contenido no sale de tu navegador." eyebrow="LEXIAPY · ESPACIO DE TRABAJO">
      <Link href="/chat" className="btn btn-primary" data-testid="link-start-chat"><Plus size={15}/> Nueva consulta</Link>
    </Heading>
    <div className="notice"><ShieldAlert size={16}/><span><strong>Prototipo local.</strong> No hay autenticación, IA jurídica conectada, sincronización ni consulta automática de portales. No ingreses información sensible.</span></div>
    <div className="stat-grid">
      {[['Expedientes', cases.length], ['Tareas abiertas', tasks.filter(t => t.status !== 'Completada').length], ['Vencimientos', deadlines.filter(d => !d.done).length], ['Notas y borradores', notes.length + drafts.length]].map(([label, value]) => <div className="stat-card" key={label}><div className="stat-label">{label}</div><div className="stat-value" data-testid={`stat-${String(label).toLowerCase().replaceAll(' ', '-')}`}>{value}</div></div>)}
    </div>
    <div className="dashboard-grid">
      <section className="panel"><h2 className="panel-title">Accesos directos</h2><p className="panel-copy">Volvé rápidamente a las herramientas de tu práctica.</p>
        <div className="list-stack">{quick.map(({ label, detail, href, icon: Icon }) => <Link key={href} href={href} className="record-row" data-testid={`link-quick-${href.slice(1)}`} style={{ textDecoration: 'none', color: 'inherit', alignItems: 'center' }}><div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><div className="empty-icon" style={{ width: 36, height: 36, margin: 0 }}><Icon size={16}/></div><div><p className="record-title">{label}</p><div className="record-meta">{detail}</div></div></div><ArrowUpRight size={16}/></Link>)}</div>
      </section>
      <section className="panel"><h2 className="panel-title">Actividad reciente</h2><p className="panel-copy">Tus datos locales se conservan en este navegador.</p>
        {!recent.length ? <div className="empty-state" style={{ marginTop: 18, padding: '27px 15px' }}><div className="empty-icon"><Archive size={18}/></div><p className="empty-title">Todavía no hay actividad</p><p className="empty-copy">Los registros que crees aparecerán en sus módulos. No hay expedientes de ejemplo ni datos de clientes precargados.</p></div> : <div className="list-stack">{recent.map(item=><Link className="record-row" href={item.href} key={`${item.type}-${item.id}`} style={{ textDecoration:'none',color:'inherit',alignItems:'center' }} data-testid={`recent-item-${item.id}`}><div><p className="record-title">{item.title || 'Sin título'}</p><div className="record-meta">{item.type} · guardado localmente</div></div><ArrowUpRight size={15}/></Link>)}</div>}
      </section>
    </div>
    <div style={{ marginTop: 14 }}><Notice>Los contadores reflejan únicamente elementos creados en este dispositivo. No representan causas judiciales reales ni información del Poder Judicial.</Notice></div>
  </div>;
}

type FieldDef = { key: string; label: string; placeholder?: string; multiline?: boolean; type?: string; options?: string[] };
type GenericRecord = { id: string; [key: string]: string | boolean | undefined };
function LocalRecords({ storageKey, title, description, fields, empty, icon: Icon, notify, statusField, favorite }: {
  storageKey: string; title: string; description: string; fields: FieldDef[]; empty: string; icon: typeof FileText; notify: (message: string) => void; statusField?: string; favorite?: boolean;
}) {
  const [records, setRecords, storageError] = useStoredList<GenericRecord>(storageKey);
  const [editing, setEditing] = useState<GenericRecord | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const initial = () => Object.fromEntries(fields.map(f => [f.key, f.options?.[0] ?? ''])) as GenericRecord;
  const openNew = () => { setEditing(initial()); setShowForm(true); };
  const openEdit = (record: GenericRecord) => { setEditing({ ...record }); setShowForm(true); };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    if (!String(editing.title ?? '').trim()) { notify('El título es obligatorio.'); return; }
    if (editing.id) setRecords(items => items.map(item => item.id === editing.id ? { ...editing, updatedAt: new Date().toISOString() } : item));
    else setRecords(items => [{ ...editing, ...(storageKey === 'deadlines' ? { done: false } : {}), id: id(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, ...items]);
    notify(editing.id ? 'Cambios guardados en este dispositivo.' : 'Registro guardado en este dispositivo.');
    setShowForm(false); setEditing(null);
  };
  const filtered = records.filter(record => Object.values(record).some(value => String(value ?? '').toLowerCase().includes(query.toLowerCase())));
  const remove = (record: GenericRecord) => { if (window.confirm(`¿Eliminar “${record.title}”? Esta acción solo afecta el registro local.`)) { setRecords(items => items.filter(item => item.id !== record.id)); setSelected(null); notify('Registro eliminado.'); } };
  return <div className="main-content">
    <Heading title={title} description={description}><button className="btn btn-primary" onClick={openNew} data-testid={`button-add-${storageKey}`}><Plus size={15}/> Nuevo registro</button></Heading>
    <Notice>Este espacio es local y solo contiene lo que ingreses. Se guarda en este dispositivo; no está conectado a sistemas externos.</Notice>
    {storageError && <p role="alert" className="record-meta">{storageError}</p>}
    <div className="search-row"><div className="search-wrap"><Search size={15}/><input className="field" aria-label={`Buscar ${title.toLowerCase()}`} placeholder="Buscar en tus registros…" value={query} onChange={e => setQuery(e.target.value)} data-testid={`input-search-${storageKey}`}/></div></div>
    {showForm && editing && <section className="panel" style={{ marginBottom: 16 }}><h2 className="panel-title">{editing.id ? 'Editar registro' : 'Nuevo registro'}</h2><form onSubmit={submit}><div className="form-grid" style={{ marginTop: 15 }}>{fields.map(field => <div className={`form-field ${field.multiline ? 'full' : ''}`} key={field.key}><label className="field-label" htmlFor={`${storageKey}-${field.key}`}>{field.label}</label>{field.options ? <select id={`${storageKey}-${field.key}`} className="field" value={String(editing[field.key] ?? '')} onChange={e => setEditing({ ...editing, [field.key]: e.target.value })} data-testid={`select-${storageKey}-${field.key}`}>{field.options.map(option => <option key={option}>{option}</option>)}</select> : field.multiline ? <textarea id={`${storageKey}-${field.key}`} className="field" value={String(editing[field.key] ?? '')} placeholder={field.placeholder} onChange={e => setEditing({ ...editing, [field.key]: e.target.value })} data-testid={`textarea-${storageKey}-${field.key}`}/> : <input id={`${storageKey}-${field.key}`} className="field" type={field.type ?? 'text'} required={field.key === 'title'} value={String(editing[field.key] ?? '')} placeholder={field.placeholder} onChange={e => setEditing({ ...editing, [field.key]: e.target.value })} data-testid={`input-${storageKey}-${field.key}`}/>}</div>)}</div><div className="form-actions"><button type="button" className="btn" onClick={() => setShowForm(false)} data-testid={`button-cancel-${storageKey}`}>Cancelar</button><button className="btn btn-primary" type="submit" data-testid={`button-save-${storageKey}`}>Guardar</button></div></form></section>}
    {filtered.length === 0 ? <div className="empty-state" style={{ marginTop: 12 }}><div className="empty-icon"><Icon size={18}/></div><p className="empty-title">{records.length ? 'No encontramos coincidencias' : 'Tu espacio está vacío'}</p><p className="empty-copy">{records.length ? 'Probá con otro término de búsqueda.' : empty}</p>{!records.length && <button className="btn" onClick={openNew} data-testid={`button-empty-add-${storageKey}`}><Plus size={14}/> Crear el primer registro</button>}</div> : <div className="list-stack">{filtered.map(record => <article className="record-row" key={record.id} data-testid={`record-${storageKey}-${record.id}`}><div style={{ minWidth: 0, flex: 1 }}><p className="record-title">{String(record.title || 'Sin título')}</p><div className="record-meta">{record.category ? `${record.category} · ` : ''}{record.reference ? `Referencia: ${record.reference} · ` : ''}{statusField ? String(record[statusField] ?? '') : ''}{storageKey === 'deadlines' ? (record.done ? 'Completado' : 'Pendiente') : ''}{record.dueDate ? ` · ${record.dueDate}` : ''}{record.dueAt ? ` · ${record.dueAt}` : ''}{record.consultedAt ? ` · Fecha ingresada por vos: ${record.consultedAt}` : ''}{favorite && record.favorite ? ' · Favorita' : ''}</div><p className="record-body">{String(record.description || record.body || record.notes || 'Sin descripción adicional.')}</p>{record.sourceUrl && <p className="record-meta" style={{ overflowWrap: 'anywhere' }}>URL ingresada por vos · No verificada: {String(record.sourceUrl)}</p>}{storageKey === 'cases' && <button className="btn btn-sm" style={{ marginTop: 10 }} onClick={() => setSelected(selected === record.id ? null : record.id)} data-testid={`button-view-case-${record.id}`}><FileText size={13}/>{selected === record.id ? 'Cerrar ficha' : 'Ver ficha'}</button>}{selected === record.id && <div className="panel" style={{ marginTop: 10, padding: 14 }}><strong className="record-title">Ficha del expediente</strong><p className="record-body">Título: {String(record.title)}<br/>Referencia: {String(record.reference || 'No ingresada')}<br/>Descripción: {String(record.description || 'No ingresada')}<br/>Notas: {String(record.notes || 'No ingresadas')}<br/>Creado: {String(record.createdAt || '')}</p></div>}</div><div className="row-actions">{favorite && <button className="icon-button" aria-label={record.favorite ? 'Quitar de favoritos' : 'Agregar a favoritos'} onClick={() => setRecords(items => items.map(i => i.id === record.id ? { ...i, favorite: !i.favorite } : i))} data-testid={`button-favorite-${record.id}`}><Heart size={15} fill={record.favorite ? 'currentColor' : 'none'}/></button>}{storageKey === 'deadlines' && <button className="btn btn-sm" onClick={() => setRecords(items => items.map(i => i.id === record.id ? { ...i, done: !i.done } : i))} data-testid={`button-toggle-deadline-${record.id}`}>{record.done ? <><X size={13}/>Reabrir</> : <><Check size={13}/>Completar</>}</button>}<button className="btn btn-sm" onClick={() => openEdit(record)} data-testid={`button-edit-${storageKey}-${record.id}`}>Editar</button><button className="icon-button" aria-label="Eliminar registro" onClick={() => remove(record)} data-testid={`button-delete-${storageKey}-${record.id}`}><Trash2 size={15}/></button></div></article>)}</div>}
  </div>;
}

export function CasesPage({ notify }: PageProps) {
  return <LocalRecords storageKey="cases" title="Expedientes" description="Un índice local para tus asuntos. Agregá únicamente la información que decidas conservar en este dispositivo." fields={[{key:'title',label:'Título del expediente',placeholder:'Nombre descriptivo'},{key:'reference',label:'Referencia propia',placeholder:'Opcional'},{key:'description',label:'Descripción',multiline:true,placeholder:'Contexto escrito por vos'},{key:'notes',label:'Notas',multiline:true,placeholder:'Notas locales'}]} empty="Aún no creaste expedientes. No se incluyen causas ni clientes de ejemplo." icon={FolderOpen} notify={notify}/>;
}
export function TasksPage({ notify }: PageProps) {
  return <LocalRecords storageKey="tasks" title="Despacho" description="Organizá tareas y asuntos de trabajo sin registros precargados." fields={[{key:'title',label:'Tarea',placeholder:'¿Qué necesitás hacer?'},{key:'status',label:'Estado',options:['Pendiente','En curso','Completada']},{key:'dueDate',label:'Fecha objetivo',type:'date'},{key:'description',label:'Descripción',multiline:true,placeholder:'Detalles de trabajo'}]} empty="No hay tareas locales todavía. Creá una cuando quieras ordenar tu trabajo." icon={FilePlus2} notify={notify} statusField="status"/>;
}
export function DeadlinesPage({ notify }: PageProps) {
  return <LocalRecords storageKey="deadlines" title="Vigilancia manual" description="Recordatorios que vos registrás y revisás. LexIA no monitorea portales ni envía alertas en tiempo real." fields={[{key:'title',label:'Recordatorio',placeholder:'Nombre del vencimiento'},{key:'dueAt',label:'Fecha y hora',type:'datetime-local'},{key:'notes',label:'Notas',multiline:true,placeholder:'Contexto o referencia ingresada por vos'}]} empty="Sin recordatorios. No se cargan plazos ni fechas judiciales automáticamente." icon={CalendarClock} notify={notify}/>;
}
export function NotesPage({ notify }: PageProps) {
  return <LocalRecords storageKey="notes" title="Notas" description="Apuntes y referencias personales. Las notas y favoritos permanecen en el almacenamiento local de este navegador." fields={[{key:'title',label:'Título',placeholder:'Nombre de la nota'},{key:'body',label:'Contenido',multiline:true,placeholder:'Escribí una nota local'}]} empty="Todavía no hay notas guardadas." icon={NotebookPen} notify={notify} favorite/>;
}

export function LibraryPage({ notify }: PageProps) {
  return <LocalRecords storageKey="library" title="Biblioteca local" description="Buscá y organizá referencias que ingreses manualmente. LexIA no indexa ni consulta el contenido de leyes, fallos o documentos." fields={[{key:'category',label:'Tipo',options:['Legislación','Jurisprudencia','Documento']},{key:'title',label:'Título ingresado por vos',placeholder:'No se completa con datos legales precargados'},{key:'reference',label:'Artículo / identificador ingresado por vos',placeholder:'Opcional; no se verifica'},{key:'sourceUrl',label:'URL primaria ingresada por vos',placeholder:'https://… (no se verifica)'},{key:'consultedAt',label:'Fecha de consulta ingresada por vos',type:'date'},{key:'notes',label:'Notas personales',multiline:true,placeholder:'Texto ingresado por vos'}]} empty="La biblioteca está vacía. Agregá una referencia o descripción ingresada por vos; no hay leyes, fallos ni documentos de ejemplo." icon={BookOpen} notify={notify} favorite/>;
}

export function DraftsPage({ notify }: PageProps) {
  const [drafts, setDrafts, error] = useStoredList<Draft>('drafts');
  const [title, setTitle] = useState(''); const [body, setBody] = useState(''); const [active, setActive] = useState<string | null>(null);
  const save = () => {
    if (!title.trim() && !body.trim()) { notify('Escribí un título o contenido antes de guardar.'); return; }
    const current: Draft = { id: active ?? id(), title: title.trim() || 'Borrador sin título', body, updatedAt: new Date().toISOString() };
    setDrafts(items => active ? items.map(item => item.id === active ? current : item) : [current, ...items]);
    setActive(current.id); setTitle(current.title); notify('Borrador guardado localmente.');
  };
  const clear = () => { if ((title || body) && !window.confirm('¿Limpiar el editor? El borrador guardado no se eliminará.')) return; setTitle(''); setBody(''); setActive(null); };
  const copy = async () => { try { await navigator.clipboard.writeText(body); notify('Texto copiado al portapapeles.'); } catch { notify('No se pudo copiar. Revisá los permisos del navegador.'); } };
  return <div className="main-content"><Heading title="Redactor" description="Prepará textos de trabajo en un editor local. La aplicación no crea ni valida documentos jurídicos."/>
    <div className="notice" style={{ borderLeftColor: 'hsl(var(--destructive))' }}><AlertTriangle size={16}/><span><strong>Borrador no verificado; requiere revisión profesional.</strong> Este editor no provee modelos oficiales ni asesoramiento jurídico.</span></div>
    <div className="panel" style={{ marginTop: 16 }}><label className="field-label" htmlFor="draft-title">Título del borrador</label><input id="draft-title" className="field" placeholder="Escribí un título" value={title} onChange={e=>setTitle(e.target.value)} data-testid="input-draft-title"/><label className="field-label" style={{ marginTop: 15 }} htmlFor="draft-body">Texto</label><textarea id="draft-body" className="field" style={{ minHeight: '42vh' }} placeholder="Escribí aquí. No se incorporan textos legales de ejemplo." value={body} onChange={e=>setBody(e.target.value)} data-testid="textarea-draft-body"/><div className="form-actions"><button className="btn" onClick={clear} data-testid="button-clear-draft"><X size={14}/> Limpiar</button><button className="btn" onClick={copy} data-testid="button-copy-draft"><Copy size={14}/> Copiar texto</button><button className="btn btn-primary" onClick={save} data-testid="button-save-draft">Guardar borrador</button></div>{error && <p role="alert" className="record-meta">{error}</p>}</div>
    {drafts.length>0 && <section style={{ marginTop: 20 }}><h2 className="panel-title">Borradores locales</h2><div className="list-stack">{drafts.map(draft=><div className="record-row" key={draft.id}><button className="conversation-link" style={{ flex:1 }} onClick={()=>{setActive(draft.id);setTitle(draft.title);setBody(draft.body);}} data-testid={`button-open-draft-${draft.id}`}><strong>{draft.title}</strong><div className="record-meta">Actualizado localmente</div></button><button className="icon-button" aria-label="Eliminar borrador" onClick={()=>{if(window.confirm('¿Eliminar este borrador local?')){setDrafts(xs=>xs.filter(x=>x.id!==draft.id));if(active===draft.id)clear();notify('Borrador eliminado.');}}} data-testid={`button-delete-draft-${draft.id}`}><Trash2 size={15}/></button></div>)}</div></section>}
  </div>;
}

export function FeesPage({ notify }: PageProps) {
  const [base, setBase] = useState(''); const [rate, setRate] = useState(''); const [amount, setAmount] = useState('');
  const [result, setResult] = useState<number | null>(null);
  const calculate = (event: React.FormEvent) => {
    event.preventDefault();
    const b = Number(base); const r = rate.trim() ? Number(rate) : null; const a = amount.trim() ? Number(amount) : null;
    if (!base.trim() || !Number.isFinite(b) || b < 0 || (r === null && a === null) || (r !== null && (!Number.isFinite(r) || r < 0)) || (a !== null && (!Number.isFinite(a) || a < 0))) { setResult(null); notify('Ingresá una base y una tasa o monto válidos, usando solo tus propios datos.'); return; }
    setResult(a ?? b * (r as number) / 100);
  };
  return <div className="main-content"><Heading title="Honorarios" description="Calculadora indicativa basada exclusivamente en los valores que ingreses."/>
    <Notice>La tarifa aplicable no fue verificada por LexIA. No se incorpora ni se presume un porcentaje de la Ley 1376/88. Este cálculo no determina honorarios legales.</Notice>
    <form className="panel" style={{ marginTop: 16 }} onSubmit={calculate}><div className="form-grid"><div className="form-field"><label className="field-label" htmlFor="fee-base">Monto base (₲)</label><input id="fee-base" className="field" inputMode="decimal" type="number" min="0" step="any" value={base} onChange={e=>setBase(e.target.value)} placeholder="Ingresá el monto" data-testid="input-fee-base"/></div><div className="form-field"><label className="field-label" htmlFor="fee-rate">Tasa ingresada por vos (%)</label><input id="fee-rate" className="field" inputMode="decimal" type="number" min="0" step="any" value={rate} onChange={e=>setRate(e.target.value)} placeholder="Opcional si ingresás un monto" data-testid="input-fee-rate"/></div><div className="form-field full"><label className="field-label" htmlFor="fee-amount">O monto directo de honorario (₲)</label><input id="fee-amount" className="field" inputMode="decimal" type="number" min="0" step="any" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Opcional si ingresás una tasa" data-testid="input-fee-amount"/></div></div><div className="form-actions"><button className="btn btn-primary" type="submit" data-testid="button-calculate-fees">Calcular</button></div></form>
    {result !== null && <div className="panel" style={{ marginTop: 14 }} role="status" data-testid="status-fee-result"><div className="eyebrow">RESULTADO INDICATIVO · SOLO TUS DATOS</div><div className="stat-value">₲ {result.toLocaleString('es-PY',{maximumFractionDigits:2})}</div><p className="panel-copy">No representa una tarifa verificada ni recomendación profesional.</p></div>}
  </div>;
}

export function SourcesPage() {
  const [query, setQuery] = useState(''); const [category, setCategory] = useState('Todas');
  const [selectedSource, setSelectedSource] = useState<Source | null>(null);
  const categories = ['Todas', ...Array.from(new Set(officialSources.map(source => source.category)))];
  const items = officialSources.filter(source => (category === 'Todas' || source.category === category) && `${source.institution} ${source.category} ${source.url}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="main-content"><Heading title="Fuentes oficiales" description="Directorio de portales proporcionados para consulta manual." eyebrow="DIRECTORIO"/>
    <Notice>LexIA no ha consultado ni verificado la disponibilidad o el contenido de estos portales. Abrir un enlace no constituye una consulta verificada.</Notice>
    <div className="search-row"><div className="search-wrap"><Search size={15}/><input className="field" aria-label="Buscar fuentes" placeholder="Buscar institución o categoría…" value={query} onChange={e=>setQuery(e.target.value)} data-testid="input-search-sources"/></div><select className="field" style={{ maxWidth: 190 }} aria-label="Filtrar por categoría" value={category} onChange={e=>setCategory(e.target.value)} data-testid="select-source-category">{categories.map(c=><option key={c}>{c}</option>)}</select></div>
    <div className="source-grid">{items.map(source=><SourceCard key={source.id} source={source} selected={selectedSource?.id===source.id} onSelect={()=>setSelectedSource(source)}/>)}</div>
    {!items.length && <div className="empty-state"><p className="empty-title">Sin resultados</p><p className="empty-copy">No hay portales que coincidan con ese filtro.</p></div>}
    <section className="panel" style={{ marginTop: 18 }}><h2 className="panel-title">Panel de fuente · campos requeridos</h2><p className="panel-copy" style={{ marginBottom: 13 }}>{selectedSource ? 'Ficha del portal del directorio seleccionado; no es evidencia de consulta.' : 'Seleccioná “Ficha del portal” en un registro para ver sus datos de referencia.'}</p><div className="form-grid">{[['Institución',selectedSource?.institution ?? 'No identificado / No verificado'],['Título de ley o resolución','No identificado / No verificado'],['Artículo / identificador','No identificado / No verificado'],['URL primaria',selectedSource?.url ?? 'No identificada como fuente de una consulta'],['Fecha de consulta / verificación','El portal no ha sido consultado por la app']].map(([label,value])=><div key={label}><div className="field-label">{label}</div><div className="record-meta" data-testid={`source-field-${label.toLowerCase().replaceAll(' ','-')}`}>{value}</div></div>)}</div></section>
  </div>;
}
function SourceCard({ source, selected, onSelect }: { source: Source; selected: boolean; onSelect: () => void }) {
  return <article className="panel source-card" data-testid={`source-card-${source.id}`}><div style={{ display:'flex',justifyContent:'space-between',gap:10,alignItems:'flex-start' }}><div><div className="eyebrow">{source.category}</div><h2 className="panel-title">{source.institution}</h2></div><Landmark size={17}/></div><div className="record-meta">Título / identificador: {source.title}</div><div className="source-url">{source.url}</div><button className={`btn btn-sm ${selected?'btn-primary':''}`} onClick={onSelect} data-testid={`button-source-details-${source.id}`}>Ficha del portal</button><a className="btn btn-sm" href={source.url} target="_blank" rel="noopener noreferrer" data-testid={`link-source-${source.id}`}>Abrir portal <ArrowUpRight size={13}/></a><p className="panel-copy">Enlace externo. LexIA no verificó disponibilidad ni contenido.</p></article>;
}

export function ProfilePage({ notify }: PageProps) {
  const [settings, setSettings] = useState(() => {
    try { const raw = localStorage.getItem('lexia:settings'); return raw ? JSON.parse(raw) as { displayName: string; role: string } : { displayName: '', role: 'Profesional del derecho' }; } catch { return { displayName: '', role: 'Profesional del derecho' }; }
  });
  const save = (next: typeof settings) => { setSettings(next); try { const existing=JSON.parse(localStorage.getItem('lexia:settings')??'{}') as {theme?:string}; localStorage.setItem('lexia:settings', JSON.stringify({...existing,...next})); notify('Preferencias guardadas en este dispositivo.'); } catch { notify('No se pudo guardar en el navegador.'); } };
  return <div className="main-content"><Heading title="Cuenta local" description="Preferencias de presentación para esta demostración."/>
    <div className="notice"><ShieldAlert size={16}/><span><strong>Esto no es autenticación.</strong> No hay cuenta segura ni inicio de sesión. Estos datos se guardan sin protección especial en este dispositivo; no ingreses datos personales sensibles.</span></div>
    <section className="panel" style={{ marginTop: 16 }}><h2 className="panel-title">Perfil de demostración</h2><p className="panel-copy" style={{ marginBottom: 16 }}>Solo para personalizar la interfaz local.</p><label className="field-label" htmlFor="profile-name">Nombre visible</label><input id="profile-name" className="field" value={settings.displayName} placeholder="Opcional" onChange={e=>setSettings({...settings,displayName:e.target.value})} data-testid="input-profile-name"/><label className="field-label" style={{ marginTop: 14 }} htmlFor="profile-role">Rol de demostración</label><select id="profile-role" className="field" value={settings.role} onChange={e=>setSettings({...settings,role:e.target.value})} data-testid="select-profile-role">{['Profesional del derecho','Abogacía','Estudiante','Asistencia jurídica','Otro'].map(role=><option key={role}>{role}</option>)}</select><div className="form-actions"><button className="btn btn-primary" onClick={()=>save(settings)} data-testid="button-save-profile">Guardar preferencias</button></div></section>
    <Link href="/fuentes" className="btn" style={{ marginTop: 14 }} data-testid="link-profile-sources"><BookOpen size={15}/> Abrir directorio de fuentes</Link>
  </div>;
}

export function ChatPage({ notify }: PageProps) {
  const [conversations, setConversations, storageError] = useStoredList<Conversation>('conversations');
  const [activeId, setActiveId] = useState<string | null>(null); const [query, setQuery] = useState(''); const [draft, setDraft] = useState('');
  const [pendingFiles, setPendingFiles] = useState<DocumentAttachment[]>([]); const fileRef = useRef<HTMLInputElement>(null); const scrollRef = useRef<HTMLDivElement>(null);
  const active = conversations.find(c=>c.id===activeId) ?? null;
  const filtered = useMemo(()=>conversations.filter(c=>`${c.title} ${c.messages.map(message=>message.text).join(' ')}`.toLowerCase().includes(query.toLowerCase())),[conversations,query]);
  const newConversation = () => { const conversation: Conversation={id:id(),title:'Nueva conversación',messages:[],attachments:[],updatedAt:new Date().toISOString()}; setConversations(items=>[conversation,...items]); setActiveId(conversation.id); setDraft(''); setPendingFiles([]); };
  const attachFiles = async (files: FileList | null) => {
    if (!files) return;
    const additions: DocumentAttachment[]=[];
    for (const file of Array.from(files)) {
      const textType = /\.(txt|md)$/i.test(file.name) || file.type === 'text/plain' || file.type === 'text/markdown';
      let content: string | undefined;
      if (textType) { try { content=await file.text(); } catch { notify(`No se pudo leer ${file.name}.`); } }
      additions.push({id:id(),name:file.name,mimeType:file.type || 'desconocido',...(content !== undefined ? {textContent:content}: {})});
    }
    setPendingFiles(current=>[...current,...additions]); if(additions.length)notify('Adjunto agregado localmente. No se envió a ningún servicio.');
  };
  const send = () => {
    if (!draft.trim() && !pendingFiles.length) { notify('Escribí una consulta o adjuntá un archivo.'); return; }
    let target=active;
    if (!target) { target={id:id(),title:draft.trim().slice(0,44)||'Consulta con adjunto',messages:[],attachments:[],updatedAt:new Date().toISOString()}; }
    const userMessage:Message={id:id(),role:'user',text:draft.trim()||'Adjunto local agregado.',createdAt:new Date().toISOString(),attachments:pendingFiles};
    const assistantMessage:Message={id:id(),role:'assistant',text:'Respuesta de demostración estructurada\n\nAlcance: esta interfaz no está conectada a un proveedor de inteligencia artificial ni consultó fuentes jurídicas. Este texto es fijo: no analiza tu consulta ni el contenido de los adjuntos.\n\nAnálisis: no puedo verificar ni afirmar reglas, artículos, precedentes, resultados o vigencia. Los mensajes y archivos se conservan localmente para revisión manual. Los archivos TXT/MD se muestran localmente; en otros formatos solo se conserva el nombre.\n\nPuntos a revisar:\n• Identificar la jurisdicción y los hechos relevantes con documentación primaria.\n• Contrastar cualquier referencia jurídica directamente en una fuente oficial.\n• Solicitar revisión profesional antes de tomar decisiones o presentar escritos.\n\nNo constituye asesoramiento jurídico. No se generó una conclusión legal verificada.',createdAt:new Date().toISOString(),attachments:[]};
    const next={...target,title:target.messages.length?target.title:(draft.trim().slice(0,44)||target.title),messages:[...target.messages,userMessage,assistantMessage],attachments:[...target.attachments,...pendingFiles],updatedAt:new Date().toISOString()};
    setConversations(items=>[next,...items.filter(c=>c.id!==next.id)]);setActiveId(next.id);setDraft('');setPendingFiles([]);notify('Respuesta de demostración agregada. No se consultaron fuentes ni IA.');
    setTimeout(()=>scrollRef.current?.scrollTo({top:scrollRef.current.scrollHeight,behavior:'smooth'}),40);
  };
  const rename = (conversation:Conversation) => { const name=window.prompt('Nuevo nombre para la conversación',conversation.title); if(name?.trim()){setConversations(items=>items.map(c=>c.id===conversation.id?{...c,title:name.trim()}:c));notify('Conversación renombrada localmente.');} };
  const remove = (conversation:Conversation) => { if(window.confirm(`¿Eliminar “${conversation.title}” de este dispositivo?`)){setConversations(items=>items.filter(c=>c.id!==conversation.id));if(activeId===conversation.id)setActiveId(null);notify('Conversación eliminada localmente.');} };
  const removeAttachment=(attachmentId:string)=>setPendingFiles(items=>items.filter(item=>item.id!==attachmentId));
  const removeSavedAttachment=(conversationId:string, attachmentId:string)=>setConversations(items=>items.map(conversation=>conversation.id!==conversationId?conversation:{...conversation,attachments:conversation.attachments.filter(file=>file.id!==attachmentId),messages:conversation.messages.map(message=>({...message,attachments:message.attachments.filter(file=>file.id!==attachmentId)}))}));
  return <div className="chat-layout">
    <aside className="chat-history"><button className="btn btn-primary" style={{ width:'100%' }} onClick={newConversation} data-testid="button-new-conversation"><Plus size={14}/> Nueva conversación</button><div className="search-wrap"><Search size={14}/><input className="field" aria-label="Buscar conversaciones" placeholder="Buscar historial…" value={query} onChange={e=>setQuery(e.target.value)} data-testid="input-search-conversations"/></div><div className="eyebrow">HISTORIAL LOCAL · {filtered.length}</div>
      {filtered.map(conversation=><div key={conversation.id} style={{ display:'flex',alignItems:'center' }}><button className={`conversation-link ${activeId===conversation.id?'active':''}`} onClick={()=>setActiveId(conversation.id)} data-testid={`button-conversation-${conversation.id}`}><MessageSquareText size={13} style={{ verticalAlign:'middle',marginRight:7 }}/>{conversation.title}</button><button className="icon-button" style={{ width:30,height:30,flex:'none',border:0,background:'transparent' }} aria-label={`Acciones de ${conversation.title}`} onClick={()=>{const action=window.prompt('Escribí renombrar o eliminar');if(action?.toLowerCase()==='renombrar')rename(conversation);if(action?.toLowerCase()==='eliminar')remove(conversation);}} data-testid={`button-conversation-actions-${conversation.id}`}><span aria-hidden="true">···</span></button></div>)}
      {!filtered.length&&<p className="record-meta">{conversations.length?'No hay coincidencias.':'Aún no hay conversaciones locales.'}</p>}
      {storageError&&<p role="alert" className="record-meta">{storageError}</p>}
      <div className="side-note" style={{ display:'block', margin:'18px 0 0' }}>Conversaciones guardadas solo en este navegador.</div>
    </aside>
    <section className="chat-workspace"><div className="chat-top"><div><strong style={{ fontSize:13 }}>{active?.title ?? 'LexIAPY Chat'}</strong><div className="record-meta">Modo demostración · sin IA conectada</div></div><Link href="/fuentes" className="btn btn-sm" data-testid="link-chat-sources"><BookOpen size={13}/> Fuentes</Link></div>
      <div className="chat-scroll" ref={scrollRef}>
        {!active?.messages.length ? <div className="chat-empty"><div><div className="empty-icon"><Sparkles size={19}/></div><div className="eyebrow">LEXIAPY CHAT · DEMO</div><h2 className="page-title" style={{ fontSize:32 }}>¿Qué estás investigando?</h2><p className="page-description" style={{ margin:'10px auto',maxWidth:460 }}>Este espacio guarda tus mensajes localmente y muestra una respuesta ilustrativa. No responde consultas jurídicas reales ni verifica información.</p><div className="notice" style={{ maxWidth:520, textAlign:'left',margin:'22px auto' }}><ShieldAlert size={16}/><span>No incluyas datos sensibles. Para verificar información, visitá directamente las fuentes oficiales del directorio.</span></div><button className="btn" onClick={newConversation} data-testid="button-start-conversation"><Plus size={14}/> Iniciar conversación</button></div></div> : active.messages.map(message=><article className={`message ${message.role}`} key={message.id} data-testid={`message-${message.id}`}><div className="message-role">{message.role==='user'?'Tu consulta':'LexIA · respuesta de demostración'}</div><div className="message-bubble">{message.text}{message.attachments.map(file=><div key={file.id} style={{ marginTop:8,padding:9,borderRadius:8,background:'hsl(var(--muted))' }}><div className="attachment-chip"><FileText size={12}/>{file.name}{file.textContent===undefined&&<span>· contenido no extraído</span>}{file.textContent!==undefined&&<span>· texto leído localmente · {file.textContent.length} caracteres</span>}<button aria-label={`Quitar ${file.name} de la conversación`} onClick={()=>removeSavedAttachment(active.id,file.id)} data-testid={`button-remove-saved-attachment-${file.id}`}><X size={12}/></button></div>{file.textContent!==undefined&&<details style={{ marginTop:7 }}><summary style={{ cursor:'pointer',fontSize:10 }} data-testid={`summary-attachment-text-${file.id}`}>Ver texto extraído localmente</summary><pre style={{ maxHeight:180,overflow:'auto',whiteSpace:'pre-wrap',fontSize:10,fontFamily:'var(--app-font-mono)' }}>{file.textContent}</pre></details>}</div>)}</div></article>)}
      </div>
      {active?.messages.some(message=>message.role==='assistant') && <div className="chat-source-panel" data-testid="chat-source-panel"><strong>Panel de fuentes · esta respuesta no tiene citas</strong><br/>Institución: No identificado / No verificado · Título de ley o resolución: No identificado / No verificado · Artículo/identificador: No identificado / No verificado.<br/>URL primaria vinculada: ninguna. Fecha de consulta/verificación: el portal no ha sido consultado por la app. <Link href="/fuentes" data-testid="link-chat-official-directory">Abrir directorio oficial</Link>.<details style={{ marginTop: 8 }}><summary style={{ cursor: 'pointer' }} data-testid="summary-chat-source-directory">Ver portales oficiales disponibles · no consultados ni citados</summary><div style={{ maxHeight: 180, overflowY: 'auto', marginTop: 8 }}>{officialSources.map(source=><div key={source.id} style={{ padding: '8px 0', borderTop: '1px solid hsl(var(--border))' }} data-testid={`chat-source-reference-${source.id}`}><strong>{source.institution}</strong><br/>Norma/resolución: No identificada / No verificada · Artículo/identificador: No verificado.<br/>URL primaria: <a href={source.url} target="_blank" rel="noopener noreferrer" style={{ overflowWrap: 'anywhere' }}>{source.url}</a><br/>Fecha: portal no consultado por LexIA.</div>)}</div></details></div>}
      <div className="chat-composer"><div className="composer-box">{pendingFiles.map(file=><span className="attachment-chip" key={file.id} data-testid={`attachment-${file.id}`}><FileText size={12}/>{file.name}{file.textContent===undefined&&<span>· solo nombre</span>}<button aria-label={`Quitar ${file.name}`} onClick={()=>removeAttachment(file.id)} data-testid={`button-remove-attachment-${file.id}`}><X size={12}/></button></span>)}<textarea className="field" aria-label="Escribí tu consulta" placeholder="Escribí una consulta de demostración…" value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}}} data-testid="textarea-chat-message"/><div className="composer-controls"><div><input ref={fileRef} type="file" multiple accept=".txt,.md,.pdf,.doc,.docx,.rtf" hidden onChange={e=>{void attachFiles(e.target.files);e.currentTarget.value='';}} data-testid="input-chat-file"/><button className="btn btn-sm" onClick={()=>fileRef.current?.click()} data-testid="button-attach-file"><Upload size={13}/> Adjuntar</button><span className="record-meta" style={{ marginLeft:8 }}>TXT/MD: texto local · otros: solo nombre</span></div><button className="btn btn-primary btn-sm" onClick={send} data-testid="button-send-message"><Send size={13}/> Enviar</button></div></div><div className="record-meta" style={{ textAlign:'center',marginTop:8 }}>Demo local · no es asesoramiento jurídico · sin conexión a IA</div></div>
    </section>
  </div>;
}
