(() => {
  const cfg=window.APP_CONFIG||{};
  const $=id=>document.getElementById(id);
  const money=n=>'LKR '+Number(n||0).toLocaleString('en-LK',{minimumFractionDigits:2,maximumFractionDigits:2});
  const fmt=n=>Number(n||0).toLocaleString('en-US',{maximumFractionDigits:3});
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let sb=null, profile=null, allRows=[], page=1, pageSize=50, loginMode='distributor', selectedFile=null;
  const show=(id,on)=>$(id).classList.toggle('hidden',!on);
  const msg=(id,text,ok=false)=>{$(id).textContent=text;$(id).classList.toggle('success',ok)};
  function init(){
    if(!cfg.SUPABASE_URL||cfg.SUPABASE_URL.includes('YOUR_PROJECT')||!cfg.SUPABASE_ANON_KEY||cfg.SUPABASE_ANON_KEY.includes('YOUR_')){
      msg('authMessage','Setup required: configure Supabase URL and publishable/anon key in config.js.');return;
    }
    sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
    sb.auth.getSession().then(({data})=>{if(data.session)enterApp(data.session.user);});
    document.querySelectorAll('.login-tab').forEach(b=>b.onclick=()=>setLoginMode(b.dataset.mode));
    $('loginForm').onsubmit=login;$('logoutBtn').onclick=logout;
    $('workbook').onchange=e=>{selectedFile=e.target.files[0]||null;$('fileLabel').textContent=selectedFile?selectedFile.name:'Choose GRN Excel workbook';$('uploadBtn').disabled=!selectedFile;};
    $('uploadBtn').onclick=uploadWorkbook;$('exportBtn').onclick=exportCsv;$('resetBtn').onclick=resetFilters;
    ['codeFilter','nameFilter','dateFrom','dateTo','documentFilter'].forEach(id=>$(id).addEventListener('change',()=>{if(id==='codeFilter'||id==='nameFilter')refreshDocuments();page=1;render();}));
    $('searchFilter').oninput=()=>{page=1;render();};$('prevPage').onclick=()=>{page--;render();};$('nextPage').onclick=()=>{page++;render();};
  }
  function setLoginMode(mode){
    loginMode=mode;document.querySelectorAll('.login-tab').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));
    $('loginTitle').textContent=mode==='admin'?'Administrator access':'Distributor access';
    $('loginDesc').textContent=mode==='admin'?'Sign in to manage and publish monthly GRN workbooks.':'Sign in to view your assigned distributor GRN information.';
    $('loginSubmit').textContent=mode==='admin'?'Sign in to admin portal':'Sign in to distributor portal';msg('authMessage','');
  }
  async function login(e){
    e.preventDefault();if(!sb)return;
    msg('authMessage','Signing in…');
    const {data,error}=await sb.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});
    if(error){msg('authMessage',error.message);return;}
    const {data:p,error:pe}=await sb.from('user_profiles').select('*').eq('user_id',data.user.id).single();
    if(pe||!p){await sb.auth.signOut();msg('authMessage','Your account profile is not configured. Contact the portal administrator.');return;}
    if(p.role!==loginMode){await sb.auth.signOut();msg('authMessage','This account does not have '+loginMode+' access.');return;}
    profile=p;await enterApp(data.user);
  }
  async function enterApp(user){
    show('loading',true);
    const {data:p,error}=await sb.from('user_profiles').select('*').eq('user_id',user.id).single();
    if(error||!p){await sb.auth.signOut();show('loading',false);msg('authMessage','No portal profile found for this account. Contact the administrator.');return;}
    profile=p;show('authView',false);show('appView',true);show('logoutBtn',true);show('adminPanel',p.role==='admin');
    $('welcomeText').textContent='Welcome, '+p.full_name+(p.role==='admin'?' · Administrator':' · Distributor '+p.distributor_code);
    await loadRows();show('loading',false);
  }
  async function logout(){await sb.auth.signOut();profile=null;allRows=[];show('appView',false);show('authView',true);show('logoutBtn',false);$('password').value='';msg('authMessage','You have signed out.',true);}
   .range(from, from + batchSize - 1); {   let allData = [];   const batchSize = 1000;   let from = 0;    while (true) {     let query = sb       .from('grn_rows')       .select('id,report_month,distributor_code,distributor_name,grn_date,grn_document,material_code,product_name,mt,cs,value_lkr')       .order('grn_date', { ascending: true })       .order('id', { ascending: true })       .range(from, from + batchSize - 1);      // RLS independently enforces distributor ownership.     if (profile.role === 'distributor') {       query = query.eq('distributor_code', profile.distributor_code);     }      const { data, error } = await query;      if (error) {       alert('Unable to load GRN data: ' + error.message);       return;     }      allData = allData.concat(data || []);      if (!data || data.length < batchSize) {       break;     }      from += batchSize;   }    allRows = allData.map(x => ({     ...x,     code: x.distributor_code,     name: x.distributor_name,     date: x.grn_date,     document: x.grn_document,     material: x.material_code,     sku: x.product_name,     value: Number(x.value_lkr),     mt: Number(x.mt),     cs: Number(x.cs)   }));    const months = [...new Set(allRows.map(x => x.report_month))]     .sort().reverse();    $('monthChip').textContent = months[0]     ? new Date(months[0] + 'T00:00:00')         .toLocaleDateString('en', { month: 'long', year: 'numeric' })         .toUpperCase()     : 'NO DATA UPLOADED';    populateDistributors();    if (profile.role === 'distributor') {     $('codeFilter').value = profile.distributor_code;     $('codeFilter').disabled = true;     $('nameFilter').disabled = true;   }    const dates = allRows.map(x => x.date).sort();    if (dates.length) {     $('dateFrom').value = dates[0];     $('dateTo').value = dates[dates.length - 1];   }    refreshDocuments();   render(); }
    let query=sb.from('grn_rows').select('report_month,distributor_code,distributor_name,grn_date,grn_document,material_code,product_name,mt,cs,value_lkr').order('grn_date',{ascending:true});
    // RLS independently enforces distributor ownership; this filter is an additional UI constraint.
    if(profile.role==='distributor')query=query.eq('distributor_code',profile.distributor_code);
    const {data,error}=await query;
    if(error){alert('Unable to load GRN data: '+error.message);return;}
    allRows=(data||[]).map(x=>({...x,code:x.distributor_code,name:x.distributor_name,date:x.grn_date,document:x.grn_document,material:x.material_code,sku:x.product_name,value:Number(x.value_lkr),mt:Number(x.mt),cs:Number(x.cs)}));
    const months=[...new Set(allRows.map(x=>x.report_month))].sort().reverse();
    $('monthChip').textContent=months[0]?new Date(months[0]+'T00:00:00').toLocaleDateString('en',{month:'long',year:'numeric'}).toUpperCase():'NO DATA UPLOADED';
    populateDistributors();if(profile.role==='distributor'){$('codeFilter').value=profile.distributor_code;$('codeFilter').disabled=true;$('nameFilter').disabled=true;}
    const ds=allRows.map(x=>x.date).sort();if(ds.length){$('dateFrom').value=ds[0];$('dateTo').value=ds[ds.length-1];}
    refreshDocuments();render();
  }
  const unique=a=>[...new Set(a)].sort((x,y)=>String(x).localeCompare(String(y),undefined,{numeric:true}));
  function populateDistributors(){
    const codes=unique(allRows.map(x=>x.code)),names=unique(allRows.map(x=>x.name));
    $('codeFilter').innerHTML='<option value="">All available</option>'+codes.map(c=>{let x=allRows.find(r=>r.code===c);return `<option value="${esc(c)}">${esc(c)} — ${esc(x.name)}</option>`}).join('');
    $('nameFilter').innerHTML='<option value="">All available</option>'+names.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');
  }
  function baseRows(){const c=$('codeFilter').value,n=$('nameFilter').value,from=$('dateFrom').value,to=$('dateTo').value;return allRows.filter(x=>(!c||x.code===c)&&(!n||x.name===n)&&(!from||x.date>=from)&&(!to||x.date<=to));}
  function refreshDocuments(){const old=$('documentFilter').value,docs=unique(baseRows().map(x=>x.document));$('documentFilter').innerHTML='<option value="">All documents</option>'+docs.map(d=>`<option value="${esc(d)}">${esc(d)}</option>`).join('');$('documentFilter').value=docs.includes(old)?old:'';}
  function activeRows(){const doc=$('documentFilter').value,q=$('searchFilter').value.trim().toLowerCase();return baseRows().filter(x=>(!doc||x.document===doc)&&(!q||[x.document,x.material,x.sku,x.code,x.name].some(v=>String(v).toLowerCase().includes(q))));}
  function render(){
    const overview=baseRows(),rows=activeRows(),tot=overview.reduce((a,x)=>({mt:a.mt+x.mt,cs:a.cs+x.cs,value:a.value+x.value}),{mt:0,cs:0,value:0});
    $('kpiValue').textContent=money(tot.value);$('kpiMT').textContent=fmt(tot.mt)+' MT';$('kpiCS').textContent=fmt(tot.cs);$('kpiDocs').textContent=unique(overview.map(x=>x.document)).length.toLocaleString();$('kpiLines').textContent=overview.length.toLocaleString()+' product lines';
    const code=$('codeFilter').value,name=$('nameFilter').value;const dist=code?code+' · '+(allRows.find(x=>x.code===code)?.name||''):name||'All accessible distributors';
    $('detailCaption').textContent=dist+' · '+rows.length.toLocaleString()+' matching product lines · KPI totals reflect distributor and date filters.';
    const pages=Math.max(1,Math.ceil(rows.length/pageSize));page=Math.min(Math.max(1,page),pages);const start=(page-1)*pageSize;
    $('detailRows').innerHTML=rows.slice(start,start+pageSize).map(x=>`<tr><td>${esc(x.date)}</td><td><b>${esc(x.code)}</b></td><td>${esc(x.name)}</td><td>${esc(x.document)}</td><td>${esc(x.material)}</td><td>${esc(x.sku)}</td><td class="num">${fmt(x.cs)}</td><td class="num">${x.mt.toFixed(4)}</td><td class="num">${money(x.value)}</td></tr>`).join('');
    show('emptyState',!rows.length);$('resultCount').textContent=rows.length?`Showing ${start+1}–${Math.min(start+pageSize,rows.length)} of ${rows.length} records`:'0 records';$('pageLabel').textContent=page+' / '+pages;$('prevPage').disabled=page<=1;$('nextPage').disabled=page>=pages;
    drawTrend(overview);drawTop(overview);
  }
  function drawTrend(rows){
    const daily={};rows.forEach(x=>daily[x.date]=(daily[x.date]||0)+x.value);const a=Object.entries(daily).sort((x,y)=>x[0].localeCompare(y[0]));
    if(!a.length){$('trend').innerHTML='<div class="empty">No trend data available.</div>';return;}
    const w=650,h=165,p=25,max=Math.max(...a.map(x=>x[1]),1),pts=a.map((x,i)=>[p+(a.length===1?0:i*(w-2*p)/(a.length-1)),h-p-x[1]/max*(h-2*p)]);
    const path=pts.map((v,i)=>(i?'L':'M')+v[0]+','+v[1]).join(' '),labels=a.map((x,i)=>i===0||i===a.length-1||i===Math.floor(a.length/2)?`<text x="${pts[i][0]}" y="158" font-size="10" text-anchor="middle" fill="#718096">${x[0].slice(5)}</text>`:'').join('');
    $('trend').innerHTML=`<svg viewBox="0 0 ${w} ${h}"><path d="${path} L ${pts[pts.length-1][0]} ${h-p} L ${pts[0][0]} ${h-p} Z" fill="#dff1fa"/><path d="${path}" fill="none" stroke="#00529b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${pts.map(v=>`<circle cx="${v[0]}" cy="${v[1]}" r="3" fill="#00a0c6"/>`).join('')}${labels}</svg>`;
  }
  function drawTop(rows){
    const products={};rows.forEach(x=>{const k=x.sku||x.material;products[k]=(products[k]||0)+x.value;});const top=Object.entries(products).sort((a,b)=>b[1]-a[1]).slice(0,5),max=top[0]?.[1]||1;
    $('topProducts').innerHTML=top.map(([n,v])=>`<div><div class="prod-head"><b title="${esc(n)}">${esc(n)}</b><span>${money(v)}</span></div><div class="bar"><i style="width:${v/max*100}%"></i></div></div>`).join('')||'<div class="empty">No product data available.</div>';
  }
  function resetFilters(){if(profile.role==='admin'){$('codeFilter').value='';$('nameFilter').value='';}const d=allRows.map(x=>x.date).sort();$('dateFrom').value=d[0]||'';$('dateTo').value=d[d.length-1]||'';$('documentFilter').value='';$('searchFilter').value='';refreshDocuments();page=1;render();}
  function exportCsv(){
    const rows=activeRows(),sum=rows.reduce((a,x)=>({mt:a.mt+x.mt,cs:a.cs+x.cs,value:a.value+x.value}),{mt:0,cs:0,value:0});
    const code=$('codeFilter').value||'All codes',name=$('nameFilter').value||'All distributors';
    const lines=[['Distributor GRN Explorer export'],['Prepared by','Kanishka Bandara','North Western Cluster','Nestlé Lanka'],['Distributor code',code],['Distributor name',name],['TOTAL CS',sum.cs,'TOTAL MT',sum.mt.toFixed(4),'TOTAL VALUE (LKR)',sum.value.toFixed(2)],[],['Date','Distributor Code','Distributor Name','GRN Document','Material','Product / SKU','CS','MT','Value (LKR)'],...rows.map(x=>[x.date,x.code,x.name,x.document,x.material,x.sku,x.cs,x.mt.toFixed(4),x.value.toFixed(2)])];
    const csv='\ufeff'+lines.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n'),blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='GRN_'+code+'_'+name.replace(/[^a-z0-9]+/gi,'_')+'.csv';a.click();URL.revokeObjectURL(url);
  }
  function normDate(v){if(v instanceof Date)return `${v.getFullYear()}-${String(v.getMonth()+1).padStart(2,'0')}-${String(v.getDate()).padStart(2,'0')}`;if(typeof v==='number'){const d=XLSX.SSF.parse_date_code(v);return `${d.y}-${String(d.m).padStart(2,'0')}-${String(d.d).padStart(2,'0')}`;}const d=new Date(v);if(Number.isNaN(d.getTime()))throw Error('Invalid GRN date: '+v);return d.toISOString().slice(0,10);}
  function parseWorkbook(file,month){
    return file.arrayBuffer().then(buf=>{
      const wb=XLSX.read(buf,{type:'array',cellDates:true});const sheet=wb.Sheets['Detail'];if(!sheet)throw Error('The workbook must contain a sheet named "Detail".');
      const raw=XLSX.utils.sheet_to_json(sheet,{defval:null,raw:true});if(!raw.length)throw Error('Detail sheet contains no data rows.');
      const required=['Customer','Distribuor','Calendar day','Billing document','Material','SKU','* 1,000','CS','LKR'];
      const missing=required.filter(k=>!Object.prototype.hasOwnProperty.call(raw[0],k));if(missing.length)throw Error('Missing required Detail columns: '+missing.join(', '));
      const rows=raw.map((r,i)=>({distributor_code:String(r.Customer??'').trim(),distributor_name:String(r.Distribuor??'').trim(),grn_date:normDate(r['Calendar day']),grn_document:String(r['Billing document']??'').trim(),material_code:String(r.Material??'').trim(),product_name:String(r.SKU??'').trim(),mt:Number(r['* 1,000']??0),cs:Number(r.CS??0),value_lkr:Number(r.LKR??0)}));
      if(rows.some(r=>!r.distributor_code||!r.distributor_name||!r.grn_document||!r.grn_date))throw Error('Some rows are missing distributor, date or GRN document values.');
      if(rows.some(r=>![r.mt,r.cs,r.value_lkr].every(Number.isFinite)))throw Error('Non-numeric CS, MT or LKR value detected.');
      const monthKey=month+'-01';if(rows.some(r=>r.grn_date.slice(0,7)!==month))throw Error('Selected reporting month does not match all GRN dates in the Detail sheet.');
      return {rows,monthKey};
    });
  }
  async function uploadWorkbook(){
    if(!selectedFile||profile.role!=='admin')return;
    const month=$('reportMonth').value;if(!month){msg('uploadMessage','Select the reporting month.');return;}
    $('uploadBtn').disabled=true;msg('uploadMessage','Validating workbook…');show('loading',true);
    try{
      const parsed=await parseWorkbook(selectedFile,month);
      const {data,error}=await sb.rpc('replace_grn_month',{p_month:parsed.monthKey,p_rows:parsed.rows});
      if(error)throw error;
      msg('uploadMessage',`Published ${Number(data).toLocaleString()} detail rows successfully.`,true);
      await loadRows();
    }catch(e){msg('uploadMessage','Upload failed: '+(e.message||String(e)));}finally{$('uploadBtn').disabled=false;show('loading',false);}
  }
  document.addEventListener('DOMContentLoaded',init);
})();
