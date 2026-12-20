(() => {
  'use strict';
  const by = s => document.getElementById(s);
  const list = by('papers'), area = by('area'), search = by('q'), order = by('sort'), lean = by('lean');
  const sections = [...document.querySelectorAll('nav a')];
  const zh = document.documentElement.lang.startsWith('zh');
  const clean = s => s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[‐‑‒–—−]/g,'-');
  const data = [...list.children].map((it,i) => {
    const d=it.dataset;
    return {it,i,key:d.key,area:d.topic,lean:d.lean==='1',date:d.date,updated:d.rev,
      title:clean((it.querySelector('.original')||it.querySelector('h2')).textContent),
      text:clean(it.textContent+' '+d.x+' '+it.querySelector('h2 a').getAttribute('href'))};
  });
  const index=k=>k[0]==='F'?1e5+Number(k.slice(1)):Number(k);
  const sorts={
    date:(a,b)=>a.i-b.i,
    number:(a,b)=>index(a.key)-index(b.key),
    title:(a,b)=>a.title.localeCompare(b.title,'en'),
    revision:(a,b)=>b.updated.localeCompare(a.updated)||a.i-b.i
  };
  let sorted='date';
  function render(store=true) {
    const str=clean(search.value.trim()), subject=area.value;
    const terms=str.split(/\s+/);
    const direct=str.match(/^#?(f?\d+)$/);
    const key=direct?direct[1].toUpperCase():'';
    let n=0;
    for (const p of data){
      const match=key?p.key===key:terms.every(s=>p.text.includes(s));
      p.it.hidden=!match||(subject!=='all'&&subject!==p.area)||(lean.checked&&!p.lean);
      if(!p.it.hidden)n++;
    }
    if(sorted!==order.value) {
      const fragment=document.createDocumentFragment();
      for(const p of [...data].sort(sorts[order.value]))fragment.appendChild(p.it);
      list.appendChild(fragment);
      sorted=order.value;
    }
    for(const a of sections) {
      if(a.dataset.topicid===subject)a.setAttribute('aria-current','true');
      else a.removeAttribute('aria-current');
    }
    by('result').textContent=zh?n+' 篇':n+(n===1?' preprint':' preprints');
    by('reset').hidden=!str&&!lean.checked&&subject==='all';
    by('none').hidden=!!n;
    const params=new URLSearchParams();
    if(str)params.set('q',search.value.trim());
    if(subject!=='all')params.set('subject',subject);
    if(lean.checked)params.set('lean','1');
    if(order.value!=='date')params.set('sort',order.value);
    const qs=params.toString()?'?'+params.toString():'';
    if(store&&location.protocol!=='file:')history.replaceState(null,'',location.pathname+qs);
    by('lang').setAttribute('href',(zh?'../':'./zh/')+qs+location.hash);
  }
  function load(){
    const p=new URLSearchParams(location.search);
    search.value=p.get('q')||'';
    order.value=Object.hasOwn(sorts,p.get('sort'))?p.get('sort'):'date';
    area.value=sections.some(a=>a.dataset.topicid===p.get('subject'))?p.get('subject'):'all';
    lean.checked=p.get('lean')==='1';
    render(false);
    const ref=by(location.hash.slice(1));
    if(ref&&ref.parentNode===list&&!ref.hidden)ref.scrollIntoView();
  }
  search.addEventListener('input',()=>render());
  for(const s of [area,order,lean])s.addEventListener('change',()=>render());
  for(const a of sections)a.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();area.value=a.dataset.topicid;
    const top=document.querySelector('.filters').getBoundingClientRect().top;
    render();
    if(top<0)document.querySelector('.filters').scrollIntoView();
  });
  by('reset').addEventListener('click',()=>{search.value='';area.value='all';lean.checked=false;render();search.focus();});
  window.addEventListener('popstate',load);
  window.addEventListener('hashchange',()=>render(false));
  load();
})();