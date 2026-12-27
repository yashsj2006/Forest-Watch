import { useEffect, useState, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import {
  LayoutDashboard, Map, Table2, FileBarChart, LogOut, Bell, Search, ChevronLeft,
  ChevronRight, TreePine, AlertTriangle, CheckCircle2, Clock3, ArrowUpRight,
  MapPin, CalendarDays, ScanLine, ShieldCheck, X, Menu, LocateFixed
} from 'lucide-react';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend, Filler } from 'chart.js';
import { Line, Doughnut, Bar } from 'react-chartjs-2';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, Circle } from 'react-leaflet';
import L from 'leaflet';
import './App.css';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend, Filler);

const api = axios.create({ baseURL: '/api' });
api.interceptors.request.use(config => {
  const token = localStorage.getItem('forestwatch_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const AuthContext = createContext(null);
function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    if (!localStorage.getItem('forestwatch_token')) {
      setChecking(false);
      return;
    }
    api.get('/auth/me')
      .then(({ data }) => {
        setUser(data);
        localStorage.setItem('forestwatch_user', JSON.stringify(data));
      })
      .catch(() => {
        localStorage.removeItem('forestwatch_token');
        localStorage.removeItem('forestwatch_user');
      })
      .finally(() => setChecking(false));
  }, []);
  const login = (token, nextUser) => {
    localStorage.setItem('forestwatch_token', token);
    localStorage.setItem('forestwatch_user', JSON.stringify(nextUser));
    setUser(nextUser);
  };
  const logout = () => {
    localStorage.removeItem('forestwatch_token');
    localStorage.removeItem('forestwatch_user');
    setUser(null);
  };
  return <AuthContext.Provider value={{ user, checking, login, logout }}>{children}</AuthContext.Provider>;
}
function useAuth() { return useContext(AuthContext); }

function Protected({ children }) {
  const { user, checking } = useAuth();
  if (checking) return <div className="auth-loading">Checking your session…</div>;
  return user ? children : <Navigate to="/login" replace />;
}

function GuestOnly({ children }) {
  const { user, checking } = useAuth();
  if (checking) return <div className="auth-loading">Checking your session…</div>;
  return user ? <Navigate to="/dashboard" replace /> : children;
}

function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const { login } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState(isSignup ? '' : 'reviewer@forestwatch.demo');
  const [password, setPassword] = useState(isSignup ? '' : 'ForestWatch!2026');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async e => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const { data } = await api.post(isSignup ? '/auth/register' : '/auth/login',
        isSignup ? { name, email, password } : { email, password });
      login(data.token, data.user);
      navigate('/dashboard');
    } catch (err) { setError(err.response?.data?.message || (isSignup ? 'Unable to create account' : 'Unable to sign in')); }
    finally { setLoading(false); }
  };
  return (
    <div className="login-page">
      <div className="login-brand">
        <div className="brand-mark large"><TreePine size={30}/><span /></div>
        <h1>ForestWatch</h1>
        <p>Intelligent forest-cover monitoring</p>
      </div>
      <form className="login-card" onSubmit={submit}>
        <div><span className="eyebrow">ENVIRONMENTAL INTELLIGENCE</span><h2>{isSignup ? 'Create your account' : 'Welcome back'}</h2><p>{isSignup ? 'Join the workspace to review forest-cover alerts.' : 'Sign in to review forest-cover alerts.'}</p></div>
        {error && <div className="alert-error">{error}</div>}
        {isSignup && <label>Full name<input type="text" value={name} onChange={e=>setName(e.target.value)} autoComplete="name" minLength="2" maxLength="80" required /></label>}
        <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required /></label>
        <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete={isSignup ? 'new-password' : 'current-password'} minLength="8" required /></label>
        <button className="primary-btn full" disabled={loading}>{loading ? (isSignup ? 'Creating account...' : 'Signing in...') : (isSignup ? 'Create account' : 'Sign in')} <ArrowUpRight size={17}/></button>
        {isSignup
          ? <p className="auth-switch">Already have an account? <NavLink to="/login">Sign in</NavLink></p>
          : <><div className="demo-box"><strong>Demo reviewer account</strong><span>reviewer@forestwatch.demo</span><span>Password: ForestWatch!2026</span></div><p className="auth-switch">New to ForestWatch? <NavLink to="/signup">Create an account</NavLink></p></>}
        <p className="synthetic-note"><ShieldCheck size={14}/> Review decisions require a human explanation.</p>
      </form>
    </div>
  );
}

