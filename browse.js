// A bare number in the search box is a display position. All shared URLs store identity.
const CatalogSearch = (() => {
  const clean = s => String(s).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/[‐‑‒–—−]/g,'-').trim();
  function compile(raw, positions) {
    const s = clean(raw).replace(/^金融\s*(\d+)$/,'f$1').replace(/^第\s*(\d+)\s*篇$/,'n:$1');
    let m = s.match(/^(?:#p?|p|id[: ]+|旧号\s*|旧编号\s*)(f?[1-9]\d*)$/);
    if (m) return {id:m[1].toUpperCase()};
    m = s.match(/^(?:n:|no\.?\s*|序号\s*)?(f?[1-9]\d*)$/);
    if (m) {
      const no=m[1].toUpperCase();
      if (positions.has(no)) return {id:positions.get(no)};
      return /^f?\d+$/.test(s) ? {id:no} : {id:'?'};
    }
    return {terms:s.split(/\s+/)};
  }
  function matches(rule, id, aliases, text) {
    return rule.id ? id===rule.id || aliases.includes(rule.id) : rule.terms.every(s=>text.includes(s));
  }
  function fromUrl(value) {
    // Old ?q=176 links used permanent IDs, before display numbering existed.
    return /^f?\d+$/i.test(value.trim()) ? 'id:'+value.trim() : value;
  }
  function forUrl(value, positions) {
    const q=compile(value,positions);
    return q.id && q.id!=='?' ? 'id:'+q.id : value.trim();
  }
  return {clean,compile,matches,fromUrl,forUrl};
})();

(() => {
  'use strict';
  const by=id=>document.getElementById(id), C=CatalogSearch;
  const list=by('papers'), area=by('area'), search=by('q'), order=by('sort'), lean=by('lean');
  const sections=[...document.querySelectorAll('nav a')];
  const zh=document.documentElement.lang.startsWith('zh');
  const data=[...list.children].map((it,i)=>{
    const d=it.dataset;
    return {it,i,id:d.key,no:d.display,aliases:d.former.split(' ').filter(Boolean),
      topic:d.topic,lean:d.lean==='1',updated:d.rev,
      title:C.clean((it.querySelector('.original')||it.querySelector('h2')).textContent),
      text:C.clean(it.textContent+' '+d.x+' '+it.querySelector('h2 a').getAttribute('href'))};
  });
  const positions=new Map(data.map(d=>[d.no,d.id]));
  const index=k=>k[0]==='F'?data.length+Number(k.slice(1)):Number(k);
  const sorts={date:(a,b)=>a.i-b.i,number:(a,b)=>index(a.no)-index(b.no),
    title:(a,b)=>a.title.localeCompare(b.title,'en'),
    revision:(a,b)=>b.updated.localeCompare(a.updated)||a.i-b.i};
  let sorted='date';
  function render(store=true) {
    const str=search.value.trim(), subject=area.value, rule=C.compile(str,positions);
    let n=0;
    for(const p of data){
      p.it.hidden=!C.matches(rule,p.id,p.aliases,p.text)||
        (subject!=='all'&&subject!==p.topic)||(lean.checked&&!p.lean);
      if(!p.it.hidden)n++;
    }
    if(sorted!==order.value) {
      const fragment=document.createDocumentFragment();
      for(const p of [...data].sort(sorts[order.value]))fragment.appendChild(p.it);
      list.appendChild(fragment); sorted=order.value;
    }
    for(const a of sections) {
      if(a.dataset.topicid===subject)a.setAttribute('aria-current','true');
      else a.removeAttribute('aria-current');
    }
    by('result').textContent=zh?n+' 篇':n+(n===1?' preprint':' preprints');
    by('reset').hidden=!str&&!lean.checked&&subject==='all';
    by('none').hidden=!!n;
    const params=new URLSearchParams();
    if(str)params.set('q',C.forUrl(str,positions));
    if(subject!=='all')params.set('subject',subject);
    if(lean.checked)params.set('lean','1');
    if(order.value!=='date')params.set('sort',order.value);
    const qs=params.toString()?'?'+params.toString():'';
    if(store && location.protocol!=='file:')history.replaceState(null,'',location.pathname+qs);
    const alt=location.protocol==='file:'?(zh?'../index.html':'./zh/index.html'):(zh?'../':'./zh/');
    by('lang').setAttribute('href',alt+qs+(store?'':location.hash));
  }
  function reset(){search.value='';area.value='all';lean.checked=false;}
  function follow(){
    const ref=by(location.hash.slice(1));
    if(ref&&/^pF?\d+$/.test(ref.id)){
      const owner=ref.closest('li');
      if(owner&&owner.hidden){reset();render(false);}
      ref.scrollIntoView({block:'center'});
    }
  }
  function load(){
    const p=new URLSearchParams(location.search);
    search.value=C.fromUrl(p.get('q')||'');
    order.value=Object.hasOwn(sorts,p.get('sort'))?p.get('sort'):'date';
    area.value=sections.some(a=>a.dataset.topicid===p.get('subject'))?p.get('subject'):'all';
    lean.checked=p.get('lean')==='1';
    render(false);follow();
  }
  search.addEventListener('input',()=>render());
  for(const s of [area,order,lean])s.addEventListener('change',()=>render());
  for(const a of sections)a.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();area.value=a.dataset.topicid;
    const f=document.querySelector('.filters');
    const top=f.getBoundingClientRect().top;
    render(); if(top<0)f.scrollIntoView();
  });
  by('reset').addEventListener('click',()=>{reset();render();search.focus();});
  window.addEventListener('popstate',load);
  window.addEventListener('hashchange',()=>{render(false);follow();});
  load();
})();

