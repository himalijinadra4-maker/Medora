const M=MED;
const app=document.querySelector('#app'), dialog=document.querySelector('#dialog');
const modules=['Dashboard','Reporting Worklist','Urgent Studies','In Progress','Draft Reports','Pending Verification','Final Reports','Critical Findings','Report Templates','Reports','Profile & Settings','Consent Management','Help & Support'];
const paths=['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','M5 5h14v16H5zM8 3h8v4H8zM8 12h8m-8 4h8','M12 3 2 20h20zM12 9v5m0 3v.2','M12 7v5l4 2m5-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0','M5 3h10l4 4v14H5zM8 12h8m-8 4h8','M5 3h10l4 4v14H5zm3 11 3 3 5-6','M3 7h7l2 2h9v11H3z','M12 22s8-3 8-11V5l-8-3-8 3v6c0 8 8 11 8 11zm0-15v5m0 4v.1','M6 3h13v17H6zM3 6v16h13M9 8h7m-7 4h7','M3 3v18h18M8 16v-5m5 5V7m5 9V4','M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM10 3h4l1 3 3 1 3 4v2l-3 4-3 1-1 3h-4l-1-3-3-1-3-4v-2l3-4 3-1z','M3 5h18M3 12h18M3 19h18','M18 8a6 6 0 0 0-12 0v6l-2 3h16l-2-3zM10 21h4'];
const legacyIcon=i=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[i]+'"/></svg>';
const radiologyIcons=['dashboard','imaging-orders','alertTriangle','clock','fileText','shield','imaging-reports','alertTriangle','fileText','reports','settings','menu','bell','consent-management','help-support'];
const icon=i=>imagingIcon(radiologyIcons[i])||legacyIcon(i);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const val=v=>esc(v??'—');
const btn=(label,act,arg='',cls='')=>'<button type="button" class="btn '+(cls.includes('primary')?'btn-primary':'btn-secondary')+' '+cls+'" data-act="'+act+'" data-arg="'+esc(arg)+'">'+label+'</button>';
const badge=(x,t='')=>'<span class="badge '+(t==='red'?'badge-critical':t==='green'?'badge-mint':t==='amber'?'badge-warning':'badge-neutral')+'"><span class="badge-dot"></span>'+esc(x)+'</span>';
const stateBadge=x=>badge(x,x===M.FINAL||x==='Addendum'?'green':[M.REVIEW,M.DRAFT].includes(x)?'amber':'');
const priority=x=>badge(x,x==='STAT'||x==='Urgent'?'red':'');
const date=v=>{const d=M.day(v);return M.db.profile.dateFormat==='YYYY-MM-DD'||d==='—'?d:new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'));};
const staff=M.staff.KZ;
const name=s=>esc(M.patient(s)?.name);
const person=k=>val(M.staff[k]?.name);
const isFinal=s=>s.status===M.FINAL;
const urgent=s=>['STAT','Urgent'].includes(s.priority)&&!isFinal(s);
const openCritical=()=>M.critical().filter(c=>!c.ack);
const actions={[M.READY]:'Open Study',[M.PROGRESS]:'Resume Study',[M.DRAFT]:'Continue Draft',[M.REVIEW]:'Review Report',[M.FINAL]:'View Final Report'};
const mark='<span class="mark"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5l8 7 8-7v14" stroke-width="2.3"/></svg></span>';
const brand='<div class="brand">'+mark+'<span class="label">MEDORA<small>RADIOLOGIST PORTAL</small></span></div>';
let page=0, id=null, tab=0, setting=0, authMode='login', collapsed=false, filters={}, analyticsPeriod='This Month', autosave, focusReturn, toastTimer;
const studyTabs=['Patient & Study Details','PACS Viewer','Report Editor','Previous Reports','Activity History'];
const settingsTabs=['Radiologist Profile & Credentials','Account & Notifications','Security & Authentication','Language & Preferences','Audit & Activity Trail','My Availability & Leave','Sign Out'];
const blank=message=>'<div class="empty">'+esc(message)+'</div>';
const head=(title,description='',actions='')=>'<header class="page-header"><div class="page-title-group"><h1 class="page-title">'+title+'</h1>'+(description?'<p class="page-subtitle">'+description+'</p>':'')+'</div>'+(actions?'<div class="page-actions">'+actions+'</div>':'')+'</header>';
const table=(columns,rows,message='No matching records.')=>rows.length?'<div class="table-responsive tablewrap"><table class="table medora-table"><thead><tr>'+columns.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':blank(message);
const def=rows=>'<dl class="definition">'+rows.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+val(v)+'</dd></div>').join('')+'</dl>';
const panel=(title,html,extra='')=>'<section class="panel table-card">'+(title?'<div class="panelhead card-header row between"><h2 class="card-title">'+title+'</h2>'+extra+'</div>':'')+html+'</section>';
const opt=(values,current)=>values.map(v=>'<option'+(v===current?' selected':'')+'>'+esc(v)+'</option>').join('');
const field=(label,key,value='',attrs='')=>'<label>'+label+'<input name="'+key+'" value="'+esc(value)+'" '+attrs+'></label>';
const area=(label,key,value='',required=false)=>'<label>'+label+'<textarea name="'+key+'" '+(required?'required':'')+'>'+esc(value)+'</textarea></label>';
const select=(label,key,values,selected)=>'<label>'+label+'<select name="'+key+'">'+opt(values,selected)+'</select></label>';
const avatar=(large=false,initials=staff.initials,photo=M.db.profile.photo)=>'<span class="avatar '+(large?'large':'')+'">'+(photo&&/^data:image\/(png|jpeg|webp);base64,/.test(photo)?'<img src="'+esc(photo)+'" alt="">':esc(initials))+'</span>';
function toast(message){const target=document.querySelector('#toast');target.textContent=message;target.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>target.classList.remove('show'),3700);}
function modal(title,content,footer=''){
  focusReturn=document.activeElement;
  dialog.innerHTML='<div class="modal-header"><h2 id="modal-title" class="modal-title">'+title+'</h2><button type="button" class="modal-close-btn" data-act="close" aria-label="Close">'+imagingIcon('x')+'</button></div><div class="modalbody modal-body">'+content+'</div>'+(footer?'<footer class="modal-footer">'+footer+'</footer>':'');
  dialog.setAttribute('aria-labelledby','modal-title');if(!dialog.open)dialog.showModal();
}
dialog.addEventListener('close',()=>{if(focusReturn?.isConnected)focusReturn.focus();});
function formModal(title,kind,body,submit,arg=''){
  modal(title,'<form class="stack" id="modal-form" data-form="'+kind+'" data-arg="'+esc(arg)+'">'+body+'<p class="error" role="alert"></p></form>',btn('Cancel','close')+'<button class="btn btn-primary" form="modal-form">'+submit+'</button>');
}
function confirm(title,message,run,label='Confirm'){
  modal(title,'<p>'+message+'</p>',btn('Cancel','close')+'<button class="btn btn-primary" id="confirm">'+label+'</button>');
  dialog.querySelector('#confirm').onclick=()=>{dialog.close();run();};
}
function auth(){
  const login=authMode==='login';
  const title=login?'MEDORA — Radiologist Portal':authMode==='reset'?'Forgot Password':'Sign Up';
  const credentials='<div class="auth-demo-box"><div class="auth-demo-badge">'+imagingIcon('sparkles')+' Radiologist demonstration account</div><div class="text-mono">Staff ID / Email: <strong>'+staff.id+'</strong><br><strong>'+staff.email+'</strong><br>Initial password: <strong>MedoraDemo2026!</strong></div></div>';
  const identity=field(login?'Email or Staff ID':'Email address','email',login?staff.id:'',login?'required autocomplete="username" placeholder="'+staff.id+' or staff email"':'required type="email" autocomplete="email"');
  const password='<div><div class="row between"><label for="auth-password">Password</label>'+btn('Forgot Password?','auth','reset','auth-link')+'</div><div class="auth-password"><input id="auth-password" class="form-control" name="password" type="password" autocomplete="current-password" placeholder="Enter password" value="MedoraDemo2026!" required><button type="button" class="auth-eye" data-act="password-toggle" aria-label="Show password">'+imagingIcon('eye')+'</button></div></div>';
  const remember='<label class="auth-remember"><input type="checkbox" name="remember"> Remember Me on this workstation</label>';
  app.innerHTML='<div id="auth-root"><div class="auth-wrapper radiologist-auth"><div class="auth-header"><div class="auth-logo-badge">'+imagingIcon('brand')+'</div><h1 class="auth-title">'+title+'</h1><p class="auth-subtitle">'+(login?'Radiologist Login · Radiology &amp; Diagnostic Imaging Workstation':authMode==='reset'?'Record a simulated password reset request.':'Hospital approval is required for reporting privileges.')+'</p></div>'+(login?credentials:'')+'<form class="stack" data-form="'+authMode+'">'+(authMode==='register'?field('Full name','name','','required autocomplete="name"'):'')+identity+(login?password+remember:'')+'<p class="error" role="alert"></p><button class="btn btn-primary btn-lg">'+(login?imagingIcon('lock')+' Login':'Submit Request')+'</button>'+'</form><div class="auth-signup">'+(login?'New radiology staff member? '+btn('Sign Up','auth','register','auth-link'):btn('Back to Login','auth','login','auth-link'))+'</div><p class="auth-security-note"><strong>Demonstration Prototype Notice</strong><br>Authentication and clinical role clearance are simulated locally.</p></div></div>';
}
const worklistPages=[1,2,3,4,5], reportPages=[9,6,8];
function currentSection(){return worklistPages.includes(page)?1:reportPages.includes(page)?9:page;}
function sectionTabs(){
  const pages=worklistPages.includes(page)?worklistPages:reportPages.includes(page)?reportPages:[];
  const labels={1:'All Studies',9:'Analytics'};
  return pages.length?'<nav class="tabs-header hub-tabs" aria-label="'+modules[currentSection()]+' views">'+pages.map(i=>referenceTab(labels[i]||modules[i],'page',i,page===i)).join('')+'</nav>':'';
}
function sidebar(c){
  const badgeMap={1:c[0],7:c[6]};
  const links=items=>items.map(i=>'<button type="button" class="nav-link '+(currentSection()===i?'active':'')+'" data-act="page" data-arg="'+i+'" title="'+esc(modules[i])+'" aria-label="'+esc(modules[i])+'" '+(currentSection()===i?'aria-current="page"':'')+'><span class="nav-icon">'+icon(i===11?13:i===12?14:i)+'</span><span class="nav-label">'+modules[i]+'</span>'+(badgeMap[i]?'<span class="nav-badge">'+badgeMap[i]+'</span>':'')+'</button>').join('');
  const groups=[['Radiologist Workspace',[0,1,7,9]],['Account & Governance',[11,10,12]]];
  const navigation=groups.map(([label,items],i)=>'<div class="nav-section-title '+(i?'governance-title':'')+'">'+esc(label)+'</div>'+links(items)).join('');
  return '<aside class="app-sidebar '+(collapsed?'collapsed':'')+'"><div class="sidebar-header"><div class="brand-badge">'+imagingIcon('brand')+'</div><div class="brand-info"><span class="brand-name">MEDORA</span><span class="brand-sub">RADIOLOGIST PORTAL</span></div></div><nav class="sidebar-scroll" aria-label="Workspace">'+navigation+'</nav><div class="sidebar-footer"><button type="button" class="sidebar-toggle-btn" data-act="collapse" title="'+(collapsed?'Expand Sidebar':'Collapse Sidebar')+'" aria-label="'+(collapsed?'Expand Sidebar':'Collapse Sidebar')+'"><span class="nav-icon">'+imagingIcon(collapsed?'chevronRight':'chevronLeft')+'</span><span class="toggle-text">Collapse Sidebar</span></button></div></aside>';
}
function topbar(){
  const notifications=M.db.notifications.filter(n=>M.study(n.studyId));
  const unread=notifications.filter(n=>!n.read).length;
  const online=M.db.profile.availability, status=online?'Online':'Offline';
  const dot=isOnline=>'<span class="availability-dot '+(isOnline?'online':'')+'"></span>';
  const chevron=imagingIcon('chevronDown');
  const pop=(label,summary,body,classes='')=>'<details class="top-pop '+classes+'"><summary aria-label="'+label+'">'+summary+'</summary><div class="dropdown-menu-popover active">'+body+'</div></details>';
  const item=(label,action,arg='',symbol='',cls='')=>'<button type="button" class="dropdown-item '+cls+'" data-act="'+action+'" data-arg="'+esc(arg)+'">'+(symbol?imagingIcon(symbol):'')+label+'</button>';
  return '<header class="app-topbar"><div class="topbar-left"><button type="button" class="topbar-sidebar-toggle" data-act="collapse" aria-label="Toggle Sidebar" title="Toggle Sidebar">'+icon(11)+'</button><div class="facility-dropdown-trigger" title="Assigned Imaging Center & Department"><span class="pulse-indicator"></span><span class="facility-name">'+M.hospital+'</span><span class="facility-badge">RADIOLOGY &amp; IMAGING</span></div></div><div class="topbar-center"><div class="global-search-wrapper"><span class="global-search-icon">'+imagingIcon('search')+'</span><input class="global-search-input" type="search" id="global" aria-label="Global search" placeholder="Search patients, MRN, study ID, report ID or examination..." autocomplete="off"><kbd class="search-shortcut-badge">Ctrl + K</kbd><div id="results"></div></div></div><div class="topbar-right">'+
  pop('Availability Status','<span class="system-status-indicator">'+dot(online)+status+chevron+'</span>',item(dot(true)+'Online','availability','Online','',online?'current':'')+item(dot(false)+'Offline','availability','Offline','',online?'':'current'),'availability-menu')+
  pop('Notifications'+(unread?', '+unread+' unread':''),'<span class="icon-btn">'+icon(12)+(unread?'<span class="badge-counter">'+unread+'</span>':'')+'</span>','<div class="dropdown-heading row between"><strong>Radiology Notifications</strong>'+(unread?item('Mark all as read','read-notifications','','','read-notifications'):'')+'</div><div class="notification-list">'+(notifications.length?notifications.map(n=>item('<span><strong>'+esc(n.subject)+'</strong><br><small>'+val(n.recipient)+' · '+M.time(n.at)+' · Simulated</small></span>','notification',n.id,'',n.read?'':'current')).join(''):blank('No notifications yet.'))+'</div>','notifications-menu')+
  pop('Profile menu','<span class="doctor-profile-trigger">'+avatar()+'<span class="doctor-meta"><span class="doctor-name">'+staff.name+'</span><span class="doctor-license">'+staff.id+'</span></span>'+chevron+'</span>','<div class="dropdown-heading"><strong>'+staff.name+'</strong><br><small>'+esc(staff.designation)+'<br>'+staff.id+' · Radiology &amp; Imaging</small></div>'+item('My Profile','my-profile','','user')+item('Settings','page','10','settings')+item('Help &amp; Support','page','12','help-support')+item('Sign Out','signout','','logOut','danger'),'profile-menu')+'</div></header>';
}
function alertBanner(){
  const finding=openCritical().find(c=>!M.db.profile.seenCritical?.includes(c.id));
  if(!finding)return '';
  const study=M.study(finding.studyId);
  return '<div class="critical-alert-banner"><div class="critical-alert-content">'+imagingIcon('alertTriangle')+'<span><strong>CRITICAL IMAGING ALERT:</strong> '+name(study)+' ('+esc(study.mrn)+') · '+esc(study.exam)+' · Treating clinician acknowledgment pending.</span></div><div class="critical-alert-actions"><button type="button" class="btn-banner-ack" data-act="ack-banner" data-arg="'+esc(finding.id)+'">Acknowledge Alert</button><button type="button" class="btn-banner-desk" data-act="page" data-arg="7">Open Alerts Desk</button></div></div>';
}
function counts(){
  const rows=M.assigned();
  return [rows.filter(s=>!isFinal(s)).length,rows.filter(urgent).length,rows.filter(s=>s.status===M.PROGRESS).length,rows.filter(s=>s.status===M.DRAFT).length,rows.filter(s=>s.status===M.REVIEW).length,rows.filter(s=>M.day(M.report(s)?.finalized)===M.today()).length,openCritical().length];
}
function render(){
  if(!M.session()){auth();return;}
  const s=id&&M.study(id);if(id&&!s){id=null;page=1;}
  const scrollTop=app.querySelector('.page-container')?.scrollTop||0;
  app.innerHTML='<div class="shell '+(collapsed?'collapsed':'')+'">'+sidebar(counts())+'<div class="app-main">'+topbar()+alertBanner()+'<main class="page-container">'+(s?workspace(s):sectionTabs()+[dashboard,listing,listing,listing,listing,listing,listing,critPage,templates,analytics,settings,consentPage,supportPage][page]())+'</main></div></div>';
  app.querySelector('.page-container').scrollTop=scrollTop;
  if(s&&tab===1)PACS.mount(s);
}
function goto(i){flush();id=null;page=i;tab=0;filters={};render();app.querySelector('.page-container').scrollTop=0;}
function openStudy(studyId,target=null){
  flush();const s=M.open(studyId);
  if(!s){toast('This study is unavailable to your account.');return;}
  id=s.id;if(![1,2,3,4,5,6].includes(page))page=1;
  tab=target??([M.DRAFT,M.REVIEW,M.FINAL].includes(s.status)?2:M.db.profile.defaultTab==='PACS Viewer'?1:0);render();app.querySelector('.page-container').scrollTop=0;
}
const studyCols=['Study ID','Patient Name','MRN','Study Name','Modality','Referring Doctor','Priority','Study Date','Status','Action'];
function row(s){
  const critical=M.critical().some(c=>c.studyId===s.id&& !c.ack);
  return ['<strong class="text-mono nowrap">'+esc(s.id)+'</strong>','<button type="button" class="patient-link" data-act="open" data-arg="'+esc(s.id)+'">'+name(s)+'</button>','<span class="text-mono nowrap">'+esc(s.mrn)+'</span>',esc(s.exam)+(critical?' '+badge('Critical Finding','red'):''),'<span class="modality-tag">'+esc(s.modality)+'</span>',val(s.doctor),priority(s.priority),date(s.date),stateBadge(s.status),btn(actions[s.status],'open',s.id,'btn-sm '+(s.status===M.READY?'primary':''))];
}
let dashboardTab=0;
const referenceTab=(label,act,arg,active,count)=>'<button type="button" class="tab-btn '+(active?'active':'')+'" data-act="'+act+'" data-arg="'+arg+'" aria-pressed="'+active+'">'+label+(count===undefined?'':' <span class="tab-count">'+count+'</span>')+'</button>';
function statCard(label,value,description,iconIndex,variant='',action=null){
  const tag=action===null?'article':'button';
  return '<'+tag+' class="stat-card '+variant+(action===null?'':' stat-card-clickable')+'" '+(action===null?'':'type="button" data-act="metric" data-arg="'+action+'"')+'><div class="stat-top"><span class="stat-label">'+label+'</span><span class="stat-icon-wrapper">'+icon(iconIndex)+'</span></div><div class="stat-middle"><strong class="stat-value">'+esc(value)+'</strong></div><div class="stat-meta">'+description+'</div></'+tag+'>';
}
function dashboard(){
  const c=counts(), metrics=[
    ['Pending Reports','Studies awaiting report completion.',1,''],
    ['Urgent Studies','Urgent and STAT reporting requests.',2,'alert-stat'],
    ['In Progress','Studies currently under interpretation.',3,''],
    ['Draft Reports','Saved diagnostic report drafts.',4,''],
    ['Pending Verification','Reports awaiting review and sign-off.',5,'warning-stat'],
    ['Finalized Today','Reports finalized today.',6,'mint-stat'],
    ['Critical Findings','Findings requiring communication or acknowledgment.',7,'alert-stat']
  ];
  const cards=metrics.map(([label,meta,i,variant],index)=>statCard(label,c[index],meta,i,variant,index)).join('');
  const assigned=M.assigned(), groups=[assigned,assigned.filter(s=>s.status===M.READY),assigned.filter(s=>s.status===M.PROGRESS),assigned.filter(s=>s.status===M.DRAFT),assigned.filter(s=>s.status===M.REVIEW),assigned.filter(isFinal),assigned.filter(urgent)];
  const labels=['All Studies','Ready for Reporting','In Progress','Draft','Pending Verification','Final','Urgent'];
  const worklist='<section class="card dashboard-worklist"><header class="card-header"><h2 class="card-title">'+icon(1)+'Reporting Worklist</h2>'+btn('View All Studies','page',1,'btn-sm')+'</header><div class="tabs-header">'+labels.map((label,i)=>referenceTab(label,'dashboard-tab',i,i===dashboardTab,groups[i].length)).join('')+'</div>'+table(studyCols,groups[dashboardTab].slice(0,5).map(row))+'</section>';
  return head('Radiologist Overview','Review assigned imaging studies, interpret examinations and manage diagnostic reports.')+'<div class="dashboard-stats-grid radiologist-stats">'+cards+'</div>'+worklist+(openCritical().length?panel('Critical Findings Overview',table(['Patient','Study','Referring Doctor','Notification','Acknowledgment','Action'],openCritical().slice(0,4).map(c=>{const s=M.study(c.studyId);return [name(s),esc(s.exam),val(c.doctor),notification(c),acknowledgment(c),btn('View Details','critical',c.id)];}))):'');
}
function match(s,q){
  return [M.patient(s)?.name,s.mrn,s.id,s.order,s.exam,s.doctor,...M.versions(s).map(r=>r.id)].some(x=>x?.toLowerCase().includes(q.trim().toLowerCase()));
}
const pageDescriptions={1:'Review assigned imaging studies and manage diagnostic reporting.',2:'Review active Urgent and STAT studies in priority order.',3:'Resume studies under interpretation.',4:'Continue and submit saved diagnostic reports.',5:'Review, verify, sign and finalize submitted reports.',6:'View signed diagnostic reports and their version history.'};
function listing(){
  const s=M.assigned();
  const controls='<div class="filters"><input type="search" data-filter="q" aria-label="Search studies" value="'+esc(filters.q)+'" placeholder="Search studies or patients…">'+[['modality','Modality',Array.from(new Set(s.map(x=>x.modality)))],[page===6?'reportStatus':'priority',page===6?'Report status':'Priority',page===6?['Final','Addendum']:['Routine','Urgent','STAT']],['doctor','Referring doctor',Array.from(new Set(s.map(x=>x.doctor).filter(Boolean)))],...(page===1?[['status','Reporting status',[M.READY,M.PROGRESS,M.DRAFT,M.REVIEW,M.FINAL]]]:[])].map(([key,label,choices])=>'<select aria-label="'+label+'" data-filter="'+key+'">'+opt(['All '+label.toLowerCase(),...choices],filters[key])+'</select>').join('')+'<input type="date" aria-label="'+(page===6?'Finalized date':'Study date')+'" data-filter="date" value="'+esc(filters.date)+'">'+btn('Clear','clear')+'</div>';
  return head(modules[page],pageDescriptions[page])+'<section class="card reporting-filters">'+controls+'</section><section class="card reporting-list" id="listing">'+listContent()+'</section>';
}
function listContent(){
  let rows=M.assigned().filter(s=>{
    const f=filters;
    return (!f.q||match(s,f.q))&&(!f.modality||f.modality===s.modality)&&(!f.priority||f.priority===s.priority)&&(!f.doctor||f.doctor===s.doctor)&&(!f.status||f.status===s.status)&&(!f.pending||!isFinal(s))&&(!f.date||page===6||M.day(s.date)===f.date);
  });
  if(page===2)rows=rows.filter(urgent).sort((a,b)=>(a.priority==='STAT'?0:1)-(b.priority==='STAT'?0:1)||a.date.localeCompare(b.date));
  if(page===3)return table(['Study ID','Patient','Examination','Modality','Priority','Started','Last activity','Status','Action'],rows.filter(s=>s.status===M.PROGRESS).map(s=>[esc(s.id),name(s),esc(s.exam),badge(s.modality),priority(s.priority),M.time(s.started),M.time(s.updated),stateBadge(s.status),btn('Resume Study','open',s.id)]));
  if(page>=4&&page<=6){
    const stages={4:M.DRAFT,5:M.REVIEW,6:M.FINAL};
    const reports=rows.flatMap(s=>M.versions(s).filter(r=>page===6?r.finalized&&(!filters.date||M.day(r.finalized)===filters.date)&&(!filters.reportStatus||r.status===filters.reportStatus):r.status===stages[page]).map(r=>[s,r]));
    if(page===4)return table(['Report ID','Study ID','Patient','Examination','Modality','Created','Last updated','Priority','Status','Actions'],reports.map(([s,r])=>[esc(r.id),esc(s.id),name(s),esc(s.exam),badge(s.modality),date(r.created),M.time(r.updated),priority(s.priority),stateBadge(r.status),btn('Continue Editing','open-report',r.id)+btn('Preview','preview',r.id)+btn('Submit','submit-report',r.id)]));
    if(page===5)return table(['Report ID','Patient','Study','Reporting Radiologist','Submitted','Priority','Verification','Actions'],reports.map(([s,r])=>[esc(r.id),name(s),esc(s.exam),person(r.author),M.time(r.submitted),priority(s.priority),badge(r.signed?'Signed':r.verified?'Verified':'Awaiting review',r.verified?'green':'amber'),btn('Review Report','open-report',r.id)]));
    return table(['Report ID','Patient','MRN','Study','Modality','Referring Doctor','Radiologist','Finalized','Status','Actions'],reports.map(([s,r])=>[esc(r.id),name(s),esc(s.mrn),esc(s.exam),badge(s.modality),val(s.doctor),person(r.author),date(r.finalized),stateBadge(r.status),'<div class="actions">'+btn('View','preview',r.id)+btn('PDF','pdf',r.id)+btn('Print','print',r.id)+btn('Amend','amend',s.id)+'</div>']));
  }
  return table(studyCols,rows.map(row));
}

