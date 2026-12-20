// V24.5 - render fresh, attributed Google reviews; no review persistence or client API key.
(() => {
  'use strict';
  const section = document.querySelector('[data-google-reviews]');
  if (!section) return;
  const ENDPOINT = 'https://peoocgmxlgllcpdvguhg.supabase.co/functions/v1/google-reviews';
  const PLACE = 'ChIJgSjuRLbdQIYRRSq-Nmj7nik';
  const status = section.querySelector('[data-ygr-status]');
  const trigger = section.querySelector('[data-ygr-load]');
  const aggregate = section.querySelector('[data-ygr-rating]');
  const filter = section.querySelector('[data-ygr-filter]');
  const grid = section.querySelector('[data-ygr-grid]');
  const providers = section.querySelector('[data-ygr-providers]');
  const all = section.querySelector('[data-ygr-all]');
  if (!status || !trigger || !aggregate || !filter || !grid || !providers || !all) return;
  let attempted = false;
  let observer;

  function make(tag,text,className) {
    const e=document.createElement(tag);
    if (typeof text==='string') e.textContent=text;
    if(className)e.className=className;
    return e;
  }
  function url(value, kind) {
    if(typeof value!=='string'||value.length>4096)return null;
    try {
      const u=new URL(value);
      if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
      const host=u.hostname.toLowerCase();
      const maps=host==='google.com'||host.endsWith('.google.com')||host==='maps.app.goo.gl'||host==='goo.gl'||host==='g.page';
      const photo=host==='googleusercontent.com'||host.endsWith('.googleusercontent.com')||host==='ggpht.com'||host.endsWith('.ggpht.com');
      if(kind==='maps'&&!maps)return null;
      if(kind==='photo'&&!photo)return null;
      return u.href;
    }catch(_){return null;}
  }
  function link(text, href, className) {
    const a=make('a',text,className); a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.referrerPolicy='no-referrer';return a;
  }
  function hideOrShow(node,show){node.hidden=!show;}
  function safeText(v){return typeof v==='string'&&v.trim()?v:null;}
  function formatRating(n){return typeof n==='number'&&Number.isFinite(n)&&n>=1&&n<=5?n.toFixed(1):null;}
  function render(data) {
    // Fail closed on wrong location or incompatible responses.
    if(!data||data.ok!==true||data.source!=='Google Maps'||data.place_id!==PLACE||!Array.isArray(data.featured_reviews))throw new Error('invalid response');
    const allUrl=url(data.all_reviews_url,'maps');
    if(allUrl)all.href=allUrl;
    const rating=formatRating(data.rating);
    const count=Number.isSafeInteger(data.total_reviews)&&data.total_reviews>=0?data.total_reviews:null;
    const ratingNodes=[];
    if(rating){
      const stars=make('span','★','ygr-star');
      stars.setAttribute('aria-hidden','true');
      ratingNodes.push(stars,make('strong',rating+' / 5','ygr-rating-value'));
    }
    if(count!==null)ratingNodes.push(make('span',count.toLocaleString('en-US')+' Google rating'+(count===1?'':'s'),'ygr-count'));
    aggregate.replaceChildren(...ratingNodes);hideOrShow(aggregate,ratingNodes.length>0);
    const cards=[];
    for(const r of data.featured_reviews.slice(0,5)){
      if(!r||r.rating!==5)continue;
      const content=safeText(r.text),name=safeText(r.reviewer_name),source=url(r.review_url,'maps');
      if(!content||!name||!source)continue;
      const card=make('article',null,'ygr-card');
      const author=make('div',null,'ygr-author');
      const profile=url(r.reviewer_url,'maps');
      const photo=url(r.reviewer_photo_url,'photo');
      const who=profile?link(name,profile,'ygr-name'):make('span',name,'ygr-name');
      if(photo){
        const img=make('img',null,'ygr-avatar');
        img.src=photo;img.alt='';img.width=42;img.height=42;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
        img.addEventListener('error',()=>img.remove(),{once:true});
        author.append(img);
      }
      const details=make('div',null,'ygr-author-details');details.append(who);
      if(safeText(r.published_description))details.append(make('span',r.published_description,'ygr-date'));
      else if(safeText(r.published_at)){const d=new Date(r.published_at);if(Number.isFinite(d.getTime()))details.append(make('time',d.toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}),'ygr-date'));}
      author.append(details);
      const five=make('div','★★★★★','ygr-stars');five.setAttribute('role','img');five.setAttribute('aria-label','5 out of 5 stars');
      const quote=make('p',content,'ygr-quote');
      if(typeof r.language_code==='string'&&/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/.test(r.language_code))quote.lang=r.language_code;
      const links=make('div',null,'ygr-card-links');links.append(link('Read original on Google Maps',source));
      const report=url(r.report_url,'maps');if(report)links.append(link('Report review',report));
      card.append(author,five,quote);
      if(r.text_is_original!==true)card.append(make('p','Text supplied by Google; a translation may be shown.','ygr-note'));
      card.append(links);cards.push(card);
    }
    grid.replaceChildren(...cards);hideOrShow(filter,cards.length>0);
    const values=[];
    for(const a of Array.isArray(data.attributions)?data.attributions:[]){
      const name=safeText(a?.provider);
      if(!name)continue;
      const href=url(a.provider_url,'provider');
      values.push(href?link(name,href):make('span',name));
    }
    providers.replaceChildren();
    if(values.length){providers.append(make('span','Data providers: '));values.forEach((v,i)=>{if(i)providers.append(document.createTextNode(' · '));providers.append(v);});}
    hideOrShow(providers,values.length>0);
    status.textContent=cards.length?'': 'No featured five-star written reviews are available in the current Google selection. View all reviews on Google Maps.';
    hideOrShow(status,cards.length===0);
  }
  async function load() {
    if(attempted)return;
    attempted=true;observer?.disconnect();
    trigger.hidden=true;
    status.hidden=false;status.textContent='Loading Google reviews…';
    section.setAttribute('aria-busy','true');
    try {
      // An explicit display action, no search terms, identifiers, cookies, keys or request body.
      const response=await fetch(ENDPOINT,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
      if(!response.ok)throw new Error('unavailable');
      render(await response.json());
    }catch(_){
      // No retries, caching or hard-coded review/rating fallback.
      aggregate.replaceChildren();aggregate.hidden=true;filter.hidden=true;grid.replaceChildren();providers.replaceChildren();providers.hidden=true;
      status.hidden=false;status.textContent='Live Google reviews are temporarily unavailable. You can still read them on Google Maps.';
    }finally{
      section.setAttribute('aria-busy','false');
    }
  }
  trigger.hidden=false;
  trigger.addEventListener('click',load,{once:true});
  // On home, load when the review section actually enters the viewport, not on page load.
  // Review page remains on demand to avoid a second request during the same visit.
  if(section.dataset.googleReviews==='auto'&&'IntersectionObserver' in window){
    observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))load();},{threshold:0.1});
    observer.observe(section);
  }
})();
