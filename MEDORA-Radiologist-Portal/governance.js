const governance = (() => {
  const department='Radiology & Imaging';
  const categories=['Clinical History','Previous Imaging Reports','External Imaging Records'];
  const knownOrder=id=>IMAGING_REFERENCE.orders.find(o=>o.id===id&&o.facilityId==='st-jude');
  const eligibleOrders=()=>MED.assigned().map(s=>knownOrder(s.order)).filter(Boolean);
  const registeredPatient=id=>IMAGING_REFERENCE.patients.find(p=>p.id===id);
  const requester=()=>MED.staff.KZ.id;
  const requests=()=>[...(MED.db.accessRequests||[]),...IMAGING_REFERENCE.requests]
    .filter(r=>r.requestedBy===requester()&&r.department===department&&eligibleOrders().some(o=>o.id===r.orderId&&o.patientId===r.patientId&&o.encounterId===r.encounterId&&o.examination===r.task));
  const expires=r=>{
    const expiry=r.expiresAt||r.expiryDate;
    if(!expiry||expiry==='—')return false;
    if(/^\d{4}-\d{2}-\d{2}$/.test(expiry))return expiry<MED.today();
    return !Number.isFinite(Date.parse(expiry))||Date.parse(expiry)<=Date.now();
  };
  const status=r=>r.status==='Approved'&&expires(r)?'Expired':r.status;
  const mapConsent=c=>{
    if(c.digitalStatus==='Revoked'||c.consentStatus==='Revoked')return 'Revoked';
    if(c.consentStatus==='Restricted'||c.digitalStatus==='Declined')return 'Rejected';
    if(expires(c)||c.digitalStatus==='Expired'||c.consentStatus==='Expired')return 'Expired';
    return c.consentStatus==='Authorized'&&c.digitalStatus==='Accepted'?'Approved':'Pending';
  };
  function consentRows(){
    const orderIds=eligibleOrders().map(o=>o.id);
    const matched=IMAGING_REFERENCE.consents.filter(c=>c.orderIds?.some(o=>orderIds.includes(o))||
      c.consentCategory==='Cross-Facility Data-Sharing Consent'&&eligibleOrders().some(o=>o.patientId===c.patientId));
    return matched.map(c=>({...c,orderId:c.orderIds?.find(o=>orderIds.includes(o)),status:mapConsent(c),requestedAt:c.acceptanceDateTime==='—'?null:c.acceptanceDateTime}));
  }
  const externalConsent=o=>IMAGING_REFERENCE.consents.find(c=>c.patientId===o.patientId&&c.consentCategory==='Cross-Facility Data-Sharing Consent');
  function clinicalAccess(orderId,category){
    if(!MED.session())return false;
    const order=eligibleOrders().find(o=>o.id===orderId);
    if(!order||!categories.includes(category))return false;
    if(category==='External Imaging Records'){
      const consent=externalConsent(order);
      if(!consent||mapConsent(consent)!=='Approved')return false;
    }
    return requests().some(r=>r.orderId===order.id&&status(r)==='Approved'&&r.approvedAt&&r.approvedBy&&
      r.approvedBy!==requester()&&r.expiresAt&&Array.isArray(r.categories)&&r.categories.includes(category));
  }
  function request(orderId,category,reason,hours){
    MED.reload();
    const order=eligibleOrders().find(o=>o.id===orderId);
    if(!MED.session()||!order||!categories.includes(category)||![4,24,72].includes(hours)||!reason.trim())return {error:'Select an assigned order, category and duration, and enter a reason.'};
    if(category==='External Imaging Records'){
      const c=externalConsent(order);
      if(!c||mapConsent(c)!=='Approved')return {error:'Verified cross-facility consent is required to request this category.'};
    }
    if(clinicalAccess(orderId,category)||requests().some(r=>r.orderId===orderId&&status(r)==='Pending'&&r.categories?.includes(category))){
      return {error:'An active authorization or pending request already covers that scope.'};
    }
    const item={id:'ACCESS-'+crypto.randomUUID().slice(0,8).toUpperCase(),patientId:order.patientId,encounterId:order.encounterId,orderId,task:order.examination,
      requestedBy:requester(),department,scope:'Linked Imaging Procedure',categories:[category],justification:reason.trim(),requestedHours:hours,status:'Pending',requestedAt:MED.now()};
    (MED.db.accessRequests??=[]).unshift(item);
    MED.audit('Clinical Access Requested',MED.assigned().find(s=>s.order===orderId),null,item.id+' · '+category);
    MED.save();
    return {item};
  }
  return {categories,knownOrder,eligibleOrders,registeredPatient,requests,status,consentRows,clinicalAccess,request,externalConsent};
})();
