/* Interactive proposal detail navigator */
(() => {
  const dialog=document.querySelector('#detailDialog'), content=document.querySelector('#detailContent'), crumbs=document.querySelector('#detailCrumbs');
  if (!dialog) return;
  let stack=[], opener=null;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const add=(selector,keys)=>document.querySelectorAll(selector).forEach((el,i)=>{
    const key=typeof keys==='function'?keys(el,i):keys[i]; if(!key)return;
    el.dataset.detail=key; el.classList.add('clickable');
    if(el.tagName!=='BUTTON'){el.tabIndex=0;el.setAttribute('role','button');}
    el.setAttribute('aria-label','مشاهده جزئیات '+(el.querySelector('h3,h4,b')?.textContent||''));
    if(!el.querySelector('.detail-hint')) el.insertAdjacentHTML('beforeend','<span class="detail-hint">مشاهده جزئیات ←</span>');
  });
  add('#architecture .layer',el=>'arch-'+el.dataset.layer);
  add('#domains .domain',(_,i)=>'dom-'+(i+1));
  add('#domains .next-steps',['dom-next']);
  add('#process .proc-steps > li',(_,i)=>'proc-'+(i+1));
  add('#process .rule',(_,i)=>'rule-'+(i+1));
  add('#usecases .uc',(_,i)=>'uc-'+(i+1));
  add('#modeling .cycle-nodes > li',(_,i)=>'mod-'+(i+1));
  add('#modeling .cycle-notes .note',['ai-3','ai-4','mod-4']);
  add('#assistant .side-card',['asst-1']);
  add('#assistant .principle-quote',['asst-4']);
  add('#security .s-card',(_,i)=>'sec-'+(i+1));
  add('#roadmap .rm',(_,i)=>'ph-'+(i+1));
  add('#roadmap .prereq',['rm-prereq']);
  add('#deliverables .del',(_,i)=>'del-'+(i+1));
  add('#decisions .dec',(_,i)=>'dec-'+(i+1));
  // Tabs remain tabs; explicit buttons open details of the active selection.
  const pk=document.querySelector('#passport'); if(pk) pk.insertAdjacentHTML('beforeend','<button type="button" class="detail-button" id="kpDetail">جزئیات شاخص انتخاب‌شده ←</button>');
  const ld=document.querySelector('#ladderDetail'); if(ld) ld.insertAdjacentHTML('beforeend','<button type="button" class="detail-button" id="aiDetail">جزئیات سطح انتخاب‌شده ←</button>');
  document.querySelector('#kpDetail')?.addEventListener('click',e=>{const i=[...document.querySelectorAll('.kpi-chip')].findIndex(x=>x.classList.contains('active'));openKey('kpi-'+Math.max(i,0),e.currentTarget)});
  document.querySelector('#aiDetail')?.addEventListener('click',e=>{const i=[...document.querySelectorAll('.lst')].findIndex(x=>x.classList.contains('active'));openKey('ai-'+(Math.max(i,0)+1),e.currentTarget)});

  const extra={
    'dom-next':['توسعه در مراحل بعدی','ثبت و پایش خدمات ۶۱ دپارتمان؛ نگهداری تجهیزات و تأسیسات؛ مصرف انرژی و داده تصویری محدود، پس از تصویب اولویت و آمادگی داده.'],
    'proc-1':['پذیرش بیمار','ثبت شناسه پرونده، نوع پوشش و خدمت؛ بررسی کامل بودن اطلاعات بر مبنای ضوابط بیمه‌گر.'],
    'proc-2':['ثبت خدمت','ثبت کد و تعرفه خدمت و مستندات؛ تطبیق کدها با تعهدات و قواعد مصوب بیمه.'],
    'proc-3':['کنترل پرونده','اجرای قواعد کامل‌بودن و سازگاری؛ ارجاع مغایرت به مسئول مجاز و ثبت نتیجه اصلاح.'],
    'proc-4':['ارسال به بیمه','ثبت زمان و وضعیت ارسال، پایش پرونده‌های معوق و پیگیری بر اساس SLA مورد توافق.'],
    'proc-5':['کسورات بیمه','ثبت مبلغ و کد علت؛ تحلیل تفکیکی بیمه، واحد و خدمت و ارجاع موارد برای رسیدگی.'],
    'proc-6':['وصول مطالبات','تطبیق پرداخت با پرونده و مبلغ ارسالی، محاسبه مانده و پیگیری اختلاف توسط واحد مالی.'],
    'rule-1':['اعتبارسنجی پرونده','تعریف قواعد با واحد بیمه، بررسی نمونه پرونده و کنترل خطاهای قابل اصلاح پیش از ارسال.'],
    'rule-2':['هشدار تأخیر','تعریف مبدأ و آستانه SLA، تولید هشدار قابل رهگیری و ارجاع به مسئول مربوط.'],
    'rule-3':['تحلیل علل کسورات','طبقه‌بندی علل و تحلیل روند بر حسب بیمه، خدمت و واحد؛ بازبینی نمونه‌ها با کارشناسان.'],
    'rule-4':['پیش‌بینی وصول','بررسی کفایت تاریخچه، ساخت مدل و آزمون خارج از نمونه؛ استفاده صرفاً پس از اعتبارسنجی و زیر نظر مالی.'],
    'uc-1':['منابع انسانی و پوشش شیفت','تطبیق برنامه شیفت با حضور ثبت‌شده و نیاز مصوب هر واحد؛ کشف کسری و ارجاع به مدیر مجاز، بدون تصمیم خودکار درباره کارکنان.'],
    'uc-2':['داروخانه و زنجیره تأمین','یکسان‌سازی اقلام، پایش موجودی و انقضا، بررسی نقطه سفارش و هشدار به مسئول؛ خرید فقط با تأیید انسانی.'],
    'rm-prereq':['پیش‌نیازهای کشف','دسترسی مصوب به سامانه‌ها، مالکان داده، نمونه‌های واقعی، مستندات، ضوابط امنیت و نمایندگان حوزه برای راستی‌آزمایی فرض‌ها.'],
    'del-1':['مستندات و طراحی','تحویل فهرست سامانه‌ها، جریان داده، فرهنگ داده، شناسنامه شاخص‌ها، معماری و مدل امنیتی و نقشه راه مصوب.'],
    'del-2':['محصول نرم‌افزاری','تحویل داشبوردها، موتور KPI و هشدار، کارتابل‌ها، اتصالات و گزارش‌های قابل ردیابی طبق محدوده هر فاز.'],
    'del-3':['معیارهای پذیرش','توافق بر داده نمونه و مقادیر مرجع، آزمون کیفیت و تازگی داده، امنیت، ردیابی و تأیید کاربران کلیدی.'],
    'dec-1':['حامی اجرایی','تعیین حامی و اعضای کمیته راهبری، اختیارات و زمان‌بندی تصمیم‌گیری و سازوکار رفع موانع.'],
    'dec-2':['مالکان حوزه','معرفی نمایندگان پاسخ‌گو از منابع انسانی، بیمه، دارو و تأمین، فناوری اطلاعات و مالی برای تصمیم‌گیری و اعتبارسنجی.'],
    'dec-3':['دسترسی کنترل‌شده','توافق بر مجوز دسترسی حداقلی، محیط امن، نمونه داده و روش تعامل با پیمانکاران سامانه‌های مبدأ.'],
    'dec-4':['اولویت MVP','انتخاب حوزه‌های پایلوت بر اساس ارزش، امکان اتصال و کیفیت داده؛ بازبینی اولویت‌ها پس از شناخت.'],
    'dec-5':['شاخص‌های موفقیت','تصویب تعریف، منبع، مالک، تناوب، خط مبنا و معیار پذیرش هر شاخص پیش از استفاده برای ارزیابی.']
  };
  Object.entries(extra).forEach(([key,[title,intro]])=>{DETAILS[key]={kicker:'برنامه اجرا · جزئیات',title,intro,groups:[{title:'گام‌های اجرایی و کنترل',items:[
    {t:'شناخت و توافق',d:intro+' مالک، محدوده و پیش‌نیازها با نماینده بیمارستان مشخص می‌شوند.'},
    {t:'طراحی و اجرا',d:'جریان کار، داده‌های ورودی و خروجی و نقش‌های مجاز مستند می‌شوند؛ سپس پیاده‌سازی و آزمون با نمونه مورد تأیید انجام می‌گیرد.'},
    {t:'اعتبارسنجی و تحویل',d:'نتیجه با مسئول حوزه مرور و با معیار پذیرش توافق‌شده مقایسه می‌شود؛ مغایرت‌ها ثبت و پس از رفع، صورت‌جلسه تحویل تهیه می‌شود.'}
  ]}]};});
  const phaseLinks={'ph-1':[['ph-1a','زیرسیستم ۱ · شناخت و اتصال اولیه'],['ph-1b','زیرسیستم ۲ · MVP مدیریتی']]};
  function openKey(key,element){if(!DETAILS[key])return;opener=element||document.activeElement; stack=[{type:'detail',key,title:DETAILS[key].title}]; render(); if(!dialog.open)dialog.showModal(); document.querySelector('#detailClose').focus();}
  function render(){
    const entry=stack[stack.length-1]; crumbs.innerHTML=stack.map((s,i)=>`<button type="button" data-crumb="${i}">${esc(s.title)}</button>`).join('<span> / </span>');
    if(entry.type==='item'){
      const it=entry.item, parent=entry.parent;
      content.innerHTML=`<span class="detail-kicker">ریزفعالیت · ${esc(parent)}</span><h2 id="detailTitle">${esc(it.t)}</h2><p class="detail-intro">${esc(it.d)}</p><h3>مسیر انجام و کنترل</h3><div class="detail-tasks"><div><b>۱ · آماده‌سازی</b><p>تعیین مسئول، محدوده، داده‌های لازم و پیش‌نیازهای این فعالیت با نماینده حوزه.</p></div><div><b>۲ · اجرا و مستندسازی</b><p>انجام فعالیت شرح‌داده‌شده، ثبت فرض‌ها و نتایج و بررسی موارد استثنا با مسئول مرتبط.</p></div><div><b>۳ · آزمون و پذیرش</b><p>ارزیابی نتیجه با نمونه و معیار توافق‌شده، ثبت مغایرت و تأیید تحویل توسط مسئول مجاز.</p></div></div>${it.tags?.length?'<p class="detail-tags">'+it.tags.map(t=>`<span>${esc(t)}</span>`).join('')+'</p>':''}<p class="detail-footnote">جزئیات عملیاتی و معیار پذیرش پس از شناخت و توافق کارگروه مشترک نهایی می‌شود.</p>`;
    } else {
      const d=DETAILS[entry.key]; let meta=(d.meta||[]).map(m=>`<div><small>${esc(m[0])}</small><b>${esc(m[1])}</b></div>`).join('');
      let links=(phaseLinks[entry.key]||[]).map(([k,t])=>`<button class="detail-sub" data-open="${k}">${esc(t)} ←</button>`).join('');
      let groups=(d.groups||[]).map((g,gi)=>`<section class="detail-group"><h3>${esc(g.title)}</h3><div class="detail-items">${(g.items||[]).map((it,ii)=>`<button type="button" class="detail-item" data-group="${gi}" data-item="${ii}"><span><b>${esc(it.t)}</b><small>${esc(it.d)}</small></span><span class="detail-arrow">←</span></button>`).join('')}</div></section>`).join('');
      content.innerHTML=`<span class="detail-kicker">${esc(d.kicker||'جزئیات')}</span><h2 id="detailTitle">${esc(d.title)}</h2>${d.en?`<span class="detail-en">${esc(d.en)}</span>`:''}<p class="detail-intro">${esc(d.intro||'')}</p>${meta?`<div class="detail-meta">${meta}</div>`:''}${links?`<div class="detail-sublinks">${links}</div>`:''}${groups}<p class="detail-footnote">برای مشاهده ریزفعالیت، هر مورد را انتخاب کنید.</p>`;
    }
    dialog.querySelector('.detail-shell').scrollTop=0;
  }
  document.addEventListener('proposal:open-detail', e => {
    const {key, groupIndex, itemIndex, opener: source} = e.detail || {};
    if (!DETAILS[key]) return;
    openKey(key, source);
    if (Number.isInteger(groupIndex) && Number.isInteger(itemIndex)) {
      const group = DETAILS[key].groups?.[groupIndex], item = group?.items?.[itemIndex];
      if (item) { stack.push({type:'item', item, parent:group.title, title:item.t}); render(); }
    }
  });
  document.addEventListener('click',e=>{const el=e.target.closest('[data-detail]');if(!el||dialog.contains(el)||e.target.closest('a,button') && e.target.closest('a,button')!==el)return;openKey(el.dataset.detail,el);});
  document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-detail]:not(button)')){e.preventDefault();openKey(e.target.dataset.detail,e.target);}});
  content.addEventListener('click',e=>{const link=e.target.closest('[data-open]');if(link){const key=link.dataset.open;stack.push({type:'detail',key,title:DETAILS[key].title});render();return;}
    const item=e.target.closest('[data-group]');if(item){const current=stack[stack.length-1], group=DETAILS[current.key].groups[+item.dataset.group], it=group.items[+item.dataset.item];stack.push({type:'item',item:it,parent:group.title,title:it.t});render();}});
  crumbs.addEventListener('click',e=>{const b=e.target.closest('[data-crumb]');if(b){stack=stack.slice(0,+b.dataset.crumb+1);render();}});
  document.querySelector('#detailClose').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.addEventListener('close',()=>opener?.focus());
})();