function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <div className="app-shell">
      <aside className={open ? 'sidebar open' : 'sidebar'}>
        <div className="sidebar-brand"><div className="brand-mark"><TreePine size={22}/><span /></div><strong>ForestWatch</strong></div>
        <nav>
          <NavLink to="/dashboard"><LayoutDashboard/> <span>Overview</span></NavLink>
          <NavLink to="/alerts"><Table2/> <span>Alert Explorer</span></NavLink>
          <NavLink to="/map"><Map/> <span>Forest Map</span></NavLink>
          <NavLink to="/reports"><FileBarChart/> <span>Reports</span></NavLink>
        </nav>
        <div className="sidebar-footer">
          <div className="reviewer-avatar">{user?.name?.charAt(0) || 'R'}</div>
          <div><strong>{user?.name}</strong><span>{user?.role}</span></div>
          <button onClick={logout} title="Sign out"><LogOut size={18}/></button>
        </div>
      </aside>
      {open && <button className="mobile-overlay" onClick={()=>setOpen(false)} aria-label="Close navigation"/>}
      <main>
        <header className="topbar">
          <button className="menu-btn" onClick={()=>setOpen(true)}><Menu/></button>
          <div className="topbar-title"><span>Operational workspace</span></div>
          <div className="top-actions"><button className="icon-btn"><Search size={18}/></button><button className="icon-btn notification"><Bell size={18}/><i/></button></div>
        </header>
        <div className="page-content"><Routes>
          <Route path="/dashboard" element={<Dashboard/>}/>
          <Route path="/alerts" element={<AlertExplorer/>}/>
          <Route path="/alerts/:id" element={<AlertDetail/>}/>
          <Route path="/map" element={<ForestMap/>}/>
          <Route path="/reports" element={<Reports/>}/>
          <Route path="*" element={<Navigate to="/dashboard" replace/>}/>
        </Routes></div>
      </main>
    </div>
  );
}

function PageHeader({ eyebrow, title, action }) {
  return <div className="page-header"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1></div>{action}</div>;
}

function StatCard({ icon: Icon, label, value, tone, detail }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={20}/></div><div><span>{label}</span><strong>{value ?? '—'}</strong><small>{detail}</small></div></div>;
}

function PriorityBadge({ priority }) {
  return <span className={`badge priority-${priority?.toLowerCase()}`}>{priority}</span>;
}
function StatusBadge({ status }) {
  return <span className={`badge status-${status?.toLowerCase().replaceAll(' ', '-')}`}><i/> {status}</span>;
}

