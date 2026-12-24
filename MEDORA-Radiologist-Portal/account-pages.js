const consentStatuses=['All','Pending','Approved','Rejected','Expired','Revoked'];
let consentTab='patient', consentFilter='All', helpQuery='';
const consentTone=status=>badge(status,status==='Approved'?'green':status==='Pending'?'amber':'red');
function consentPage(){
  const patientTab=consentTab==='patient';
  const items=(patientTab?governance.consentRows():governance.requests()).filter(r=>consentFilter==='All'||(patientTab?r.status:governance.status(r))===consentFilter);
  const nav='<div class="tabs">'+btn('Patient Consent','consent-tab','patient',patientTab?'active':'')+btn('Clinical Access Requests','consent-tab','requests',patientTab?'':'active')+'</div>';
  const filters='<div class="filters">'+consentStatuses.map(status=>btn(status,'consent-filter',status,consentFilter===status?'btn-mint':'')).join('')+'</div>';
  const rows=items.map(r=>{
    const p=governance.registeredPatient(r.patientId),order=governance.knownOrder(r.orderId);
    return [val(r.id),val(p?.name),val(p?.mrn),val(r.encounterId||order?.encounterId),val(r.orderId),val(r.requestedBy),
      val(patientTab?r.scope:r.categories.join(', ')),consentTone(patientTab?r.status:governance.status(r)),val(r.requestedAt?.includes('T')?M.time(r.requestedAt):r.requestedAt),val(r.expiresAt?M.time(r.expiresAt):r.expiryDate),btn('View','consent-view',r.id)];
  });
  return head('Consent Management','Manage authorized clinical access requests and review patient consent status.',btn(imagingIcon('plus')+' Request Clinical Access','request-access','','primary'))+
    panel('',nav+filters+table(['Reference ID','Patient Name','MRN','Encounter','Study or Imaging Order','Requested By','Access Scope','Status',patientTab?'Recorded':'Requested Date','Expiry Date','Actions'],rows,patientTab?'No patient consent records match this status.':'No clinical access requests match this status.'));
}
function viewConsent(ref){
  const c=(consentTab==='patient'?governance.consentRows():governance.requests()).find(r=>r.id===ref);
  if(!c)return;
  const p=governance.registeredPatient(c.patientId),o=governance.knownOrder(c.orderId);
  modal('Consent Management · '+esc(ref),def([['Patient',p?.name],['MRN',p?.mrn],['Encounter',c.encounterId||o?.encounterId],['Order',c.orderId],['Category',c.consentCategory||c.categories?.join(', ')],['Scope',c.scope],['Status',consentTab==='patient'?c.status:governance.status(c)],['Requested by',c.requestedBy],['Authorized by',c.approvedBy],['Expiry',c.expiresAt||c.expiryDate],['Reason',c.justification]]));
}
function requestAccess(orderId=''){
  const orders=governance.eligibleOrders(), selected=orders.find(o=>o.id===orderId)||orders[0];
  if(!selected){toast('There are no assigned orders with an encounter reference.');return;}
  const control='<label>Patient and imaging order<select name="order" id="access-order" required>'+orders.map(o=>{
    const p=governance.registeredPatient(o.patientId);
    return '<option value="'+esc(o.id)+'" '+(o.id===selected.id?'selected':'')+'>'+val(p?.name)+' · '+val(p?.mrn)+' · '+esc(o.id)+'</option>';
  }).join('')+'</select></label>';
  formModal('Request Clinical Access','access',control+'<div id="access-context">'+accessContext(selected)+'</div>'+select('Requested clinical data scope','category',governance.categories)+area('Reason for access','reason','',true)+select('Requested access duration','hours',['4 hours','24 hours','72 hours'],'24 hours')+'<p class="muted">Requests stay pending until an authorized decision is recorded.</p>','Submit Request');
}
function accessContext(order){
  return def([['Encounter reference',order.encounterId],['Imaging order',order.id],['Examination',order.examination]]);
}
function restrictedNotice(s,category){
  if(!governance.eligibleOrders().some(o=>o.id===s.order)||governance.clinicalAccess(s.order,category))return '';
  return '<div class="consent-warning row between"><div>'+badge('Restricted access','amber')+' <strong>'+esc(category)+'</strong></div><div class="actions">'+btn('Request Additional Access','request-access',s.order)+btn('Consent Management','page',11)+'</div></div>';
}
const guides=[
  ['Reporting Workflow','imaging-reports','Open an assigned study, review the images, complete the report with your findings, and save or submit for verification.'],
  ['PACS Viewer','imaging-orders','Select a series and use the image, layout, pan, zoom and window controls. The demo images are synthetic and measurements are uncalibrated.'],
  ['Report Signing','shield','Submit the report, verify it, confirm the simulated signature, then finalize. Use an amendment for corrections to signed reports.'],
  ['Consent & Privacy','consent-management','Review consent status and request access for the linked encounter. Restricted information is masked until there is an applicable authorization.']
];
const faqs=[
  ['Where can I resume a draft?','Open Draft Reports and choose Continue Editing. The draft is saved in this browser.'],
  ['Why is a study missing from the worklist?','The study needs to be completed, transferred to PACS and assigned to the signed-in radiologist. Restricted studies remain excluded.'],
  ['Who acknowledges a critical finding?','The treating clinician acknowledges the finding. Record their name and the evidence separately from the notification.'],
  ['How do I correct a signed report?','Open Final Reports and choose Create Amendment / Addendum to preserve the signed original.']
];
function helpResults(){
  const matches=entry=>entry.join(' ').toLowerCase().includes(helpQuery.trim().toLowerCase());
  return '<h3>Radiologist Documentation Guides</h3><div class="guide-grid">'+(guides.map((g,i)=>[g,i]).filter(([g])=>matches(g)).map(([g,i])=>'<button class="card guide-card" type="button" data-act="guide" data-arg="'+i+'"><span class="stat-icon-wrapper">'+imagingIcon(g[1])+'</span><span><strong>'+g[0]+'</strong><br><small>1 Guide</small></span></button>').join('')||blank('No guides match your search.'))+'</div><div class="support-columns">'+panel('Frequently Asked Questions','<div class="pad">'+(faqs.filter(matches).map(([q,a])=>'<details class="faq"><summary>'+q+imagingIcon('chevronDown')+'</summary><p>'+a+'</p></details>').join('')||blank('No questions match your search.'))+'</div>')+
  panel('My Technical Tickets',table(['Reference','Subject','Status','Action'],(M.db.supportTickets||[]).map(t=>[esc(t.id),esc(t.subject),badge('Open','amber'),btn('View','ticket-view',t.id)]),'No support tickets filed.'),btn('New Ticket','ticket'))+'</div>';
}
function supportPage(){
  return head('Help & Support','Radiologist workflow documentation, operational guides, FAQs, and technical support desk.',btn(imagingIcon('plus')+' Report an Issue','ticket','','primary'))+
    '<section class="card support-search"><h2>MEDORA Radiology Knowledge Base</h2><p>Search reporting guides, PACS viewer help, and clinical access guidance.</p><div class="help-query"><span class="global-search-icon">'+imagingIcon('search')+'</span><input id="help-query" type="search" aria-label="Search guides" placeholder="Search guides (e.g. PACS, signing, consent)..." value="'+esc(helpQuery)+'"></div></section><div id="help-results">'+helpResults()+'</div>'+
    panel('Contact Support','<div class="pad row between"><span>Submit a technical ticket in this demonstration workspace.</span>'+btn('Submit Support Request','ticket')+'</div>');
}
function ticketModal(){
  formModal('Report an Issue','ticket',field('Subject','subject','','required maxlength="120"')+select('Category','category',guides.map(g=>g[0]))+select('Priority','priority',['Routine','High'])+area('Issue description','description','',true)+'<small>Tickets are stored locally for demonstration. Use demo data only.</small>','Submit Support Request');
}
function leavePanel(){
  const requests=M.db.leaveRequests||[];
  const today=M.today();
  const approved=requests.filter(r=>r.status==='Approved'&&r.end>=today);
  const avail=M.db.profile.availability?'Online':'Offline';
  const availBadge=M.db.profile.availability?'<span class="badge badge-success"><span class="badge-dot"></span>Online</span>':'<span class="badge badge-neutral"><span class="badge-dot"></span>Offline</span>';
  const row=r=>[esc(r.type),date(r.start),date(r.end),badge(r.status,r.status==='Approved'?'green':(r.status==='Rejected'?'red':'amber'))];
  return '<div class="leave-settings">'+
    '<div class="leave-settings-header"><div><h2>My Availability &amp; Leave</h2><p class="text-sub">View your assigned working hours, current portal availability, and leave requests.</p></div>'+btn('Apply for Leave','leave','','primary')+'</div>'+
    '<dl class="leave-settings-summary"><div><dt>Assigned working hours</dt><dd>'+esc(staff.hours||'Not recorded')+'</dd></div><div><dt>Current portal availability</dt><dd>'+availBadge+'</dd></div></dl>'+
    '<section class="leave-settings-section"><h3>Upcoming approved leave</h3>'+(approved.length?'<ul class="leave-approved-list">'+approved.map(r=>'<li><strong>'+esc(r.type)+'</strong><span>'+date(r.start)+(r.end!==r.start?' – '+date(r.end):'')+'</span></li>').join('')+'</ul>':'<p class="leave-settings-empty text-sub">No upcoming approved leave.</p>')+'</section>'+
    '<section class="leave-settings-section"><h3>My Leave Requests</h3>'+table(['Leave Type','Start Date','End Date','Status'],requests.map(row),'No leave requests submitted.')+'</section>'+
  '</div>';
}
function leaveModal(){
  formModal('Apply for Leave','leave',select('Leave type','type',['Annual Leave','Personal Leave','Other'])+field('Start date','start','','required type="date" min="'+M.today()+'"')+field('End date','end','','required type="date" min="'+M.today()+'"')+area('Reason','reason','',true),'Submit Leave Request');
}

