const CatalogSearch=(()=>{
  const clean=s=>String(s).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/[‐‑‒–—−]/g,'-').trim();
  function compile(raw){
    const s=clean(raw).replace(/^金融\s*(\d+)$/,'f$1').replace(/^第\s*(\d+)\s*篇$/,'$1');
    const m=s.match(/^(?:#p?|p|no\.?\s*|序号\s*)?(f?[1-9]\d*)$/);
    return m?{id:m[1].toUpperCase()}:{terms:s.split(/\s+/)};
  }
  function matches(rule,no,text) {
    return rule.id?no===rule.id:rule.terms.every(t=>text.includes(t));
  }
  return {clean,compile,matches};
})();

(() => {
  'use strict';
  const by=id=>document.getElementById(id), C=CatalogSearch;
  const list=by('papers'), area=by('area'), search=by('q'), order=by('sort'), lean=by('lean');
  const sections=[...document.querySelectorAll('nav a')];
  const zh=document.documentElement.lang.startsWith('zh');
  const data=[...list.children].map((it,i)=>{
    const d=it.dataset;
    return {it,i,id:d.key,no:d.display,
      topic:d.topic,lean:d.lean==='1',updated:d.rev,
      title:C.clean((it.querySelector('.original')||it.querySelector('h2')).textContent),
      text:C.clean(it.textContent+' '+d.x+' '+it.querySelector('h2 a').getAttribute('href'))};
  });
  const index=k=>k[0]==='F'?data.length+Number(k.slice(1)):Number(k);
  const sorts={date:(a,b)=>a.i-b.i,number:(a,b)=>index(a.no)-index(b.no),
    title:(a,b)=>a.title.localeCompare(b.title,'en'),
    revision:(a,b)=>b.updated.localeCompare(a.updated)||a.i-b.i};
  let sorted='date';
  function render(store=true) {
    const str=search.value.trim(), subject=area.value, rule=C.compile(str);
    let n=0;
    for(const p of data){
      p.it.hidden=!C.matches(rule,p.id,p.text)||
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
    if(str)params.set('q',str);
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
      (owner||ref).scrollIntoView({block:'center'});
    }
  }
  function load(){
    const p=new URLSearchParams(location.search);
    search.value=p.get('q')||'';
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