function Dashboard() {
  const [data, setData] = useState(null);
  useEffect(()=>{ api.get('/alerts/statistics').then(r=>setData(r.data)).catch(()=>{}); },[]);
  const lineData = {
    labels:['Jul','Aug','Sep','Oct','Nov','Dec'],
    datasets:[{label:'Detected alerts',data:[8,12,10,17,13,19],borderColor:'#14785a',backgroundColor:'rgba(20,120,90,.10)',fill:true,tension:.38,pointRadius:3}]
  };
  const doughnutData = { labels:data?.priority.map(x=>x.name)||[], datasets:[{data:data?.priority.map(x=>x.value)||[],backgroundColor:['#dc6a5e','#e9b949','#4f8d78'],borderWidth:0}] };
  const barData = { labels:data?.regions.map(x=>x.name)||[], datasets:[{label:'Affected area (ha)',data:data?.regions.map(x=>x.value)||[],backgroundColor:'#2f8063',borderRadius:5}] };
  return <>
    <PageHeader eyebrow="MONITORING OVERVIEW" title="Good morning, reviewer" action={<button className="primary-btn" onClick={()=>window.location.assign('/alerts')}>Review alerts <ArrowUpRight size={16}/></button>}/>
    <div className="stats-grid">
      <StatCard icon={ScanLine} label="Total alerts" value={data?.stats.total} tone="green" detail="Synthetic demo records"/>
      <StatCard icon={Clock3} label="Pending review" value={data?.stats.pending} tone="amber" detail="Awaiting human decision"/>
      <StatCard icon={AlertTriangle} label="High priority" value={data?.stats.high} tone="red" detail="Requires attention"/>
      <StatCard icon={CheckCircle2} label="Escalated" value={data?.stats.escalated} tone="blue" detail="For further investigation"/>
    </div>
    <div className="dashboard-grid">
      <section className="panel chart-panel"><div className="panel-head"><div><span className="eyebrow">TREND</span><h3>Alerts over time</h3></div><span className="period">Last 6 months</span></div><Line data={lineData} options={{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false}},y:{beginAtZero:true,border:{display:false},ticks:{stepSize:5}}}}}/></section>
      <section className="panel priority-panel"><div className="panel-head"><div><span className="eyebrow">DISTRIBUTION</span><h3>Priority</h3></div></div><div className="doughnut-wrap"><Doughnut data={doughnutData} options={{cutout:'70%',plugins:{legend:{position:'bottom',labels:{usePointStyle:true,boxWidth:7}}}}}/></div></section>
      <section className="panel region-panel"><div className="panel-head"><div><span className="eyebrow">REGIONS</span><h3>Change by forest zone</h3></div></div><Bar data={barData} options={{indexAxis:'y',maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{beginAtZero:true,border:{display:false}},y:{grid:{display:false}}}}}/></section>
      <section className="panel recent-panel"><div className="panel-head"><div><span className="eyebrow">LATEST</span><h3>Recent alerts</h3></div><NavLink to="/alerts">View all</NavLink></div>
        <div className="recent-list">{data?.recent.map(a=><NavLink to={`/alerts/${a.alertId}`} key={a._id} className="recent-row"><div className="alert-thumb"><TreePine/></div><div><strong>{a.alertId}</strong><span>{a.forestZone}</span></div><PriorityBadge priority={a.priority}/><ChevronRight size={16}/></NavLink>)}</div>
      </section>
    </div>
  </>;
}

