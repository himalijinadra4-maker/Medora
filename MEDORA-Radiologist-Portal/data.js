const MED = (() => {
  const KEY = 'medora.imaging-reporting.v1';
  const SESSION = 'medora.radiologist.session';
  const READY = 'Ready for Reporting', PROGRESS = 'In Progress', DRAFT = 'Draft', REVIEW = 'Pending Verification', FINAL = 'Final';
  const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(new Date());
  const now = () => new Date().toISOString();
  const time = value => value ? new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata',hour12: db?.profile?.timeFormat !== '24-hour'}).format(new Date(value)) : '—';
  const day = value => value?.length === 10 ? value : value ? new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(new Date(value)) : '—';
  const dateAt = (offset, hour) => new Date(Date.parse(today()+'T00:00:00+05:30') + (offset*24+hour)*3600000).toISOString();
  const roster=(id,initials,email)=>{
    const ref=IMAGING_REFERENCE.radiologists.find(r=>r.id===id);
    return {id,name:ref.name,registration:ref.reg,designation:ref.role,initials,email};
  };
  const staff={KZ:roster('RAD-01','KZ','karen.zhao@medora.demo'),KB:roster('RAD-02','KB','kwame.boateng@medora.demo')};
  const hospital = 'St. Jude Medical Center';
  const fields = ['Technique','Findings','Impression','Recommendations'];
  const seed = () => {
    const patients = [
      ['Marcus Vance','10294','MED-UNV-10294','IPD'],['David Kim','10419'],['Charlotte Reed','10603'],['Samuel Mensah','10822'],['Elena Rostova','10382'],['Olivia Wilson','10711'],['Leah Morgan','DEMO-07'],['Jonah Cole','DEMO-08']
    ].map(([name,mrn,universal,encounterType])=>({name,mrn:'MRN-'+mrn,universal,encounterType}));
    const rows = [
      ['402','101','CT Pulmonary Angiography (Chest)','CT','Dr. Sarah Bennett','KZ','Urgent',READY,'IMG-APT-301'],
      ['401','103','Chest X-Ray (Follow-up Infiltrate)','X-Ray','Dr. Sarah Bennett','KZ','Routine',PROGRESS],
      [null,'104','Brain MRI Without Contrast','MRI','Dr. Emily Stone',null,'Routine',null],
      ['403','106','Right Knee AP/Lateral X-Ray','X-Ray',null,'KB','Routine',READY],
      ['404','099','Cervical Spine MRI Without Contrast','MRI',null,'KB','Routine',REVIEW],
      ['405','105','Neck & Thyroid Ultrasound','Ultrasound',null,'KZ','Routine',FINAL],
      ['DEMO-07','DEMO-07','Brain MRI Without Contrast','MRI','Dr. Emily Stone','KZ','Routine',DRAFT],
      ['DEMO-08','DEMO-08','Abdominal Ultrasound','Ultrasound','Dr. Emily Stone','KZ','Routine',REVIEW]
    ];
    const studies = rows.map(([id,order,exam,modality,doctor,assignee,priority,status,appointment],i)=>({
      id:id?'STD-2026-'+id:null, order:'IMG-ORD-2026-'+order, appointment, exam, modality, doctor, assignee, priority,status,mrn:patients[i].mrn,
      hospital, date:dateAt(i===5?-2:i===1?-1:0,8), examStatus:id?'Completed':'Awaiting completion',
      pacs:id?'Transferred':'Not transferred', quality:id?'Passed':'Not Reviewed', assignment:id?'Assigned':'Unassigned', restricted:i===2, synthetic:i>=6,
      prior:i===1||i===0, started:i===1?dateAt(-1,9):null, updated:i===1?dateAt(-1,9):null
    }));
    const content={Technique:'Synthetic acquisition example for workflow demonstration.',Findings:'Demonstration text for structured report review.',Impression:'Synthetic example. No clinical interpretation.',Recommendations:'Demonstration example only.'};
    const reports = [[4,'RPT-DEMO-04'],[5,'RPT-2026-501'],[6,'RPT-DEMO-07'],[7,'RPT-DEMO-08']].map(([i,id])=>({
      id,studyId:studies[i].id,status:studies[i].status,author:studies[i].assignee,version:1,content:{...content},
      created:dateAt(i===5?-1:0,9),updated:dateAt(i===5?-1:0,9),submitted:i===6?null:dateAt(0,9),
      verified:i===5?dateAt(0,9):null,signed:i===5?dateAt(0,9):null,finalized:i===5?dateAt(0,9):null
    }));
    const templates=[['Chest X-Ray','X-Ray','Chest'],['CT Chest','CT','Chest CT'],['Brain MRI','MRI','Brain'],['Abdominal Ultrasound','Ultrasound','Abdomen'],['Musculoskeletal X-Ray','X-Ray','Musculoskeletal']].map(([name,modality,exam],i)=>({id:'TPL-'+(i+1),name,modality,exam,updated:today(),content:{Technique:'[Acquisition, views and limitations]',Findings:'[Findings by anatomical region]',Impression:'[Diagnostic summary]',Recommendations:'[Follow-up, if indicated]'}}));
    return {patients,studies,reports,templates,critical:[{id:'CF-DEMO-01',studyId:studies[0].id,author:'KZ',doctor:studies[0].doctor,summary:'Synthetic urgent communication exercise.',priority:'Immediate',created:dateAt(0,9),history:[],notified:null,ack:null}],notifications:[],records:{[studies[5].mrn]:['RPT-2026-501']},audit:studies.filter(x=>x.id).map(x=>({event:'Study Assignment',studyId:x.id,actor:'Demo imaging coordination',at:x.date,detail:staff[x.assignee].name})),profile:{email:staff.KZ.email,availability:true,dateFormat:'DD MMM YYYY',timeFormat:'12-hour',language:'English',preferences:{},password:'MedoraDemo2026!'}};
  };
  let db = load();
  function load(){
    try { const value=JSON.parse(localStorage.getItem(KEY)); if(value?.studies && value?.profile)return value; } catch {}
    return seed();
  }
  const save=()=>localStorage.setItem(KEY,JSON.stringify(db));
  const reload=()=>db=load();
  const session=()=>sessionStorage.getItem(SESSION)==='KZ'||localStorage.getItem(SESSION)==='KZ';
  const login=(email,password,remember=false)=>{
    reload();
    if(![staff.KZ.email,staff.KZ.id.toLowerCase()].includes(email.trim().toLowerCase())||password!==db.profile.password)return false;
    localStorage.removeItem(SESSION);sessionStorage.setItem(SESSION,'KZ');
    if(remember)localStorage.setItem(SESSION,'KZ');
    save();return true;
  };
  const logout=()=>{sessionStorage.removeItem(SESSION);localStorage.removeItem(SESSION);};
  const patient=s=>db.patients.find(p=>p.mrn===s.mrn);
  const eligible=s=>Boolean(s?.id && s.hospital===hospital && s.assignee==='KZ' && !s.restricted && s.examStatus==='Completed' && s.pacs==='Transferred' && (s.quality??'Passed')==='Passed' && s.assignment==='Assigned');
  const study=id=>db.studies.find(s=>s.id===id && eligible(s));
  const assigned=()=>db.studies.filter(eligible);
  const report=s=>db.reports.find(r=>r.studyId===s.id && r.version===1);
  const versions=s=>db.reports.filter(r=>r.studyId===s.id).sort((a,b)=>a.version-b.version);
  const critical=()=>db.critical.filter(c=>study(c.studyId));
  const audit=(event,s,r,detail='')=>db.audit.unshift({event,studyId:s?.id,reportId:r?.id,actor:staff.KZ.name,at:now(),detail});
  const touch=s=>s.updated=now();
  const valid=c=>fields.every(f=>c?.[f]?.trim() && !c[f].includes('['));
  const validReport=r=>r.version===1?valid(r.content):Boolean(r.reason?.trim()&&r.content?.Amendment?.trim());
  function observe(id,text){
    reload();
    const s=study(id);
    if(!session()||!s||![PROGRESS,DRAFT].includes(s.status)||!text?.trim()||text.length>3000)return false;
    (s.observations??=[]).unshift({text:text.trim(),at:now(),author:staff.KZ.name});
    touch(s);audit('Image Observation Added',s,report(s));save();return true;
  }
  function open(id){
    reload();const s=study(id);if(!session()||!s)return null;
    audit('Study Opened',s);audit('Authorized Clinical Access Activity',s,null,'Assigned study accessed in the demo workspace.');
    if(s.status===READY){s.status=PROGRESS;s.started=now();audit('Reporting Started',s);}
    touch(s);save();return s;
  }
  function edit(id,content,manual=false){
    reload();const s=study(id);if(!session()||!s||![PROGRESS,DRAFT].includes(s.status))return null;
    let r=report(s);
    if(!r){r={id:'RPT-'+s.id.slice(4),studyId:id,author:'KZ',version:1,created:now(),content:{}};db.reports.push(r);}
    const changed=fields.some(f=>(r.content[f]||'')!==(content[f]||''));
    if(!changed&&!manual)return r;
    r.content=Object.fromEntries(fields.map(f=>[f,content[f]||'']));
    r.updated=now();r.status=s.status=DRAFT;touch(s);
    audit(manual||!changed?'Draft Saved':'Report Edited',s,r,manual?'Manual save':'Autosave');save();return r;
  }
  function transition(id,reportId,action){
    reload();const s=study(id),r=db.reports.find(entry=>entry.id===reportId && entry.studyId===id && entry.author==='KZ');
    if(!session()||!s||!r||r.finalized||(action!=='return'&&!validReport(r)))return false;
    const changes={
      submit:()=>{if(r.status!==DRAFT||!(r.version===1?valid(r.content):r.reason?.trim()&&r.content?.Amendment?.trim()))return false;r.status=REVIEW;r.submitted=now();r.verified=r.signed=null;return 'Report Submitted for Verification';},
      return:()=>{if(r.status!==REVIEW||r.signed)return false;r.status=DRAFT;r.verified=r.signed=null;return 'Report Returned for Correction';},
      verify:()=>{if(r.status!==REVIEW||r.verified)return false;r.verified=now();return 'Report Verified';},
      sign:()=>{if(r.status!==REVIEW||!r.verified||r.signed)return false;r.signed=now();return r.version===1?'Report Signed':'Amendment Signed';},
      finalize:()=>{
        if(r.status!==REVIEW||!r.verified||!r.signed)return false;
        r.finalized=now();r.status=r.version===1?FINAL:'Addendum';
        (db.records[s.mrn]??=[]).push(r.id);
        r.publication={doctorPortal:'Available in shared demo store',recordLinked:true,patientPortal:s.patientPortalEnabled===true,notification:s.doctor?'Queued in demo store':'Recipient unavailable',at:r.finalized};
        if(r.publication.patientPortal)(db.patientPortalReports??={})[r.id]=s.mrn;
        if(s.doctor)notify(s,r.version===1?'Final report published':'Amendment published',r.id);
        audit('Report Publication Recorded',s,r,'Demo store · '+r.publication.notification);
        return r.version===1?'Report Finalized':'Amendment Finalized';
      }
    };
    const event=changes[action]?.();if(!event)return false;
    if(r.version===1)s.status=r.status;
    r.updated=now();touch(s);audit(event,s,r);save();return true;
  }
  function notify(s,subject,ref,recipient=s.doctor){
    db.notifications.unshift({id:crypto.randomUUID(),studyId:s.id,subject,ref,recipient:recipient||null,at:now(),simulated:true});
    audit('Doctor Notification Created',s,null,recipient?subject+' · '+recipient:subject+' · recipient unavailable');
  }
  function amend(id,values){
    reload();const s=study(id),original=s&&report(s);
    if(!session()||!original?.finalized||!values.reason.trim()||!values.content.trim())return null;
    const existing=versions(s).find(r=>!r.finalized);
    if(existing && existing.status!==DRAFT)return null;
    const version=versions(s).length+1;
    const r=existing||{id:original.id+'-V'+version,studyId:id,author:'KZ',version,status:DRAFT,created:now()};
    if(!existing)db.reports.push(r);
    r.type=values.type;r.reason=values.reason;r.content={Amendment:values.content,'Updated Findings or Impression':values.updated};r.updated=now();
    audit(existing?'Draft Saved':'Amendment Created',s,r);save();return r;
  }
  function mark(id,v){
    reload();const s=study(id);
    if(!session()||!s||!v.doctor.trim()||!v.summary.trim())return null;
    const c={...v,id:'CF-'+crypto.randomUUID().slice(0,8).toUpperCase(),studyId:id,author:'KZ',created:now(),history:[],notified:null,ack:null};
    db.critical.unshift(c);audit('Critical Finding Identified',s,null,c.id);
    communicate(c.id,'notify',v);return c;
  }
  function communicate(id,kind,v={}){
    const c=critical().find(x=>x.id===id),s=c&&study(c.studyId);
    if(!session()||!s)return false;
    if(kind==='notify'){
      if(c.notified)return false;
      c.notified=now();notify(s,'Critical finding notification',id,c.doctor);
    }
    if(kind==='ack'){
      if(!c.notified||c.ack||!v.person?.trim()||!v.notes?.trim())return false;
      c.ack={person:v.person,notes:v.notes,at:now()};
    }
    const event={notify:'Notification queued (simulated)',ack:'Acknowledgment Recorded',record:'Communication Recorded',follow:'Follow-up Recorded'}[kind];
    if(!event)return false;
    c.history.unshift({event,actor:staff.KZ.name,at:now(),method:v.method,notes:v.notes,person:v.person||c.doctor});audit(event,s,null,id);save();return true;
  }
  return {KEY,READY,PROGRESS,DRAFT,REVIEW,FINAL,hospital,staff,fields,today,now,time,day,get db(){return db;},save,reload,session,login,logout,patient,study,assigned,report,versions,critical,audit,valid,observe,open,edit,transition,amend,mark,communicate};
})();