function reportingProgress(s,r){
  const labels=['PACS transfer','Interpretation','Report draft','Verification','Signature','Final publication'];
  const current=r?.finalized?5:r?.signed?4:r?.verified?3:s.status===M.REVIEW?3:s.status===M.DRAFT?2:1;
  return '<ol class="reporting-progress" aria-label="Reporting progress">'+labels.map((label,i)=>{
    const done=i<current||i===5&&r?.finalized||i===4&&r?.signed||i===3&&r?.verified;
    return '<li '+(i===current?'aria-current="step"':'')+' class="'+(done?'complete':'')+'">'+(done?imagingIcon('check'):'<span class="progress-dot"></span>')+label+'</li>';
  }).join('')+'</ol>';
}
function observations(s){
  const list=(s.observations||[]).map(o=>'<li><p>'+esc(o.text)+'</p><small>'+esc(o.author)+' · '+M.time(o.at)+'</small></li>').join('');
  return '<section class="image-observations"><div class="row between"><h3>Image Observations</h3>'+([M.PROGRESS,M.DRAFT].includes(s.status)?btn('Add Observation','observe',s.id,'btn-sm'):'')+'</div>'+(list?'<ul>'+list+'</ul>':'<small>No observations recorded.</small>')+'</section>';
}
function publication(s,r){
  if(!r.finalized)return '';
  const receipt=r.publication,linked=M.db.records[s.mrn]?.includes(r.id),notice=M.db.notifications.find(n=>n.ref===r.id);
  return '<section class="card publication-card"><h2 class="card-title">Publication &amp; Distribution</h2><p class="text-sub">Local demonstration record</p>'+def([['Doctor Portal',receipt?.doctorPortal||(linked?'Available in shared demo store':null)],['Patient Medical Record',linked?'Report linked':'Link unavailable'],['Treating Doctor Notification',receipt?.notification||(notice?'Queued in demo store':'No notification recorded')],['Patient Portal',receipt?.patientPortal?'Enabled in demo store':'Access disabled'],['Published',M.time(receipt?.at||r.finalized)]])+'</section>';
}
function workspace(s){
  const p=M.patient(s),r=M.report(s);
  const order=governance.knownOrder(s.order), reference=order&&governance.registeredPatient(order.patientId);
  const historyAllowed=!order||governance.clinicalAccess(s.order,'Clinical History');
  const previousAllowed=!order||governance.clinicalAccess(s.order,'Previous Imaging Reports');
  const indication=s.indication||order?.clinicalIndication;
  const parts=reference?.dob?.split('-').map(Number), today=M.today().split('-').map(Number);
  const age=p.age??(parts?today[0]-parts[0]-Number(today[1]*100+today[2]<parts[1]*100+parts[2]):null);
  const universal=p.universal||reference?.universalMedoraId, local=p.localId||reference?.localPatientId;
  const gender=p.gender||reference?.gender;
  const detailCard=(iconName,title,rows,extra='')=>'<section class="card detail-card"><header class="card-header"><h2 class="card-title">'+imagingIcon(iconName)+title+'</h2></header>'+extra+def(rows)+'</section>';
  const overview='<div class="study-overview">'+
    detailCard('user','Personal & Demographic Information',[['Universal Medora ID',universal],['Local Hospital ID',local],['Age / DOB',[age===null?null:age+'y',reference?.dob].filter(Boolean).join(' · ')||null],['Gender',gender],['Encounter type',p.encounterType||order?.encounterType],['Encounter ID',p.encounterId||order?.encounterId],['Current Hospital',M.hospital],['MRN',p.mrn]])+
    detailCard('alertTriangle','Known Allergies & Contrast Sensitivities',[['Relevant Allergies',historyAllowed?s.allergies:'Restricted']])+
    detailCard('fileText','Clinical Information',[['Clinical History',historyAllowed?s.history:'Restricted'],['Clinical Indication',indication],['Relevant Medical History',historyAllowed?s.medicalHistory:'Restricted']],restrictedNotice(s,'Clinical History'))+
    detailCard('imaging-orders','Study & Acquisition',[['Study ID',s.id],['Imaging order',s.order],['Appointment',s.appointment||order?.appointmentId],['Examination',s.exam],['Modality',s.modality],['Referring doctor',s.doctor],['Priority',s.priority],['Study date',date(s.date)],['Reporting status',s.status],['PACS transfer',s.pacs],['Acquisition Information',s.acquisition],['Technician Notes',s.notes]])+'</div>';
  const contents=[
    ()=>overview,
    ()=>PACS.markup(s,'<h3>Reporting panel</h3><p>'+name(s)+' · '+esc(s.mrn)+'<br><small>'+esc(s.exam)+'</small></p><p><small>Clinical indication</small><br>'+val(indication)+'</p>'+observations(s)+([M.PROGRESS,M.DRAFT].includes(s.status)?'<div data-editor class="stack">'+area('Findings','Findings',r?.content.Findings)+area('Impression','Impression',r?.content.Impression)+'<small data-save>'+saved(r)+'</small></div>':'')+btn('Open Report Editor','tab',2)),
    ()=>panel(isFinal(s)?'Signed Diagnostic Report':'Diagnostic Report',editor(s,r),stateBadge(s.status)),
    ()=>panel('Previous Reports & Versions',table(['Report ID','Version','Author','Status','Finalized','Action'],M.versions(s).map(v=>[esc(v.id),v.version,person(v.author),stateBadge(v.status),M.time(v.finalized),btn('View','preview',v.id)]),'No report history is available.')+'<div class="pad">'+restrictedNotice(s,'Previous Imaging Reports')+(previousAllowed&&s.previousClinicalReports?'<p>'+esc(s.previousClinicalReports)+'</p>':'')+(s.prior?btn('Compare synthetic prior images','compare'):'')+'</div>'),
    ()=>panel('Study Activity',auditTable(s.id))
  ];
  const request=order&&!historyAllowed?btn(imagingIcon('shield')+' Request Additional Access','request-access',s.order,'btn-sm'):'';
  return '<div class="study-actions row between">'+btn('← Back to Reporting Worklist','page',1,'btn-sm')+'<div class="actions">'+request+btn('Mark Critical Finding','mark',s.id,'btn-sm danger')+'</div></div><header class="card study-profile row between"><div class="row">'+avatar(true,p.name.split(' ').map(x=>x[0]).join(''),null)+'<div><div class="row"><h1>'+name(s)+'</h1><span class="modality-tag text-mono">'+esc(s.mrn)+'</span>'+priority(s.priority)+stateBadge(s.status)+(s.synthetic?badge('Synthetic study'):'')+'</div><p class="text-sub">'+[universal&&'Universal Medora ID: '+universal,local&&'Local Hospital ID: '+local,age!==null&&'Age: '+age+'y',gender&&'Gender: '+gender,s.exam].filter(Boolean).map(esc).join(' · ')+'</p></div></div><div class="study-profile-context"><small>ASSIGNED FACILITY</small><div>'+M.hospital+'</div></div></header>'+reportingProgress(s,r)+'<div class="tabs-header study-tabs">'+studyTabs.map((label,i)=>referenceTab(i===0?'Overview':label,'tab',i,i===tab)).join('')+'</div>'+contents[tab]();
}
function saved(r){return r?.updated?'Draft saved · '+M.time(r.updated):'Changes autosave locally.';}
function editor(s,r){
  if(r?.finalized)return reportDocument(s,r)+publication(s,r)+'<div class="pad actions">'+btn('Download PDF','pdf',r.id)+btn('Print Report','print',r.id)+btn('Create Amendment / Addendum','amend',s.id)+btn('View Version History','tab',3)+'</div>';
  if(s.status===M.REVIEW&&r)return review(s,r);
  const options=M.db.templates.filter(t=>templateApplies(t,s));
  return '<div class="pad stack" data-editor>'+def([['Patient',M.patient(s).name],['MRN',s.mrn],['Study',s.id],['Order',s.order],['Examination',s.exam],['Referring doctor',s.doctor],['Radiologist',staff.name],['Study date',date(s.date)],['Modality',s.modality]])+'<div class="row"><label>Report template<select id="apply-template"><option value="">Select a template</option>'+options.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.name)+'</option>').join('')+'</select></label>'+btn('Apply Template','apply')+'</div>'+M.fields.map(f=>area(f,f,r?.content[f])).join('')+'<small data-save>'+saved(r)+'</small><div class="actions">'+btn('Save Draft','save',s.id,'primary')+btn('Preview Report','preview-editor',s.id)+btn('Submit for Verification','submit-editor',s.id)+'</div></div>';
}
function getReport(rid){
  const r=M.db.reports.find(x=>x.id===rid),s=r&&M.study(r.studyId);
  return s?[s,r]:[];
}
function reportDocument(s,r){
  const heading=r.version>1?r.type||'Amendment / Addendum':'Diagnostic Imaging Report';
  return '<article class="report"><header>'+brand+'<strong>'+M.hospital+'</strong><br>Radiology &amp; Imaging Department<h2>'+esc(heading)+'</h2><small>Synthetic demonstration report</small></header>'+def([['Report ID',r.id],['Patient',M.patient(s).name],['MRN',s.mrn],['Study ID',s.id],['Examination',s.exam],['Examination date',date(s.date)],['Modality',s.modality],['Referring doctor',s.doctor],['Reporting radiologist',M.staff[r.author]?.name],['Verification',M.time(r.verified)],['Signed',M.time(r.signed)],['Finalized',M.time(r.finalized)],['Status',r.status],['Version',r.version],...(r.version>1?[['Original report',M.report(s)?.id],['Correction reason',r.reason]]:[])])+Object.entries(r.content||{}).map(([k,v])=>'<h3>'+esc(k)+'</h3><p>'+val(v||null)+'</p>').join('')+'</article>';
}
function review(s,r){
  return reportDocument(s,r)+'<div class="pad actions">'+(!r.signed?btn('Return for Correction','step','return|'+r.id):'')+(!r.verified?btn('Verify Report','step','verify|'+r.id,'primary'):'')+(r.verified&&!r.signed?btn('Electronically Sign','step','sign|'+r.id,'primary'):'')+(r.signed?btn('Finalize Report','step','finalize|'+r.id,'primary'):'')+btn('Compare Report History','tab',3)+'</div>';
}
function editorContent(){
  const edit=document.querySelector('[data-editor]'); if(!edit||!id)return null;
  const s=M.study(id);
  return {...M.report(s)?.content,...Object.fromEntries(Array.from(edit.querySelectorAll('textarea')).map(input=>[input.name,input.value]))};
}
function flush(manual=false){
  if(!autosave&&!manual)return null;
  clearTimeout(autosave);autosave=null;
  const content=editorContent();if(!content)return null;
  const r=M.edit(id,content,manual), label=document.querySelector('[data-save]');
  if(label)label.textContent=r?saved(r):'The report could not be saved in its current state.';
  return r;
}
function submitReport(s,r){
  if(!r||!(r.version===1?M.valid(r.content):r.reason?.trim()&&r.content?.Amendment?.trim())){
    toast('Complete technique, findings, impression and recommendations, or the required amendment fields.');return;
  }
  confirm('Submit for Verification','The report will move to Pending Verification.',()=>runStep(s,r,'submit'),'Submit');
}
function runStep(s,r,action){
  if(!M.transition(s.id,r.id,action)){toast('The report changed or the requested step is unavailable.');render();return;}
  render();toast({submit:'Submitted for verification.',return:'Returned to drafts.',verify:'Report verified.',sign:'Simulated signature recorded.',finalize:'Report finalized. Simulated publication event recorded.'}[action]);
  if(r.version>1 && action!=='finalize')openReport(r.id);
}
function signStep(s,r,action){
  if(action==='sign'){
    formModal('Electronic Signing · Simulation','sign',def([['Report ID',r.id],['Patient',M.patient(s).name],['Study',s.exam],['Signing radiologist',staff.name],['Registration number',staff.registration],['Date and time',M.time(M.now())],['Verification status',r.verified?'Verified':'Pending']])+'<label><input type="checkbox" required> I reviewed this report and confirm it is ready for finalization.</label>','Record simulated signature',r.id);
  }else{
    const labels={verify:'Verify Report',return:'Return for Correction',finalize:'Finalize Report'};
    confirm(labels[action],action==='finalize'?'The signed version will become read-only and a simulated publication event will be recorded.':'Confirm this action for '+esc(r.id)+'.',()=>runStep(s,r,action),labels[action]);
  }
}
function openReport(rid){
  const [s,r]=getReport(rid);if(!s)return;
  if(r.version===1){openStudy(s.id,2);return;}
  if(r.finalized){preview(rid);return;}
  if(r.status===M.DRAFT){amendModal(s);return;}
  modal('Review Amendment',reportDocument(s,r),(!r.signed?btn('Return for Correction','step','return|'+r.id):'')+(!r.verified?btn('Verify','step','verify|'+r.id,'primary'):r.signed?btn('Finalize','step','finalize|'+r.id,'primary'):btn('Sign','step','sign|'+r.id,'primary')));
}
function preview(rid){
  const [s,r]=getReport(rid);if(!s)return;
  modal('Report Preview',reportDocument(s,r)+publication(s,r),r.finalized?btn('Download PDF','pdf',r.id)+btn('Print Report','print',r.id):'');
}
function printReport(s,r){
  const node=document.createElement('div');node.className='print-only';node.innerHTML=reportDocument(s,r);document.body.append(node);
  window.print();node.remove();
}
function download(s,r){
  const wrap=value=>String(value??'—').split(/\r?\n/).flatMap(line=>line.match(/.{1,90}(?:\s|$)|.{1,90}/g)||['']);
  const lines=['MEDORA',M.hospital,'Radiology & Imaging Department','Synthetic demonstration report','',r.id+'   |   Version '+r.version+'   |   '+r.status,'Patient: '+M.patient(s).name+'   |   '+s.mrn,'Study: '+s.id+'   |   '+date(s.date),s.exam+'   |   '+s.modality,'Referring doctor: '+(s.doctor||'Unavailable'),'Radiologist: '+M.staff[r.author].name,'Verified: '+M.time(r.verified),'Signed: '+M.time(r.signed),'Finalized: '+M.time(r.finalized),...(r.version>1?['Original: '+M.report(s)?.id,'Type: '+r.type,'Correction reason: '+r.reason]:[]),'',...Object.entries(r.content).flatMap(([key,value])=>[key,value,''])].flatMap(wrap);
  const clean=line=>line.replace(/—/g,'-').normalize('NFKD').replace(/[^\x20-\x7e]/g,'?').replace(/[\\()]/g,'\\$&');
  const pages=Array.from({length:Math.ceil(lines.length/49)},(_,i)=>lines.slice(i*49,i*49+49));
  const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(4+i*2)+' 0 R').join(' ')+'] >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  pages.forEach((p,i)=>{
    objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents '+(5+i*2)+' 0 R >>');
    const stream='BT /F1 11 Tf 14 TL 46 746 Td\n'+p.map(l=>'('+clean(l)+') Tj T*').join('\n')+'\nET';
    objs.push('<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream');
  });
  let pdf='%PDF-1.4\n';const offsets=[0];
  objs.forEach((o,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
  const index=pdf.length;
  pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+index+'\n%%EOF';
  const url=URL.createObjectURL(new Blob([pdf],{type:'application/pdf'})),a=document.createElement('a');
  a.href=url;a.download=r.id+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function amendModal(s){
  if(!M.report(s)?.finalized)return;
  const original=M.report(s),r=M.versions(s).find(x=>!x.finalized);
  if(r?.status===M.REVIEW){openReport(r.id);return;}
  formModal('Create Amendment / Addendum','amend',def([['Original report',original.id],['Patient',M.patient(s).name],['Study',s.exam],['Original version',original.version]])+select('Type','type',['Amendment','Addendum'],r?.type)+area('Correction reason','reason',r?.reason,true)+area('Amendment content','content',r?.content.Amendment,true)+area('Updated findings or impression','updated',r?.content['Updated Findings or Impression']),'Save Amendment Draft',s.id);
}
function notification(c){return badge(c.notified?'Queued · simulated':'Pending',c.notified?'green':'amber');}
function acknowledgment(c){return badge(c.ack?'Acknowledged':'Awaiting acknowledgment',c.ack?'green':'amber');}
function critPage(){
  return head('Critical Findings','Track communication and acknowledgment for critical findings.')+panel('Critical Finding Register',table(['Finding ID','Patient','Study','Finding summary','Radiologist','Treating doctor','Identified','Notification','Acknowledgment','Action'],M.critical().map(c=>{
    const s=M.study(c.studyId);return [esc(c.id),name(s),esc(s.exam),esc(c.summary),person(c.author),val(c.doctor),M.time(c.created),notification(c),acknowledgment(c),btn('View Details','critical',c.id)];
  })));
}
function criticalDetails(cid){
  const c=M.critical().find(x=>x.id===cid);if(!c)return;
  const s=M.study(c.studyId);
  modal('Critical Finding · '+esc(c.id),'<div class="stack">'+def([['Patient',M.patient(s).name],['MRN',s.mrn],['Study',s.exam],['Treating doctor',c.doctor],['Identified by',M.staff[c.author]?.name],['Identified',M.time(c.created)],['Communication priority',c.priority],['Notification queued',M.time(c.notified)]])+'<p>'+esc(c.summary)+'</p><div class="row">'+notification(c)+acknowledgment(c)+'</div>'+(c.ack?def([['Acknowledged by',c.ack.person],['Evidence',c.ack.notes],['Acknowledged at',M.time(c.ack.at)]]):'')+table(['Event','Actor','Contact','Method','Time','Notes'],c.history.map(h=>[esc(h.event),esc(h.actor),val(h.person),val(h.method),M.time(h.at),val(h.notes)]),'No communication history yet.')+'</div>',(!c.notified?btn('Notify Doctor','comm','notify|'+cid,'primary'):'')+btn('Record Communication','comm','record|'+cid)+(!c.ack&&c.notified?btn('Record Acknowledgment','comm','ack|'+cid):'')+btn('Follow Up','comm','follow|'+cid));
}
function markModal(s){
  formModal('Mark Critical Finding','mark',def([['Patient',M.patient(s).name],['MRN',s.mrn],['Study ID',s.id],['Examination',s.exam]])+field('Treating or referring doctor','doctor',s.doctor,'required')+area('Critical finding description','summary','',true)+select('Communication priority','priority',['Immediate','Urgent'])+select('Communication method','method',['Simulated inbox','Telephone','In person'])+area('Communication notes','notes'),'Confirm & Queue Simulated Notification',s.id);
}
function commModal(kind,cid){
  const c=M.critical().find(x=>x.id===cid);if(!c)return;
  const label={notify:'Notify Doctor',record:'Record Communication',ack:'Record Acknowledgment',follow:'Follow Up'}[kind];
  formModal(label,'comm',def([['Finding',cid],['Treating doctor',c.doctor]])+(kind==='ack'?field('Actual acknowledging clinician','person','','required'):'')+select('Communication method','method',['Simulated inbox','Telephone','In person'])+area(kind==='ack'?'Acknowledgment evidence':'Communication notes','notes','',kind!=='notify'),label,kind+'|'+cid);
}

function templates(){
  return head('Report Templates','Manage structured reporting prompts for common examinations.')+panel('Template Library',table(['Template Name','Modality','Examination Type','Description','Last Updated','Status','Actions'],M.db.templates.map(t=>[esc(t.name),badge(t.modality),esc(t.exam),esc(t.description||'Structured reporting prompts'),date(t.updated),badge(t.status||'Active',t.status==='Inactive'?'':'green'),'<div class="actions">'+btn('View','template-view',t.id)+(t.status!=='Inactive'?btn('Use','template-use',t.id):'')+btn('Edit','template-edit',t.id)+'</div>'])),btn('Create Template','template-edit','','primary'));
}
const catalogModality=value=>value==='CT'?'CT Scan':value;
const templateKey=value=>value?.trim().toLowerCase();
const templateCatalog=()=>[...IMAGING_EXAMS,...M.db.studies.map(s=>({modality:catalogModality(s.modality),exam:s.exam}))];
function templateExams(modality,existing){
  const options=templateCatalog().filter(x=>x.modality===modality).map(x=>x.exam);
  if(existing&&catalogModality(existing.modality)===modality)options.push(existing.exam);
  return [...new Set(options)].sort();
}
function templateApplies(t,s){
  if(t.status==='Inactive'||catalogModality(t.modality)!==catalogModality(s.modality))return false;
  const exam=templateKey(s.exam), ref=templateKey(governance.knownOrder(s.order)?.examination);
  if([exam,ref].includes(templateKey(t.exam)))return true;
  const legacy={ 'TPL-1':/^chest x-ray/, 'TPL-2':/^(ct pulmonary angiography \(chest\)|ct chest)/, 'TPL-3':/^brain mri/, 'TPL-4':/^abdominal ultrasound/, 'TPL-5':/\bknee\b/ };
  const formerScope={'TPL-1':'Chest','TPL-2':'Chest CT','TPL-3':'Brain','TPL-4':'Abdomen','TPL-5':'Musculoskeletal'};
  return t.exam===formerScope[t.id]&&Boolean(legacy[t.id]?.test(exam));
}
function templateModal(t){
  const modality=t?catalogModality(t.modality):'';
  const modalities=[...new Set(['X-Ray','CT Scan','MRI','Ultrasound',...templateCatalog().map(x=>x.modality)])];
  const tf=(name,label,control)=>'<label class="template-field"><span>'+label+'</span>'+control+'<span class="error" data-field-error="'+name+'" id="template-error-'+name+'"></span></label>';
  const placeholders={Technique:'Enter imaging technique structure',Findings:'Lung fields: [Enter findings]&#10;Cardiac silhouette: [Enter findings]&#10;Pleural spaces: [Enter findings]&#10;Osseous structures: [Enter findings]',Impression:'Enter diagnostic conclusion structure',Recommendations:'Enter recommendation structure'};
  const texts=M.fields.map(key=>tf(key,key+(key==='Recommendations'?' <small>(Optional)</small>':' *'),'<textarea name="'+key+'" rows="'+(key==='Findings'?4:2)+'" aria-describedby="template-error-'+key+'" placeholder="'+placeholders[key]+'" '+(key==='Recommendations'?'':'required')+'>'+esc(t?.content[key])+'</textarea>')).join('');
  formModal(t?'Edit Report Template':'Create Report Template','template',
    tf('name','Template Name *','<input name="name" required placeholder="Enter template name" aria-describedby="template-error-name" value="'+esc(t?.name)+'">')+
    '<div class="fields">'+tf('modality','Modality *','<select name="modality" required aria-describedby="template-error-modality"><option value="">Select modality</option>'+opt(modalities,modality)+'</select>')+
    tf('exam','Examination Type *','<input name="exam" list="template-exams" required '+(modality?'':'disabled')+' placeholder="Search or select an examination" autocomplete="off" aria-describedby="template-error-exam" value="'+esc(t?.exam)+'"><datalist id="template-exams">'+opt(templateExams(modality,t))+'</datalist>')+'</div>'+
    tf('description','Description <small>(Optional)</small>','<input name="description" placeholder="Enter template description" value="'+esc(t?.description)+'">')+
    '<section class="template-structure"><h3>Report Structure</h3>'+texts+'</section><fieldset class="template-status"><legend>Status</legend><label><input type="radio" name="status" value="Active" '+(t?.status==='Inactive'?'':'checked')+'> Active</label><label><input type="radio" name="status" value="Inactive" '+(t?.status==='Inactive'?'checked':'')+'> Inactive</label></fieldset>',
    'Save Template',t?.id);
  dialog.querySelector('[data-form=template]').noValidate=true;
}
function applyTemplate(t){
  const content=editorContent(),s=M.study(id);if(!t||!s||!templateApplies(t,s)||!content)return;
  const run=()=>{
    document.querySelectorAll('[data-editor] textarea').forEach(el=>el.value=t.content[el.name]||'');
    flush(true);toast('Template applied. Complete and review the report fields.');
  };
  if(Object.values(content).some(v=>v?.trim()))confirm('Replace Report Text?','Applying this template replaces the current report field text.',run,'Apply Template');else run();
}
function analytics(){
  const limit=M.today(), offset=n=>new Date(Date.parse(limit+'T00:00:00Z')+n*86400000).toISOString().slice(0,10), weekday=(new Date(limit+'T00:00:00Z').getUTCDay()+6)%7;
  const start={Today:limit,'This Week':offset(-weekday),'This Month':limit.slice(0,8)+'01','Custom Date Range':filters.start||''}[analyticsPeriod];
  const end=analyticsPeriod==='Custom Date Range'?filters.end||'9999-12-31':limit;
  const within=v=>v&&M.day(v)>=start&&M.day(v)<=end;
  const rows=M.assigned().filter(s=>within(s.date)), final=M.assigned().flatMap(s=>M.versions(s).filter(r=>r.version===1&&within(r.finalized)).map(r=>({s,r,hours:(Date.parse(r.finalized)-Date.parse(s.date))/3600000})));
  const c=M.critical().filter(x=>within(x.created)), avg=final.length?(final.reduce((sum,x)=>sum+x.hours,0)/final.length).toFixed(1)+' h':'—';
  const values=[rows.length,final.length,rows.filter(x=>!isFinal(x)).length,avg,rows.filter(x=>['Urgent','STAT'].includes(x.priority)).length,c.length];
  const cards=[['Total Assigned Studies','Studies acquired in this period.',1,''],['Reports Finalized','Original reports finalized in this period.',6,'mint-stat'],['Pending Reports','Assigned studies awaiting finalization.',4,'warning-stat'],['Average Reporting Turnaround Time','Time from study acquisition to final report.',3,''],['Urgent Studies','Urgent and STAT studies in this period.',2,'alert-stat'],['Critical Findings','Findings identified in this period.',7,'alert-stat']];
  return head('Reports','Personal reporting activity and turnaround for assigned studies.')+'<section class="card analytics-filters"><header class="card-header"><h2 class="card-title">Report Parameters &amp; Filters</h2></header><div class="row"><label>Reporting Period<select id="period">'+opt(['Today','This Week','This Month','Custom Date Range'],analyticsPeriod)+'</select></label>'+(analyticsPeriod==='Custom Date Range'?'<label>Start Date<input data-analytics="start" type="date" value="'+esc(filters.start)+'"></label><label>End Date<input data-analytics="end" type="date" value="'+esc(filters.end)+'"></label>':'')+'</div></section><div class="dashboard-stats-grid analytics-stats">'+cards.map(([title,meta,i,variant],index)=>statCard(title,values[index],meta,i,variant)).join('')+'</div>'+
    panel('Reports by Modality & Status',table(['Modality','Assigned','In progress','Draft','Pending verification','Finalized in period'],['CT','MRI','X-Ray','Ultrasound'].map(m=>{const a=rows.filter(s=>s.modality===m);return [esc(m),a.length,...[M.PROGRESS,M.DRAFT,M.REVIEW].map(status=>a.filter(s=>s.status===status).length),final.filter(x=>x.s.modality===m).length];})))+
    panel('Reporting Turnaround',table(['Study','Report','Study date','Finalized','Turnaround'],final.map(({s,r,hours})=>[esc(s.id),esc(r.id),M.time(s.date),M.time(r.finalized),hours.toFixed(1)+' h'])))+
    panel('Critical Finding Acknowledgment','<div class="pad">'+def([['Acknowledged',c.filter(x=>x.ack).length],['Awaiting acknowledgment',c.filter(x=>!x.ack).length]])+'</div>');
}
function auditTable(studyId=null){
  const records=M.db.audit.filter(a=>(!a.studyId||M.study(a.studyId))&&(!studyId||a.studyId===studyId));
  return table(['Event','Study','Report','Performed by','Date and time','Details'],records.map(a=>[esc(a.event),val(a.studyId),val(a.reportId),esc(a.actor),M.time(a.at),val(a.detail||null)]));
}
function settings(){
  const p=M.db.profile;
  const locked=(label,key,value)=>field(label,key,value??'Unavailable','readonly');
  const prefs=['New Assigned Study','Urgent Study','Pending Verification','Report Amendment','Critical Finding Communication','General Notifications'];
  const form=(kind,html)=>'<form class="stack" id="settings-form" data-form="'+kind+'">'+html+'<p class="error" role="alert"></p></form>';
  const contents=[
    ()=>form('profile','<div class="fields">'+locked('Full legal name','name',staff.name)+locked('Professional registration number','registration',staff.registration)+locked('Staff ID','staff',staff.id)+locked('Professional designation','role',staff.designation)+locked('Specialization','specialty',staff.specialty)+field('Email','email',p.email,'type="email" required')+field('Contact number','phone',p.phone,'type="tel"')+locked('Department','department','Radiology & Imaging')+locked('Assigned hospital','hospital',M.hospital)+locked('Working hours','hours',staff.hours)+'</div>'),
    ()=>form('preferences',prefs.map(l=>'<label><input type="checkbox" name="'+esc(l)+'" '+(p.preferences[l]!==false||l==='Critical Finding Communication'?'checked':'')+(l==='Critical Finding Communication'?' disabled':'')+'> '+esc(l)+(l==='Critical Finding Communication'?' · Required':'')+'</label>').join('')+'<small>Preferences are stored locally for demonstration.</small>'),
    ()=>form('password','<div class="demo">Demo session · '+staff.id+'<br>MFA is unavailable in this local prototype.</div>'+field('Current demo password','current','','required type="password"')+field('New demo password','password','','required minlength="8" type="password"')+field('Confirm demo password','confirm','','required type="password"')+btn('Sign Out','signout')),
    ()=>form('language',select('Language','language',['English'],p.language)+select('Date format','dateFormat',['DD MMM YYYY','YYYY-MM-DD'],p.dateFormat)+select('Time format','timeFormat',['12-hour','24-hour'],p.timeFormat)+select('Default study tab','defaultTab',['Patient & Study Details','PACS Viewer'],p.defaultTab)),
    ()=>'<p class="muted">Simulated audit trail stored in this browser.</p>'+auditTable(),
    leavePanel
  ];
  const radHrUser={name:staff.name,accountId:staff.id,staffId:staff.id,employeeId:staff.id,role:staff.designation,department:'Radiology & Imaging',email:p.email||'',phone:p.phone||'',shift:staff.hours||'08:00 AM – 05:00 PM',hospital:M.hospital||'St. Jude Medical Center',currency:'GHS'};
  const hrPanel=(tab)=>window.MedoraSettingsV2&&window.MedoraSettingsV2.renderPanel?window.MedoraSettingsV2.renderPanel(tab,radHrUser,{portal:'MEDORA-Radiologist-Portal',onRefresh:render}):leavePanel();
  const extContents=[
    ...contents.slice(0,5),
    ()=>hrPanel('leave'),
    ()=>hrPanel('attendance'),
    ()=>hrPanel('payslips'),
    ()=>hrPanel('shifts')
  ];
  const extTabs=[
    ...settingsTabs.slice(0,5),
    'Leave & Holidays','My Attendance','My Payslips','Shift Details'
  ];
  const renderNavBtn=(idx,label,iconName)=>{
    if(idx===99)return '<button type="button" class="settings-nav-item danger" data-act="signout"><span class="row">'+imagingIcon('logOut')+'Logout</span></button>';
    return '<button type="button" class="settings-nav-item '+(setting===idx?'active':'')+'" data-act="setting" data-arg="'+idx+'"><span class="row">'+imagingIcon(iconName)+esc(label)+'</span>'+imagingIcon('chevronRight')+'</button>';
  };
  const nav=[
    renderNavBtn(0,'Profile Settings','user'),
    renderNavBtn(8,'Shift Details','appointments'),
    renderNavBtn(5,'Leave & Holidays','appointments'),
    renderNavBtn(6,'My Attendance','appointments'),
    renderNavBtn(7,'My Payslips','shield'),
    renderNavBtn(1,'Notification Preferences','bell'),
    renderNavBtn(3,'Language & Preferences','settings'),
    renderNavBtn(2,'Security & Authentication','lock'),
    renderNavBtn(4,'Audit Log','shield'),
    renderNavBtn(99,'Logout','logOut')
  ].join('');
  const activeBody=(extContents[setting]?extContents[setting]():contents[0]());
  const activeTitle=(extTabs[setting]||settingsTabs[0]);
  return head('Settings & Preferences','Radiologist credentials, shifts, leave, attendance, payslips, notification safety rules, authentication, preferences, and audit trail.')+
    '<section class="card profile-summary row between"><div class="row">'+avatar(true)+'<div><div class="row"><h2 class="profile-name">'+staff.name+'</h2>'+badge('Active demo account','green')+'</div><div class="text-sub">'+esc(staff.designation)+' · Staff ID <strong class="text-mono">'+staff.id+'</strong> · Reg <span class="text-mono">'+esc(staff.registration)+'</span></div><div class="text-sub">Department <strong>Radiology &amp; Imaging</strong> · Assigned Center <strong>'+M.hospital+'</strong></div></div></div>'+btn(imagingIcon('upload')+' Update Photo','photo','','btn-sm')+'<input type="file" id="photo" accept="image/png,image/jpeg,image/webp" hidden></section>'+
    '<div class="settings"><aside class="card settings-nav"><h2>Settings &amp; Governance</h2>'+nav+'</aside><section class="card settings-content"><div class="card-header"><div><h2 class="card-title">'+esc(activeTitle)+'</h2>'+(setting===0?'<p class="text-sub">Personal contact fields are editable. Institutional registration and facility fields are read-only.</p>':'')+'</div>'+(setting<4?'<button type="submit" form="settings-form" class="btn btn-primary btn-sm">Save Changes</button>':'')+'</div>'+activeBody+'</section></div>';
}
function globalSearch(value){
  const slot=document.querySelector('#results');if(!slot)return;
  if(!value.trim()){slot.innerHTML='';return;}
  const found=M.assigned().filter(s=>match(s,value));
  slot.innerHTML='<div class="pop">'+(found.length?found.map(s=>btn(name(s)+' · '+esc(s.id)+'<br><small>'+esc(s.exam)+'</small>','open',s.id)).join(''):'<p>No accessible studies found.</p>')+'</div>';
}
document.addEventListener('click',e=>{
  document.querySelectorAll('.top-pop[open]').forEach(menu=>{if(!menu.contains(e.target))menu.open=false;});
  if(!e.target.closest('.global-search-wrapper')&&document.querySelector('#results'))document.querySelector('#results').innerHTML='';
  const target=e.target.closest('[data-act]');if(!target)return;
  const {act,arg}=target.dataset;
  if(act==='auth'){authMode=arg;auth();return;}
  if(act==='password-toggle'){
    const input=document.querySelector('#auth-password'),show=input.type==='password';
    input.type=show?'text':'password';target.setAttribute('aria-label',show?'Hide password':'Show password');target.setAttribute('aria-pressed',String(show));return;
  }
  if(act==='close'){dialog.close();return;}
  if(!M.session())return;
  const s=M.study(id), pair=arg?.split('|')||[];
  switch(act){
    case 'observe':
      if(s?.id===arg){flush();formModal('Add Image Observation','observation',area('Observation','text','',true),'Save Observation',arg);}
      break;
    case 'page':goto(+arg);break;
    case 'dashboard-tab':dashboardTab=+arg;render();break;
    case 'ack-banner':{
      flush();M.reload();
      if(openCritical().some(c=>c.id===arg)){
        const seen=(M.db.profile.seenCritical??=[]);
        if(!seen.includes(arg)){seen.push(arg);M.audit('Alert Seen by Radiologist',null,null,arg);M.save();}
      }
      render();toast('Alert acknowledged on this workstation. Treating clinician acknowledgment is still pending.');break;
    }
    case 'metric':
      goto(+arg+1);
      if(arg==='0'||arg==='5'){filters=arg==='0'?{pending:true}:{date:M.today()};render();}
      break;
    case 'collapse':flush();collapsed=!collapsed;render();break;
    case 'availability':flush();M.reload();M.db.profile.availability=arg==='Online';M.save();render();break;
    case 'signout':confirm('Sign Out of MEDORA Radiologist Portal','Are you sure you want to sign out of this workstation?',()=>{flush();M.logout();authMode='login';id=null;page=0;filters={};render();},'Sign Out');break;
    case 'my-profile':setting=0;goto(10);break;
    case 'read-notifications':case 'notification':{
      flush();M.reload();
      const notice=M.db.notifications.find(n=>n.id===arg&&M.study(n.studyId));
      for(const n of M.db.notifications)if(M.study(n.studyId)&&(act==='read-notifications'||n.id===arg))n.read=true;
      M.save();
      if(notice?.subject==='Critical finding notification'){goto(7);criticalDetails(notice.ref);}
      else if(notice){goto(6);preview(notice.ref);}
      else {render();document.querySelector('.notifications-menu').open=true;}
      break;
    }
    case 'consent-tab':consentTab=arg;consentFilter='All';render();break;
    case 'consent-filter':consentFilter=arg;render();break;
    case 'consent-view':viewConsent(arg);break;
    case 'request-access':requestAccess(arg);break;
    case 'guide':if(guides[+arg])modal(guides[+arg][0],'<p>'+guides[+arg][2]+'</p>');break;
    case 'ticket':ticketModal();break;
    case 'ticket-view':{
      const t=M.db.supportTickets?.find(x=>x.id===arg);
      if(t)modal(esc(t.id),def([['Subject',t.subject],['Category',t.category],['Priority',t.priority],['Status',t.status],['Submitted',M.time(t.at)],['Description',t.description]]));break;
    }
    case 'leave':leaveModal();break;
    case 'clear':filters={};render();break;
    case 'open':openStudy(arg);break;
    case 'open-report':openReport(arg);break;
    case 'tab':flush();tab=+arg;render();break;
    case 'compare':{
      tab=1;render();const prior=document.querySelector('[data-v="prior"]');
      if(prior&&!prior.classList.contains('selected'))prior.click();break;
    }
    case 'save':if(flush(true)){render();toast('Draft saved locally.');}break;
    case 'apply':{
      const template=M.db.templates.find(t=>t.id===document.querySelector('#apply-template')?.value);
      if(template)applyTemplate(template);else toast('Select a reporting template first.');break;
    }
    case 'preview-editor':{const r=flush(true);if(r)preview(r.id);break;}
    case 'submit-editor':if(s)submitReport(s,flush(true));break;
    case 'submit-report':{const [st,r]=getReport(arg);if(st)submitReport(st,r);break;}
    case 'preview':preview(arg);break;
    case 'step':{const [st,r]=getReport(pair[1]);if(st)signStep(st,r,pair[0]);break;}
    case 'pdf':case 'print':{const [st,r]=getReport(arg);if(r?.finalized)(act==='pdf'?download:printReport)(st,r);break;}
    case 'amend':{const st=M.study(arg);if(st)amendModal(st);break;}
    case 'critical':criticalDetails(arg);break;
    case 'mark':{const st=M.study(arg);if(st){flush();markModal(st);}break;}
    case 'comm':commModal(...pair);break;
    case 'template-edit':templateModal(M.db.templates.find(t=>t.id===arg));break;
    case 'template-view':{
      const t=M.db.templates.find(x=>x.id===arg);if(t)modal(esc(t.name),def([['Modality',t.modality],['Examination',t.exam],...Object.entries(t.content)]),t.status==='Inactive'?'':btn('Use Template','template-use',t.id));break;
    }
    case 'template-use':{
      const t=M.db.templates.find(x=>x.id===arg);if(!t)break;
      const studies=M.assigned().filter(x=>templateApplies(t,x)&&[M.READY,M.PROGRESS,M.DRAFT].includes(x.status));
      modal('Select Study for '+esc(t.name),studies.length?'<div class="stack">'+studies.map(x=>btn(name(x)+' · '+esc(x.exam),'template-open',t.id+'|'+x.id)).join('')+'</div>':blank('No editable assigned studies match this template.'));break;
    }
    case 'template-open':{
      const t=M.db.templates.find(x=>x.id===pair[0]);if(!t)break;dialog.close();openStudy(pair[1],2);
      if(id===pair[1]&&document.querySelector('#apply-template')){document.querySelector('#apply-template').value=t.id;applyTemplate(t);}break;
    }
    case 'setting':setting=+arg;render();break;
    case 'photo':document.querySelector('#photo')?.click();break;
  }
});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.id==='global')globalSearch(el.value);
  if(el.id==='help-query'){helpQuery=el.value;document.querySelector('#help-results').innerHTML=helpResults();}
  if(el.dataset.filter==='q'){filters.q=el.value;document.querySelector('#listing').innerHTML=listContent();}
  if(el.matches('[data-editor] textarea')){
    clearTimeout(autosave);
    const label=document.querySelector('[data-save]');if(label)label.textContent='Saving…';
    autosave=setTimeout(flush,550);
  }
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.name==='modality'&&el.form?.dataset.form==='template'){
    const existing=M.db.templates.find(t=>t.id===el.form.dataset.arg);
    el.form.elements.exam.value='';
    el.form.elements.exam.disabled=!el.value;
    el.form.querySelector('#template-exams').innerHTML=opt(templateExams(el.value,existing));
  }
  if(el.id==='access-order'){const order=governance.knownOrder(el.value);if(order)document.querySelector('#access-context').innerHTML=accessContext(order);}
  if(el.dataset.filter&&el.dataset.filter!=='q'){filters[el.dataset.filter]=el.value.startsWith('All ')?'':el.value;document.querySelector('#listing').innerHTML=listContent();}
  if(el.id==='period'){analyticsPeriod=el.value;render();}
  if(el.dataset.analytics){filters[el.dataset.analytics]=el.value;render();}
  if(el.id==='photo'&&el.files[0]){
    const file=el.files[0];if(file.size>500000||!['image/jpeg','image/png','image/webp'].includes(file.type)){toast('Choose a JPEG, PNG or WebP photo under 500 KB.');return;}
    const reader=new FileReader();
    reader.onload=()=>{if(!M.session())return;M.reload();M.db.profile.photo=reader.result;M.save();render();toast('Profile photo updated.');};
    reader.readAsDataURL(file);
  }
});
document.addEventListener('submit',e=>{
  const f=e.target,kind=f.dataset.form;if(!kind)return;
  e.preventDefault();
  const v=Object.fromEntries(new FormData(f)),arg=f.dataset.arg;
  const fail=message=>f.querySelector('.error').textContent=message;
  if(kind==='login'){
    if(!M.login(v.email,v.password,v.remember==='on'))return fail('The demonstration credentials did not match.');
    render();return;
  }
  if(kind==='register'||kind==='reset'){
    M.reload();(M.db.accountRequests??=[]).push({kind,email:v.email,name:v.name,at:M.now(),status:'Pending demo request'});M.save();
    authMode='login';auth();toast('Simulated request recorded locally.');return;
  }
  if(!M.session())return;
  if(kind==='observation'){
    if(!M.observe(arg,v.text))return fail('Enter an observation of up to 3,000 characters while the study is in progress or in draft.');
    dialog.close();render();toast('Image observation added.');return;
  }
  if(kind==='access'){
    const result=governance.request(v.order,v.category,v.reason,parseInt(v.hours,10));
    if(!result.item)return fail(result.error);
    dialog.close();consentTab='requests';consentFilter='Pending';goto(11);toast('Clinical access request submitted for review.');return;
  }
  if(kind==='ticket'||kind==='leave'){
    M.reload();
    if(kind==='ticket'){
      if(!v.subject.trim()||!v.description.trim())return fail('Enter a subject and issue description.');
      const ticketId='TKT-'+crypto.randomUUID().slice(0,8).toUpperCase();
      (M.db.supportTickets??=[]).unshift({...v,id:ticketId,at:M.now(),status:'Open'});
      M.audit('Support Ticket Submitted',null,null,ticketId);
    }else{
      if(!v.reason.trim()||!v.start||!v.end||v.start<M.today()||v.end<v.start)return fail('Enter a valid date range and a reason.');
      const requests=(M.db.leaveRequests??=[]);
      if(requests.some(r=>['Pending','Approved'].includes(r.status)&&r.start<=v.end&&r.end>=v.start))return fail('A pending or approved request overlaps these dates.');
      const leaveId='LEAVE-'+crypto.randomUUID().slice(0,8).toUpperCase();
      requests.unshift({...v,id:leaveId,status:'Pending',at:M.now()});M.audit('Leave Request Submitted',null,null,leaveId);
      if(window.MedoraBridge&&typeof window.MedoraBridge.upsert==='function'){
        try{
          const sid=staff.id||staff.staffId||'RAD-001';
          window.MedoraBridge.upsert('leaveRequests',{id:leaveId,staffId:sid,employeeId:sid,staffName:staff.name||'Radiologist',role:'Radiologist',department:'Radiology',type:v.type,startDate:v.start,endDate:v.end,reason:v.reason||'',status:'Pending',sourcePortal:'MEDORA-Radiologist-Portal'},'MEDORA-Radiologist-Portal');
          if(typeof window.MedoraBridge.notify==='function'){window.MedoraBridge.notify({title:'Leave Request Pending — '+(staff.name||sid),targetPortal:'hr-payroll',sourcePortal:'MEDORA-Radiologist-Portal',details:v.type+' ('+v.start+' to '+v.end+')'});}
        }catch(_e){}
      }
    }
    M.save();dialog.close();render();toast(kind==='ticket'?'Demo ticket recorded locally.':'Leave request submitted for review.');return;
  }
  if(kind==='sign'){const [s,r]=getReport(arg);if(s){dialog.close();runStep(s,r,'sign');}return;}
  if(kind==='mark'){
    const c=M.mark(arg,v);if(!c)return fail('Enter a treating doctor and a finding description.');
    dialog.close();render();criticalDetails(c.id);toast('Critical finding recorded. Acknowledgment is pending.');return;
  }
  if(kind==='comm'){
    const [action,cid]=arg.split('|');M.reload();
    if(!M.communicate(cid,action,v))return fail('The requested communication is unavailable or missing evidence.');
    dialog.close();render();criticalDetails(cid);toast('Communication recorded.');return;
  }
  if(kind==='amend'){
    const r=M.amend(arg,v);if(!r)return fail('Enter a correction reason and amendment content.');
    modal('Amendment Draft Saved',reportDocument(M.study(arg),r),btn('Edit Draft','amend',arg)+btn('Submit for Verification','submit-report',r.id,'primary'));render();return;
  }
  M.reload();
  if(kind==='template'){
    const index=M.db.templates.findIndex(x=>x.id===arg);
    const original=M.db.templates[index];
    const errors={};
    for(const [key,message] of Object.entries({name:'Enter a template name.',modality:'Select a modality.',exam:'Select an examination.',Technique:'Enter a technique structure.',Findings:'Enter a findings structure.',Impression:'Enter an impression structure.'})){
      if(!v[key]?.trim())errors[key]=message;
    }
    const exam=templateExams(v.modality,original).find(x=>templateKey(x)===templateKey(v.exam));
    if(v.exam?.trim()&&!exam)errors.exam='Select an examination configured for this modality.';
    if(M.db.templates.some(t=>t.id!==arg&&catalogModality(t.modality)===v.modality&&templateKey(t.exam)===templateKey(exam)&&templateKey(t.name)===templateKey(v.name)))errors.name='A template with this name already exists for this examination.';
    for(const output of f.querySelectorAll('[data-field-error]')){
      const key=output.dataset.fieldError;
      output.textContent=errors[key]||'';
      f.elements[key]?.setAttribute('aria-invalid',String(Boolean(errors[key])));
    }
    if(Object.keys(errors).length){f.querySelector('[aria-invalid=true]:not(:disabled)')?.focus();return;}
    const item={...original,id:arg||'TPL-'+crypto.randomUUID(),name:v.name.trim(),exam,description:v.description.trim(),modality:v.modality,
      createdBy:original?.createdBy||staff.name,createdAt:original?.createdAt||M.now(),status:v.status==='Inactive'?'Inactive':'Active',updated:M.today(),
      content:Object.fromEntries(M.fields.map(x=>[x,v[x]?.trim()||'']))};
    if(index<0)M.db.templates.push(item);else M.db.templates[index]=item;
    M.audit(index<0?'Report Template Created':'Report Template Updated',null,null,item.id);
    M.save();dialog.close();render();toast('Report template saved.');return;
  }
  const p=M.db.profile;
  if(kind==='profile'){p.email=v.email;p.phone=v.phone;}
  if(kind==='preferences'){
    f.querySelectorAll('input:not(:disabled)').forEach(el=>p.preferences[el.name]=el.checked);
  }
  if(kind==='language'){p.language=v.language;p.timeFormat=v.timeFormat;p.dateFormat=v.dateFormat;p.defaultTab=v.defaultTab;}
  if(kind==='password'){
    if(p.password!==v.current||v.password!==v.confirm)return fail('Check the current password and confirmation.');
    p.password=v.password;
  }
  M.audit('Workspace settings updated',null,null,kind);M.save();render();toast('Changes saved locally.');
});
window.addEventListener('pagehide',()=>flush());
document.addEventListener('keydown',e=>{
  const input=document.querySelector('#global');
  if(!input||dialog.open)return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();input.focus();input.select();}
  if(e.key==='Escape'&&e.target===input)document.querySelector('#results').innerHTML='';
});
window.addEventListener('storage',e=>{if(e.key===M.KEY&&M.session()){if(autosave)flush();M.reload();if(!dialog.open)render();}});
render();