function AlertExplorer() {
  const [data,setData]=useState({items:[],total:0,pages:1});
  const [query,setQuery]=useState({search:'',priority:'',status:'',date:'',sort:'detectionDate',page:1});
  const [loading,setLoading]=useState(false);
  const load=()=>{setLoading(true);api.get('/alerts',{params:{...query,limit:8}}).then(r=>setData(r.data)).finally(()=>setLoading(false));};
  useEffect(()=>{load()},[query.priority,query.status,query.date,query.sort,query.page]);
  return <>
    <PageHeader eyebrow="ALERT MANAGEMENT" title="Alert Explorer" action={<button className="secondary-btn" onClick={()=>{window.open('/api/reports/export','_blank')}}>Export CSV</button>}/>
    <section className="panel explorer-panel">
      <div className="filters">
        <div className="search-box"><Search size={17}/><input placeholder="Search alert ID" value={query.search} onChange={e=>setQuery(q=>({...q,search:e.target.value}))} onKeyDown={e=>e.key==='Enter'&&load()}/></div>
        <select value={query.priority} onChange={e=>setQuery(q=>({...q,priority:e.target.value,page:1}))}><option value="">All priorities</option><option>High</option><option>Medium</option><option>Low</option></select>
        <select value={query.status} onChange={e=>setQuery(q=>({...q,status:e.target.value,page:1}))}><option value="">All statuses</option><option>Pending</option><option>Under Review</option><option>Needs More Evidence</option><option>Escalated</option><option>Dismissed</option></select>
        <input type="date" value={query.date} onChange={e=>setQuery(q=>({...q,date:e.target.value,page:1}))}/>
        <select value={query.sort} onChange={e=>setQuery(q=>({...q,sort:e.target.value,page:1}))}><option value="detectionDate">Newest first</option><option value="oldest">Oldest first</option></select>
      </div>
      <div className="table-wrap"><table><thead><tr><th>Alert ID</th><th>Forest zone</th><th>Detected</th><th>Affected area</th><th>Change</th><th>Confidence</th><th>Priority</th><th>Status</th><th/></tr></thead>
        <tbody>{loading?<tr><td colSpan="9" className="empty-state">Loading alerts...</td></tr>:data.items.map(a=><tr key={a._id}>
          <td><strong>{a.alertId}</strong>{a.isSynthetic&&<small className="synthetic">Synthetic</small>}</td><td>{a.forestZone}</td><td>{new Date(a.detectionDate).toLocaleDateString()}</td><td>{a.affectedArea} ha</td><td>{a.changePercentage}%</td><td><div className="confidence"><span><i style={{width:`${a.confidence}%`}}/></span>{a.confidence}%</div></td><td><PriorityBadge priority={a.priority}/></td><td><StatusBadge status={a.status}/></td><td><NavLink className="row-action" to={`/alerts/${a.alertId}`}><ChevronRight/></NavLink></td>
        </tr>)}</tbody></table></div>
      {!loading&&data.items.length===0&&<div className="empty-state">No alerts match these filters.</div>}
      <div className="pagination"><span>{data.total} alerts</span><div><button disabled={query.page<=1} onClick={()=>setQuery(q=>({...q,page:q.page-1}))}><ChevronLeft/></button><b>{query.page}</b><button disabled={query.page>=data.pages} onClick={()=>setQuery(q=>({...q,page:q.page+1}))}><ChevronRight/></button></div></div>
    </section>
  </>;
}

