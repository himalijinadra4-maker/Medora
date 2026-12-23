const PACS = (() => {
  const views = new Map();
  const seriesFor = s => s.modality==='CT'?['Axial soft tissue','Axial lung']:s.modality==='MRI'?['T1 weighted','T2 weighted']:s.modality==='Ultrasound'?['Transverse','Longitudinal']:s.exam.includes('Knee')?['AP','Lateral']:['PA','Lateral'];
  function phantom(s,series,index,prior=false){
    const c=document.createElement('canvas');c.width=360;c.height=360;const g=c.getContext('2d');
    const img=g.createImageData(360,360), variant=(index-2)*.026+(prior?.055:0);
    const ellipse=(x,y,cx,cy,a,b)=>((x-cx)/a)**2+((y-cy)/b)**2;
    for(let j=0;j<360;j++)for(let i=0;i<360;i++){
      const x=(i-180)/155,y=(j-180)/155;
      const noise=(Math.sin(i*71.15+j*13.73)*11987)%1;
      let shade=7;
      if(s.modality==='CT'){
        const body=ellipse(x,y,0,0,.99,.73+variant);
        if(body<1)shade=body>.87?37:108;
        for(const side of [-1,1]){
          const lung=ellipse(x,y,side*.45,0,.35+variant,.59);
          if(lung<1)shade=25+14*Math.sin(x*38+y*17)**10;
        }
        if(ellipse(x,y,.12,.04,.31,.32)<1)shade=140;
        if(ellipse(x,y,0,.48,.12,.09)<1)shade=207;
        if(body<1&&body>.78&&Math.sin(Math.atan2(y,x)*17)**2>.65)shade=187;
      }else if(s.modality==='MRI'){
        const spine=s.exam.includes('Cervical'), body=ellipse(x,y,0,0,spine?.57:.86,1+variant);
        if(body<1)shade=body>.95?128:66+25*Math.cos((body+Math.sin(x*14)*.055)*26)**2;
        if(spine&&Math.abs(x)<.23&&Math.abs(y)<.9)shade=115+46*Math.sin(y*23)**4;
        if(!spine&&ellipse(x,y,0,-.06,.19,.43)<1)shade=series?156:35;
      }else if(s.modality==='Ultrasound'){
        const fan=Math.abs(Math.atan2(x,y+1.21)),depth=Math.hypot(x,y+1.21);
        if(fan<.6&&depth<2.12&&depth>.26){
          shade=49+53*noise+29*Math.sin(depth*35+Math.cos(x*8))**6;
          if(ellipse(x,y,variant,.09,series?.52:.41,.23)<1)shade=17+28*noise;
          if(ellipse(x,y,-.17,-.2,.14,.1)<1)shade=25+22*noise;
        }
      }else if(s.exam.includes('Knee')){
        if(ellipse(x,y,0,0,.63,.97)<1)shade=29;
        if(ellipse(x,y,-.07,-.45,.32,.65)<1||ellipse(x,y,-.08,.52,.29,.53)<1||ellipse(x,y,.28,.54,.08,.45)<1)shade=170+17*Math.cos(x*34);
      }else{
        const body=ellipse(x,y,0,0,series?.63:.89,1.04), lung=Math.min(ellipse(x,y,-.36,-.03,.34,.72),ellipse(x,y,.36,-.03,.34,.72));
        if(body<1)shade=85; if(lung<1)shade=39;
        if(body<1&&Math.sin((y+variant+Math.abs(x)*.24)*25)**18>.45)shade+=63;
        if(body<1&&Math.abs(x)<.12)shade=142;
        if(ellipse(x,y,.18,.29,.34,.42)<1)shade=101;
      }
      if(s.modality==='CT'&&series)shade=shade<55?shade*1.6:shade*.82;
      if(s.modality==='X-Ray'&&s.exam.includes('Knee')&&shade>20){
        shade+=10*Math.sin((x+variant)*23)+(series?12*Math.cos(y*21):0);
      }
      shade+=noise*(s.modality==='Ultrasound'?24:7);const n=(j*360+i)*4;
      img.data[n]=img.data[n+1]=img.data[n+2]=shade;img.data[n+3]=255;
    }
    g.putImageData(img,0,0);return c;
  }
  const makeButton=(text,action)=>'<button type="button" data-v="'+action+'">'+text+'</button>';
  function markup(s,sidebar){
    const series=seriesFor(s);
    return '<section class="viewer" id="pacs"><header class="panelhead row between"><div><h2>PACS Viewer</h2><small>'+s.id+' · Synthetic images for demonstration · Non-diagnostic</small></div>'+makeButton('Expand viewer','full')+'</header><div class="viewgrid"><aside class="viewside"><h3>Study series</h3>'+series.map((label,i)=>makeButton('<canvas width="100" height="64" data-thumb="'+i+'"></canvas>'+label,'series'+i)).join('')+(s.prior?makeButton('Compare prior','prior'):'<small>No prior series supplied</small>')+'</aside><div class="viewmain"><div class="row">'+[['−','out'],['+','in'],['Pan','pan'],['Measure','measure'],['Reset','reset'],['Single','single'],['Two','two'],['Four','four']].map(([t,a])=>makeButton(t,a)).join('')+'</div><div class="frames" id="frames"></div><div class="row between"><div class="row">'+makeButton('Previous image','prev')+makeButton('Next image','next')+'</div><small id="viewer-meta"></small></div><div class="ranges" style="margin-top:8px"><label>Window <input data-range="window" type="range" min="50" max="180"></label><label>Level <input data-range="level" type="range" min="40" max="180"></label></div><small id="measurement"></small></div><aside class="viewreport">'+sidebar+'</aside></div></section>';
  }
  function mount(s){
    const root=document.querySelector('#pacs'); if(!root)return;
    const defaults={series:0,index:0,zoom:1,x:0,y:0,window:100,level:100,layout:1,tool:'pan',prior:false,points:[]};
    const v=views.get(s.id)||{...defaults};views.set(s.id,v);
    const series=seriesFor(s), count=s.modality==='X-Ray'?2:6, cache=new Map();
    const image=(series,index,prior=false)=>{
      const key=[series,index,prior].join(':');
      if(!cache.has(key))cache.set(key,phantom(s,series,index,prior));
      return cache.get(key);
    };
    root.querySelectorAll('[data-thumb]').forEach(c=>c.getContext('2d').drawImage(image(+c.dataset.thumb,0),18,0,64,64));
    const frames=root.querySelector('#frames');
    function paint(){
      for(const [i,c] of [...frames.querySelectorAll('canvas')].entries()){
        const g=c.getContext('2d'), prior=i===1&&v.prior, index=(v.index+(prior?0:i))%count;
        g.setTransform(1,0,0,1,0,0);g.fillStyle='#060807';g.fillRect(0,0,360,360);
        g.save();g.translate(180+v.x,180+v.y);g.scale(v.zoom,v.zoom);
        g.filter='contrast('+v.window+'%) brightness('+v.level+'%)';
        g.drawImage(image(v.series,index,prior),-180,-180);g.restore();
        if(i===0&&v.points.length){
          g.strokeStyle='#a6e8a9';g.fillStyle='#a6e8a9';g.lineWidth=2;g.beginPath();g.moveTo(...v.points[0]);
          if(v.points[1])g.lineTo(...v.points[1]);g.stroke();
          v.points.forEach(([x,y])=>g.fillRect(x-2,y-2,4,4));
        }
        c.nextElementSibling.textContent=(prior?'Synthetic prior':'Current')+' · '+(index+1);
      }
      root.querySelector('#viewer-meta').textContent=series[v.series]+' · '+(v.index+1)+' / '+count+' · '+Math.round(v.zoom*100)+'%';
      root.querySelector('#measurement').textContent=v.points.length===2?'Screen distance '+Math.round(Math.hypot(v.points[0][0]-v.points[1][0],v.points[0][1]-v.points[1][1]))+' px · Uncalibrated':v.tool==='measure'?'Select two points on the main image.':'Drag the main image to pan.';
      root.querySelectorAll('[data-range]').forEach(input=>input.value=v[input.dataset.range]);
      root.querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('selected',[v.tool,'series'+v.series,{1:'single',2:'two',4:'four'}[v.layout],v.prior?'prior':''].includes(b.dataset.v)));
    }
    function layout(){
      frames.style.setProperty('--cols',v.layout===1?1:2);
      frames.innerHTML=Array.from({length:v.layout},()=>'<div class="frame"><canvas width="360" height="360" aria-label="Synthetic imaging viewport"></canvas><span></span></div>').join('');
      const c=frames.querySelector('canvas');let pointer;
      c.onpointerdown=e=>{
        c.setPointerCapture(e.pointerId);
        const r=c.getBoundingClientRect(), size=Math.min(r.width,r.height);
        if(v.tool==='measure'){
          if(v.points.length===2)v.points=[];
          v.points.push([(e.clientX-r.left-(r.width-size)/2)*360/size,(e.clientY-r.top-(r.height-size)/2)*360/size]);paint();return;
        }
        pointer=[e.clientX,e.clientY,360/size];
      };
      c.onpointermove=e=>{if(!pointer)return;v.x+=(e.clientX-pointer[0])*pointer[2];v.y+=(e.clientY-pointer[1])*pointer[2];pointer[0]=e.clientX;pointer[1]=e.clientY;paint();};
      c.onpointerup=c.onpointercancel=()=>pointer=null;
      paint();
    }
    root.onclick=e=>{
      const a=e.target.closest('[data-v]')?.dataset.v;if(!a)return;
      if(a==='full'){if(document.fullscreenElement)document.exitFullscreen();else root.requestFullscreen?.().catch(()=>{});return;}
      if(a.startsWith('series')){v.series=+a.slice(-1);v.index=0;v.points=[];}
      if(a==='in'||a==='out')v.zoom=Math.max(.5,Math.min(4,v.zoom*(a==='in'?1.25:.8)));
      if(a==='pan'||a==='measure')v.tool=a;
      if(a==='next'||a==='prev'){v.index=(v.index+(a==='next'?1:count-1))%count;v.points=[];}
      if(a==='reset')Object.assign(v,defaults,{series:v.series,index:v.index,points:[]});
      if(a==='prior'){v.prior=!v.prior;v.layout=v.prior?2:1;}
      if(a==='single'||a==='two'||a==='four'){v.layout={single:1,two:2,four:4}[a];if(v.layout===1)v.prior=false;}
      if(frames.childElementCount!==v.layout)layout();else paint();
    };
    root.oninput=e=>{if(e.target.dataset.range){v[e.target.dataset.range]=+e.target.value;paint();}};
    layout();
  }
  return {markup,mount};
})();
