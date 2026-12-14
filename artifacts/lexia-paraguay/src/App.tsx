import { useEffect, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Archive, BookOpen, BriefcaseBusiness, Calculator, CalendarClock, ChevronLeft, ChevronRight, FileEdit, FolderOpen, Home, Landmark, Menu, MessageSquareText, Moon, NotebookPen, PanelLeftClose, PanelLeftOpen, Sun, X, MoreHorizontal, Settings2 } from 'lucide-react';
import { Link, Route, Router as WouterRouter, Switch, useLocation } from 'wouter';
import { CasesPage, ChatPage, DeadlinesPage, DraftsPage, FeesPage, HomePage, LibraryPage, NotesPage, ProfilePage, SourcesPage, TasksPage } from './pages/WorkspacePages';

const queryClient = new QueryClient();
const navigation = [
  { label: 'Inicio', href: '/', icon: Home, group: 'PRINCIPAL' },
  { label: 'Chat jurídico · demo', href: '/chat', icon: MessageSquareText, group: 'PRINCIPAL' },
  { label: 'Biblioteca local', href: '/biblioteca', icon: BookOpen, group: 'PRINCIPAL' },
  { label: 'Fuentes oficiales', href: '/fuentes', icon: Landmark, group: 'PRINCIPAL' },
  { label: 'Expedientes', href: '/expedientes', icon: FolderOpen, group: 'TRABAJO' },
  { label: 'Despacho', href: '/despacho', icon: BriefcaseBusiness, group: 'TRABAJO' },
  { label: 'Vigilancia manual', href: '/vigilancia', icon: CalendarClock, group: 'TRABAJO' },
  { label: 'Redactor', href: '/redactor', icon: FileEdit, group: 'HERRAMIENTAS' },
  { label: 'Honorarios', href: '/honorarios', icon: Calculator, group: 'HERRAMIENTAS' },
  { label: 'Notas', href: '/notas', icon: NotebookPen, group: 'HERRAMIENTAS' },
  { label: 'Cuenta local', href: '/cuenta', icon: Settings2, group: 'PREFERENCIAS' },
];
const mobilePrimary = new Set(['/', '/chat', '/biblioteca', '/expedientes']);
const titles: Record<string,string> = Object.fromEntries(navigation.map(item=>[item.href,item.label]));