function ForestMap() {
  const [alerts,setAlerts]=useState([]);
  const [map,setMap]=useState(null);
  const [deviceLocation,setDeviceLocation]=useState(null);
  const [locationMessage,setLocationMessage]=useState('');
  useEffect(()=>{api.get('/alerts',{params:{limit:100}}).then(r=>setAlerts(r.data.items)).catch(()=>{});},[]);
  const markerIcon=(a)=>L.divIcon({className:'custom-marker',html:`<div class="pin ${a.priority.toLowerCase()} ${['Dismissed','Escalated'].includes(a.status)?'muted':''}"><i></i></div>`,iconSize:[28,28],iconAnchor:[14,28],popupAnchor:[0,-25]});
  const locateMe=()=>{
    setLocationMessage('');
    if(!navigator.geolocation){setLocationMessage('Location is not supported by this browser.');return;}
    navigator.geolocation.getCurrentPosition(
      ({coords})=>{const point=[coords.latitude,coords.longitude];setDeviceLocation({point,accuracy:coords.accuracy});map?.flyTo(point,12,{duration:1.2});setLocationMessage('Map centered on your device location.');},
      error=>setLocationMessage(error.code===1?'Location permission was denied. Allow location access in your browser and try again.':error.code===2?'Your current location could not be determined. Try again or check device location settings.':'Location request timed out. Try again.'),
      {enableHighAccuracy:true,timeout:12000,maximumAge:60000}
    );
  };
  const fitAlerts=()=>{
    if(!map||!alerts.length)return;
    map.fitBounds(L.latLngBounds(alerts.map(a=>[a.coordinates.coordinates[1],a.coordinates.coordinates[0]])),{padding:[35,35],maxZoom:5});
  };
  return <>
    <PageHeader eyebrow="GEOSPATIAL VIEW" title="Forest alert map" action={<span className="map-label"><span/> Synthetic demo alerts · live map imagery</span>}/>
    <section className="map-layout">
      <div className="map-panel"><MapContainer ref={instance=>{if(instance)setMap(instance);}} center={[-3.4653,-60.0217]} zoom={6} scrollWheelZoom className="leaflet-map">
        <TileLayer attribution='Imagery &copy; Esri, Maxar, Earthstar Geographics, and the GIS User Community' url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"/>
        {alerts.map(a=><Marker key={a._id} position={[a.coordinates.coordinates[1],a.coordinates.coordinates[0]]} icon={markerIcon(a)}>
          <Popup><div className="map-popup"><strong>{a.alertId} · {a.forestZone}</strong><span>{new Date(a.detectionDate).toLocaleDateString()}</span><span>{a.affectedArea} ha affected · {a.status}</span><NavLink to={`/alerts/${a.alertId}`}>Open alert <ArrowUpRight size={14}/></NavLink></div></Popup>
        </Marker>)}
        {deviceLocation&&<><Circle center={deviceLocation.point} radius={deviceLocation.accuracy} pathOptions={{color:'#3479c5',fillColor:'#5a9be0',fillOpacity:.12,weight:1}}/><CircleMarker center={deviceLocation.point} radius={7} pathOptions={{color:'#fff',weight:2,fillColor:'#3479c5',fillOpacity:1}}><Popup>Your device location (approximate)</Popup></CircleMarker></>}
      </MapContainer><div className="map-tools"><button onClick={locateMe}><LocateFixed size={16}/> My location</button><button onClick={fitAlerts}><MapPin size={16}/> Fit alerts</button></div>{locationMessage&&<div className="location-message" role="status">{locationMessage}<button onClick={()=>setLocationMessage('')} aria-label="Dismiss location message">×</button></div>}</div>
      <aside className="map-sidebar"><span className="eyebrow">ALERT LOCATIONS</span><h3>{alerts.length} synthetic records</h3><div className="legend"><div><i className="high"/> High priority</div><div><i className="medium"/> Medium priority</div><div><i className="low"/> Low priority</div></div><div className="map-alert-list">{alerts.map(a=><NavLink to={`/alerts/${a.alertId}`} key={a._id}><MapPin size={16}/><div><strong>{a.alertId}</strong><span>{a.forestZone}</span></div><ChevronRight size={15}/></NavLink>)}</div></aside>
    </section>
  </>;
}

