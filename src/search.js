/* Search is entirely local: page copy + all structured detail layers. */
(() => {
  const dlg=document.querySelector('#searchDialog'), input=document.querySelector('#searchInput'), list=document.querySelector('#searchResults'), count=document.querySelector('#searchCount'), trigger=document.querySelector('#searchOpen');
  if(!dlg || !trigger)return;
  let index=[],results=[],selected=0,openingDetail=false;
  const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const normalize=s=>String(s??'').toLowerCase().normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[\u064b-\u065f\u0670\u0640\u200c\u200d]/g,'').replace(/[٬,٫]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
  const text=e=>(e?.textContent||'').replace(/\s+/g,' ').trim();
  const add=e=>{e.title=(e.title||'').trim();e.desc=(e.desc||'').trim();e.hay=normalize([e.title,e.desc,e.keywords||''].join(' '));if(e.hay)index.push(e);};
  const sections=[...document.querySelectorAll('main section[id]')];
  const sectionTitle=s=>text(s.querySelector('.sec-head h2, h1, h2'))||s.id;
  function buildIndex(){
    index=[];
    sections.forEach(section=>{
      const title=sectionTitle(section), full=text(section);
      add({type:'section',title,desc:text(section.querySelector('.sec-head p,.hero-sub'))||full.slice(0,180),keywords:full,node:section,where:'بخش سایت'});
      section.querySelectorAll('h3,h4,h5,p,li,.pf,.phase-numbers,.budget-summary, .chat-input').forEach(node=>{
        const value=text(node);if(value.length<8||value.length>900)return;
        const h=node.matches('h3,h4,h5')?value:text(node.closest('article,.phase,.risk-card,.note,.del,.s-card,.rule,.uc,.layer')?.querySelector('h3,h4,h5,b'))||title;
        add({type:'node',title:h,desc:value,keywords:title,node,where:title});
      });
    });
    Object.entries(DETAILS).forEach(([key,d])=>{
      const meta=(d.meta||[]).flat().join(' '), full=(d.groups||[]).flatMap(g=>[g.title,...(g.items||[]).flatMap(it=>[it.t,it.d,...(it.tags||[])])]).join(' ');
      add({type:'detail',key,title:d.title,desc:d.intro||'',keywords:[d.en,d.kicker,meta,full].join(' '),where:d.kicker||'جزئیات'});
      (d.groups||[]).forEach((g,gi)=>(g.items||[]).forEach((item,ii)=>add({type:'detail',key,gi,ii,title:item.t,desc:item.d||'',keywords:[d.title,d.en,d.kicker,g.title,...(item.tags||[])].join(' '),where:d.title+' · '+g.title})));
    });
    (window.__proposalKpis||[]).forEach((k,i)=>add({type:'kpi',key:'kpi-'+i,title:k.name,desc:k.goal,keywords:Object.values(k).join(' '),where:'شناسنامه شاخص'}));
    (window.__proposalLevels||[]).forEach((v,i)=>add({type:'level',key:'ai-'+(i+1),title:v[1],desc:v[2],keywords:v.join(' '),where:'سطوح هوش مصنوعی'}));
  }
  function render(){
    const query=normalize(input.value), words=query.split(' ').filter(Boolean);
    if(!query){results=sections.map(node=>({type:'section',title:sectionTitle(node),desc:text(node.querySelector('.sec-head p,.hero-sub')),where:'رفتن به بخش',node}));count.textContent='برای شروع، عبارتی بنویسید یا یکی از بخش‌ها را انتخاب کنید';}
    else {
      const ranked=[];index.forEach((e,order)=>{if(!words.every(w=>e.hay.includes(w)))return;const t=normalize(e.title),d=normalize(e.desc);let score=(t.includes(query)?100:0)+(d.includes(query)?35:0)+(e.hay.includes(query)?10:0)+words.reduce((n,w)=>n+(t.includes(w)?15:0)+(d.includes(w)?4:0),0)+(e.type==='detail'&&e.gi!==undefined?8:0);ranked.push({e,score,order});});
      ranked.sort((a,b)=>b.score-a.score||a.order-b.order);results=ranked.map(x=>x.e);count.textContent=results.length?`${results.length.toLocaleString('fa-IR')} نتیجه${results.length>50?' · نمایش ۵۰ مورد نخست':''}`:'نتیجه‌ای پیدا نشد؛ با واژه کوتاه‌تر یا عبارت دیگری جست‌وجو کنید.';
    }
    selected=0;
    list.innerHTML=results.slice(0,50).map((e,i)=>`<button type="button" class="search-result${i===0?' is-current':''}" data-result="${i}"><span class="search-result-icon">${e.type==='detail'?'↗':'⌕'}</span><span class="search-result-copy"><small>${escapeHTML(e.where)}</small><b>${escapeHTML(e.title)}</b>${e.desc?`<span>${escapeHTML(e.desc.slice(0,200))}</span>`:''}</span><span class="search-arrow">←</span></button>`).join('') || '<div class="search-empty">واژه‌های فارسی و انگلیسی، نام شاخص، فاز، مبلغ یا فعالیت را امتحان کنید.</div>';
  }
  function activate(i){
    const e=results[i];if(!e)return;let target=e.node;
    if(e.type==='kpi')document.querySelectorAll('.kpi-chip')[Number(e.key.split('-')[1])]?.click();
    if(e.type==='level')document.querySelectorAll('.lst')[Number(e.key.split('-')[1])-1]?.click();
    if(e.type==='detail'||e.type==='kpi'||e.type==='level'){
      openingDetail=true;dlg.close();document.dispatchEvent(new CustomEvent('proposal:open-detail',{detail:{key:e.key,groupIndex:e.gi,itemIndex:e.ii,opener:trigger}}));return;
    }
    const panel=target?.closest('.tab-panel');if(panel){document.querySelector(`.tab-btn[data-tab="${CSS.escape(panel.id)}"]`)?.click();}
    const detailNode=target?.closest('[data-detail]');
    if(detailNode && DETAILS[detailNode.dataset.detail]){openingDetail=true;dlg.close();document.dispatchEvent(new CustomEvent('proposal:open-detail',{detail:{key:detailNode.dataset.detail,opener:trigger}}));return;}
    dlg.close(); if(target){target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});target.classList.add('search-target');setTimeout(()=>target.classList.remove('search-target'),2200);}
  }
  function open(){if(dlg.open)return;if(document.querySelector('dialog[open]'))return;openingDetail=false;buildIndex();input.value='';render();dlg.showModal();input.focus();}
  trigger.addEventListener('click',open);document.querySelector('#searchClose').addEventListener('click',()=>dlg.close());
  input.addEventListener('input',render);
  dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();const b=e.target.closest('[data-result]');if(b)activate(+b.dataset.result);});
  dlg.addEventListener('close',()=>{if(!openingDetail)trigger.focus();openingDetail=false;});
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open();return;}if(!dlg.open)return;
    if(e.key==='Escape'){e.preventDefault();dlg.close();return;}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();let n=Math.min(results.length,50);if(!n)return;selected=(selected+(e.key==='ArrowDown'?1:-1)+n)%n;list.querySelectorAll('.search-result').forEach((x,i)=>x.classList.toggle('is-current',i===selected));list.children[selected]?.scrollIntoView({block:'nearest'});}
    if(e.key==='Enter' && document.activeElement===input){e.preventDefault();activate(selected);}
  });
})();