function readTheme(): 'light'|'dark' {
  try { const settings=JSON.parse(localStorage.getItem('lexia:settings')??'{}') as {theme?:'light'|'dark'}; return settings.theme==='dark'?'dark':'light'; } catch { return 'light'; }
}
function persistTheme(theme:'light'|'dark') {
  try { const settings=JSON.parse(localStorage.getItem('lexia:settings')??'{}') as Record<string,unknown>; localStorage.setItem('lexia:settings',JSON.stringify({...settings,theme})); } catch { /* Theme remains active for this session. */ }
}
function Router() {
  const [location] = useLocation();
  const [collapsed,setCollapsed]=useState(false);
  const [theme,setTheme]=useState<'light'|'dark'>(readTheme);
  const [message,setMessage]=useState('');
  const [moreOpen,setMoreOpen]=useState(false);
  const notify=(text:string)=>{setMessage(text);window.setTimeout(()=>setMessage(''),3000);};
  useEffect(()=>{document.documentElement.classList.toggle('dark',theme==='dark');persistTheme(theme);},[theme]);
  useEffect(()=>{setMoreOpen(false);},[location]);
  return <div className="app-shell">
    <aside className={`sidebar ${collapsed?'is-collapsed':''}`}>
      <Link href="/" className="brand" aria-label="LexIA Paraguay, inicio" data-testid="link-brand-home"><span className="brand-mark">L</span><span className="brand-copy"><span className="brand-name">LexIA Paraguay</span><span className="brand-sub">LexIAPY · local demo</span></span></Link>
      <nav aria-label="Navegación principal">{['PRINCIPAL','TRABAJO','HERRAMIENTAS','PREFERENCIAS'].map(group=><div key={group}><div className="nav-caption">{group}</div><div className="nav-list">{navigation.filter(item=>item.group===group).map(({label,href,icon:Icon})=><Link href={href} key={href} title={collapsed?label:undefined} aria-label={label} className={`nav-item ${location===href?'active':''}`} data-testid={`nav-${href==='/'?'inicio':href.slice(1)}`}><Icon/><span className="nav-label">{label}</span></Link>)}</div></div>)}</nav>
      <div className="side-bottom"><div className="nav-list"><button className="nav-item" onClick={()=>setCollapsed(value=>!value)} aria-label={collapsed?'Expandir navegación':'Contraer navegación'} data-testid="button-toggle-sidebar">{collapsed?<PanelLeftOpen/>:<PanelLeftClose/>}<span className="nav-label">Contraer menú</span></button></div><div className="side-note">Datos locales en este dispositivo. No hay inicio de sesión ni conexión a servicios jurídicos.</div></div>
    </aside>
    <div className="shell-main">
      <header className="topbar"><div className="top-left"><button className="icon-button collapse-control" aria-label={collapsed?'Expandir navegación':'Contraer navegación'} onClick={()=>setCollapsed(value=>!value)} data-testid="button-collapse-nav">{collapsed?<ChevronRight size={16}/>:<ChevronLeft size={16}/>}</button><span className="crumb">LexIA Paraguay <span style={{ margin:'0 7px' }}>/</span> {titles[location]??'Espacio local'}</span></div><div className="top-right"><span className="crumb" style={{ display:'flex',alignItems:'center',gap:6 }}><span style={{ width:6,height:6,borderRadius:'50%',background:'hsl(var(--primary))' }}/> Solo dispositivo</span><button className="icon-button" aria-label={theme==='dark'?'Cambiar a tema claro':'Cambiar a tema oscuro'} onClick={()=>setTheme(theme==='dark'?'light':'dark')} data-testid="button-toggle-theme">{theme==='dark'?<Sun size={16}/>:<Moon size={16}/>}</button><Link href="/cuenta" className="top-avatar" aria-label="Cuenta local" data-testid="link-account-avatar">L</Link></div></header>
      <Switch>
        <Route path="/" component={HomePage}/>
        <Route path="/chat"><ChatPage notify={notify}/></Route>
        <Route path="/biblioteca"><LibraryPage notify={notify}/></Route>
        <Route path="/fuentes" component={SourcesPage}/>
        <Route path="/expedientes"><CasesPage notify={notify}/></Route>
        <Route path="/despacho"><TasksPage notify={notify}/></Route>
        <Route path="/vigilancia"><DeadlinesPage notify={notify}/></Route>
        <Route path="/redactor"><DraftsPage notify={notify}/></Route>
        <Route path="/honorarios"><FeesPage notify={notify}/></Route>
        <Route path="/notas"><NotesPage notify={notify}/></Route>
        <Route path="/cuenta"><ProfilePage notify={notify}/></Route>
        <Route><NotFound/></Route>
      </Switch>
    </div>
    <nav className="mobile-bottom" aria-label="Navegación móvil">
      {navigation.filter(({href})=>mobilePrimary.has(href)).map(({label,href,icon:Icon})=><Link href={href} key={href} className={`mobile-tab ${location===href?'active':''}`} aria-label={label} data-testid={`mobile-nav-${href.slice(1)||'inicio'}`}><Icon/><span>{href==='/chat'?'Chat':href==='/biblioteca'?'Biblioteca':label}</span></Link>)}
      <button className={`mobile-tab ${moreOpen?'active':''}`} onClick={()=>setMoreOpen(value=>!value)} aria-expanded={moreOpen} aria-label="Más secciones" data-testid="button-mobile-more"><MoreHorizontal/><span>Más</span></button>
    </nav>
    {moreOpen&&<div className="mobile-menu-backdrop" style={{ display:'block',position:'fixed',inset:0,zIndex:25,background:'#0e1c2b55' }} onClick={()=>setMoreOpen(false)}><div role="dialog" aria-label="Más secciones" onClick={e=>e.stopPropagation()} style={{ position:'absolute',bottom:70,left:12,right:12,borderRadius:14,background:'hsl(var(--card))',border:'1px solid hsl(var(--border))',padding:10,boxShadow:'0 14px 45px #0e1c2b33' }}><div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',padding:'5px 8px 10px' }}><strong style={{ fontSize:13 }}>Más secciones</strong><button className="icon-button" onClick={()=>setMoreOpen(false)} aria-label="Cerrar menú" data-testid="button-close-mobile-menu"><X size={15}/></button></div>{navigation.filter(({href})=>!mobilePrimary.has(href)).map(({label,href,icon:Icon})=><Link href={href} key={href} className="nav-item" style={{ color:'hsl(var(--foreground))' }} data-testid={`mobile-more-${href.slice(1)}`}><Icon/><span className="nav-label">{label}</span></Link>)}</div></div>}
    {message&&<div className="toast-message" role="status" data-testid="status-toast">{message}</div>}
  </div>;
}
function NotFound() {
  return <main className="main-content"><div className="empty-state"><div className="empty-icon"><Archive size={18}/></div><h1 className="empty-title">Esta página no existe</h1><p className="empty-copy">La ruta no coincide con una sección de LexIA Paraguay.</p><Link href="/" className="btn btn-primary" data-testid="link-not-found-home"><Home size={14}/> Volver al inicio</Link></div></main>;
}
function RoutedErrorBoundary({children}:{children:ReactNode}) {
  const [location]=useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}
function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/,'')}><RoutedErrorBoundary><Router/></RoutedErrorBoundary></WouterRouter><Toaster/></TooltipProvider></QueryClientProvider>;
}
export default App;