function getSatelliteTileUrl([longitude, latitude]) {
  const zoom = 13;
  const scale = 2 ** zoom;
  const x = Math.floor(((longitude + 180) / 360) * scale);
  const latitudeRadians = latitude * Math.PI / 180;
  const y = Math.floor(
    (1 - Math.log(Math.tan(latitudeRadians) + 1 / Math.cos(latitudeRadians)) / Math.PI) / 2 * scale
  );
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${y}/${x}`;
}

function AlertDetail() {
  const { id }=useParams();
  const [alert,setAlert]=useState(null);
  const [audit,setAudit]=useState([]);
  const [decision,setDecision]=useState('');
  const [reason,setReason]=useState('');
  const [notes,setNotes]=useState('');
  const [message,setMessage]=useState('');
  const [loading,setLoading]=useState(false);
  const load=async()=>{const [a,b]=await Promise.all([api.get(`/alerts/${id}`),api.get(`/audit/${id}`)]);setAlert(a.data);setDecision(a.data.status);setAudit(b.data);};
  useEffect(()=>{load().catch(()=>setAlert(null));},[id]);
  const submit=async e=>{e.preventDefault();if(!reason.trim()){setMessage('A decision reason is mandatory.');return;}setLoading(true);setMessage('');
    try{await api.post('/reviews',{alertId:id,decision,reason,observations:notes});await load();setMessage('Decision saved to the permanent audit trail.');}
    catch(err){setMessage(err.response?.data?.message||'Unable to save decision');}finally{setLoading(false);}
  };
  if(!alert)return <div className="empty-state large">Loading alert evidence...</div>;
  return <>
    <PageHeader eyebrow={`ALERT ${alert.alertId}`} title={alert.forestZone} action={<StatusBadge status={alert.status}/>}/>
    <div className="detail-grid">
      <div className="detail-main">
        <section className="panel evidence-panel"><div className="panel-head"><div><span className="eyebrow">SATELLITE IMAGERY</span><h3>Location imagery context</h3></div><span className="synthetic-chip">Real basemap · synthetic alert data</span></div>
          <div className="images">
            <figure><img src={getSatelliteTileUrl(alert.coordinates.coordinates)} alt={`Esri satellite basemap tile near ${alert.forestZone}`}/><figcaption><span>Satellite basemap</span><strong>Capture date not provided</strong></figcaption></figure>
            <figure className="highlight-image"><img src={getSatelliteTileUrl(alert.coordinates.coordinates)} alt={`Same satellite basemap with illustrative alert highlight near ${alert.forestZone}`}/><svg className="change-highlight" viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden="true"><path d="M170 96 Q215 65 270 93 Q296 108 280 164 Q237 187 190 164 Z"/></svg><figcaption><span>Illustrative change highlight</span><strong>Synthetic · not a dated capture</strong></figcaption></figure>
          </div>
          <div className="quality-row"><span><b>Imagery source</b>Esri World Imagery</span><span><b>Capture date</b>Not provided by tile provider</span><span><b>Alert record</b>Synthetic demonstration</span></div>
        </section>
        <section className="panel score-panel"><div className="panel-head"><div><span className="eyebrow">TRANSPARENT PRIORITIZATION</span><h3>Review priority score</h3></div><div className="score-ring" style={{'--score':`${alert.priorityScore*3.6}deg`}}><strong>{alert.priorityScore}</strong><span>/100</span></div></div>
          <div className="factor-list">{alert.factors.map((f,i)=><div className="factor" key={i}><div><strong>{f.name}</strong><span>{f.detail}</span></div><b>{f.score}/{f.max}</b><div className="factor-bar"><i style={{width:`${f.score/f.max*100}%`}}/></div></div>)}</div>
          <div className="score-explanation"><AlertTriangle size={18}/><span><strong>{alert.priority} priority — review warranted</strong>This score prioritizes human review. It does not establish illegal activity or a confirmed cause.</span></div>
        </section>
      </div>
      <aside className="detail-side">
        <section className="panel info-panel"><span className="eyebrow">ALERT INFORMATION</span><div className="info-grid"><div><span>Alert ID</span><strong>{alert.alertId}</strong></div><div><span>Detected</span><strong>{new Date(alert.detectionDate).toLocaleDateString()}</strong></div><div><span>Area</span><strong>{alert.affectedArea} ha</strong></div><div><span>Change</span><strong>{alert.changePercentage}%</strong></div><div><span>Confidence</span><strong>{alert.confidence}%</strong></div><div><span>Priority</span><PriorityBadge priority={alert.priority}/></div></div><div className="coordinates"><MapPin size={16}/><span>{alert.coordinates.coordinates[1].toFixed(4)}, {alert.coordinates.coordinates[0].toFixed(4)}</span></div></section>
        <section className="panel review-panel"><span className="eyebrow">HUMAN REVIEW</span><h3>Record decision</h3><form onSubmit={submit}>
          <label>Decision<select value={decision} onChange={e=>setDecision(e.target.value)}><option>Pending</option><option>Under Review</option><option>Needs More Evidence</option><option>Escalated</option><option>Dismissed</option></select></label>
          {decision==='Dismissed'&&<label>Dismissal reason<select value={reason} onChange={e=>setReason(e.target.value)}><option value="">Select a reason</option><option>Cloud or shadow interference</option><option>Seasonal vegetation change</option><option>Image-quality problem</option><option>Duplicate alert</option><option>Other verified explanation</option></select></label>}
          {decision==='Escalated'&&<label>Escalation reason<input value={reason} onChange={e=>setReason(e.target.value)} placeholder="Why does this need further investigation?"/></label>}
          {!['Dismissed','Escalated'].includes(decision)&&<label>Reason / explanation<textarea value={reason} onChange={e=>setReason(e.target.value)} placeholder="Provide a mandatory explanation"/></label>}
          <label>Supporting observations<textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Optional supporting notes"/></label>
          {message&&<div className={message.includes('saved')?'success-message':'alert-error'}>{message}</div>}
          <button className="primary-btn full" disabled={loading}>{loading?'Saving...':'Save decision'} <CheckCircle2 size={16}/></button>
        </form></section>
      </aside>
      <section className="panel audit-panel"><div className="panel-head"><div><span className="eyebrow">AUDIT TRAIL</span><h3>Permanent review history</h3></div><span className="locked"><ShieldCheck size={14}/> Immutable record</span></div>
        <div className="timeline">{audit.length?audit.map((l,i)=><div className="timeline-row" key={l._id||i}><div className="timeline-dot"/><div><strong>{l.action}</strong><span>{l.reviewerId?.name||'Demo Reviewer'} · {new Date(l.createdAt||l.timestamp).toLocaleString()}</span><p>{l.reason}</p>{l.reviewerNotes&&<small>Notes: {l.reviewerNotes}</small>}</div><StatusBadge status={l.newStatus}/></div>):<div className="empty-state">No audit events have been recorded yet.</div>}</div>
      </section>
    </div>
  </>;
}

function Reports() {
  const [data,setData]=useState(null);
  useEffect(()=>{api.get('/reports/summary').then(r=>setData(r.data)).catch(()=>{});},[]);
  const monthData={labels:data?.byMonth.map(x=>x.name)||[],datasets:[{label:'Alerts',data:data?.byMonth.map(x=>x.value)||[],borderColor:'#14785a',backgroundColor:'rgba(20,120,90,.12)',fill:true,tension:.4}]};
  const regionData={labels:data?.byRegion.map(x=>x.name)||[],datasets:[{label:'Alerts',data:data?.byRegion.map(x=>x.value)||[],backgroundColor:'#487d66',borderRadius:5}]};
  const download=async()=>{const res=await api.get('/reports/export',{responseType:'blob'});const url=URL.createObjectURL(res.data);const a=document.createElement('a');a.href=url;a.download='forestwatch-alerts.csv';a.click();URL.revokeObjectURL(url);};
  return <>
    <PageHeader eyebrow="ANALYTICS & REPORTING" title="Environmental reports" action={<button className="primary-btn" onClick={download}>Export CSV <ArrowUpRight size={16}/></button>}/>
    <div className="stats-grid report-stats">
      <StatCard icon={ScanLine} label="Total alerts" value={data?.total} tone="green"/>
      <StatCard icon={AlertTriangle} label="Escalated" value={data?.escalated} tone="red"/>
      <StatCard icon={X} label="Dismissed" value={data?.dismissed} tone="amber"/>
      <StatCard icon={Clock3} label="Pending" value={data?.pending} tone="blue"/>
    </div>
    <div className="dashboard-grid">
      <section className="panel chart-panel"><div className="panel-head"><div><span className="eyebrow">MONTHLY TREND</span><h3>Alerts by month</h3></div></div><Line data={monthData} options={{maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false}},y:{beginAtZero:true,border:{display:false}}}}}/></section>
      <section className="panel region-panel"><div className="panel-head"><div><span className="eyebrow">REGIONAL LOAD</span><h3>Alerts by region</h3></div></div><Bar data={regionData} options={{maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{ticks:{maxRotation:35,minRotation:35}},y:{beginAtZero:true,border:{display:false}}}}}/></section>
    </div>
  </>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<GuestOnly><AuthPage mode="login"/></GuestOnly>}/>
          <Route path="/signup" element={<GuestOnly><AuthPage mode="signup"/></GuestOnly>}/>
          <Route path="/*" element={<Protected><Layout/></Protected>}/>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
