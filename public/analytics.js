/* Yummy V28: consent-first GA4 measurement; bounded AI referral signals. No Tag Manager container. */
(() => {
  'use strict';
  const ID = 'G-1ZDF7LHH1J';
  const KEY = 'yummy_analytics_preference_v1';
  const DISABLE = 'ga-disable-' + ID;
  const DOMAIN = 'https://yummyphothai.com';
  const TOAST_PATH = '/online/yummy-pho-thai-bistro-bellaire';
  const REVIEW_PATH = '/r/CUUqvjZo-54pEBM/review';
  const permitted = new Set(['/', '/menu', '/order', '/about', '/catering', '/franchise', '/gift-cards', '/rewards', '/review', '/faq',
    '/dish-yummy-pho','/dish-pad-thai','/dish-bun-rieu','/dish-green-curry','/dish-bo-ne','/dish-crying-tiger','/dish-bo-kho','/dish-bun-bo-hue']);
  const dishNames = new Map([['Yummy Pho','yummy-pho'],['Yummy Pho Special','yummy-pho'],['Pad Thai','pad-thai'],['Bún Riêu','bun-rieu'],['Green Curry','green-curry'],['Bò Né','bo-ne'],['Crying Tiger','crying-tiger'],['Bò Kho','bo-kho'],['Bún Bò Huế','bun-bo-hue']]);
  function normalizePath(path) {
    if (path === '/index.html' || path === '/index') return '/';
    return path.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  }
  const canonical = document.querySelector('link[rel="canonical"]');
  const currentPath = normalizePath(location.pathname);
  if (!canonical || !permitted.has(currentPath) || canonical.href !== DOMAIN + currentPath) return;

  // No tag on auth callbacks or unrecognized URL inputs (including arbitrary menu searches).
  const publicAnchors = new Set(['','#visit','#specials','#ordering','#featured','#vip','#insurance','#reviews','#google-review','#menu']);
  // Fixed labels only; match exact known AI platform hosts.
  const aiHosts = new Map([
    ['chatgpt.com','chatgpt'], ['www.chatgpt.com','chatgpt'], ['chat.openai.com','chatgpt'],
    ['perplexity.ai','perplexity'], ['www.perplexity.ai','perplexity'],
    ['gemini.google.com','gemini'], ['copilot.microsoft.com','copilot'],
    ['claude.ai','claude'], ['www.claude.ai','claude']
  ]);
  // Recognized, bounded campaign markers. A tagged URL is a signal, not verified attribution.
  const aiTags = new Map([
    ['chatgpt.com','chatgpt'], ['chat.openai.com','chatgpt'],
    ['perplexity.ai','perplexity'], ['gemini.google.com','gemini'],
    ['copilot.microsoft.com','copilot'], ['claude.ai','claude']
  ]);
  function safeLocation() {
    if (!publicAnchors.has(location.hash)) return false;
    const params = new URLSearchParams(location.search);
    if (params.getAll('utm_source').length > 1) return false;
    for (const [key,value] of params) {
      if (key === 'utm_source' && aiTags.has(value)) continue;
      if (currentPath === '/menu' && key === 'q' && dishNames.has(value)) continue;
      if (currentPath === '/menu' && key === 'category' && value === 'Lunch Specials') continue;
      return false;
    }
    return true;
  }

  // Never transmit raw query strings, fragments, form values, auth IDs or customer records.
  const sourceHosts = new Set(['google.com','www.google.com','google.co.uk','www.google.co.uk','bing.com','www.bing.com',
    'facebook.com','www.facebook.com','m.facebook.com','l.facebook.com','lm.facebook.com',
    'instagram.com','www.instagram.com','l.instagram.com','tiktok.com','www.tiktok.com','yelp.com','www.yelp.com',
    'duckduckgo.com','search.yahoo.com','maps.google.com','www.google.com.vn','google.com.vn']);
  function parsedReferrer() {
    try {
      const r = new URL(document.referrer);
      if ((r.protocol !== 'https:' && r.protocol !== 'http:') || r.username || r.password || r.port) return null;
      return r;
    } catch (_) { return null; }
  }
  function referralSignal() {
    if (!safeLocation()) return null;
    const r = parsedReferrer();
    const fromAI = r && r.protocol === 'https:' ? aiHosts.get(r.hostname) : undefined;
    const tagged = aiTags.get(new URLSearchParams(location.search).get('utm_source'));
    // Conflicting evidence cannot establish a source; tags alone qualify only with no referrer.
    if (fromAI && tagged && fromAI !== tagged) return null;
    if (fromAI) return Object.freeze({ai_source:fromAI,ai_signal:tagged?'referrer_and_tag':'referrer'});
    if (tagged && !document.referrer) return Object.freeze({ai_source:tagged,ai_signal:'tag_only'});
    return null;
  }
  const aiLanding = referralSignal();
  function referrer() {
    try {
      const r = parsedReferrer();
      if (!r) return '';
      if (r.origin === location.origin || r.origin === DOMAIN) {
        const path = normalizePath(r.pathname);
        return permitted.has(path) ? DOMAIN + path : DOMAIN + '/';
      }
      return (sourceHosts.has(r.hostname) || (r.protocol === 'https:' && aiHosts.has(r.hostname))) ? 'https://' + r.hostname + '/' : '';
    } catch (_) { return ''; }
  }
  const page = Object.freeze({
    page_location: DOMAIN + currentPath,
    page_title: document.title,
    page_referrer: referrer()
  });
  let choice;
  try { choice = localStorage.getItem(KEY); } catch (_) { choice = null; }
  if (choice !== 'allow' && choice !== 'decline') choice = null;
  let active = false;
  let initialized = false;
  let pageSent = false;
  let failed = false;
  window[DISABLE] = true;

  const denied = Object.freeze({analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  const allowed = Object.freeze({...denied,analytics_storage:'granted'});
  function tag() { window.dataLayer.push(arguments); }
  function load() {
    if (failed || !safeLocation() || choice !== 'allow') return;
    window[DISABLE] = false;
    active = true;
    if (!initialized) {
      initialized = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = tag;
      tag('consent','default',denied);
      tag('consent','update',allowed);
      tag('set', {...page, send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false,
        ads_data_redaction:true, url_passthrough:false});
      tag('js',new Date());
      tag('config',ID,{...page,send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
      script.referrerPolicy = 'origin';
      script.addEventListener('error', () => { failed=true;active=false;window[DISABLE]=true; });
      document.head.append(script);
    } else {
      tag('consent','update',allowed);
    }
    if (!pageSent) {
      pageSent = true;
      tag('event','page_view',{...page,...(aiLanding||{}),send_to:ID});
      if (aiLanding) event('ai_referral_landing');
    }
  }
  function clearAnalyticsCookies() {
    // Only this property's known analytics cookies, not Auth/session cookies.
    for (const name of ['_ga','_ga_'+ID.slice(2)]) {
      for (const domain of ['', '; domain='+location.hostname, '; domain=.yummyphothai.com']) {
        document.cookie = name+'=; Max-Age=0; path=/'+domain+'; SameSite=Lax';
      }
    }
  }
  function stop() {
    active=false;
    window[DISABLE]=true;
    if (initialized) tag('consent','update',denied);
    clearAnalyticsCookies();
  }
  function event(name, params={}) {
    if (!active || choice !== 'allow' || failed || !safeLocation()) return;
    tag('event',name,{...page,...(aiLanding||{}),...params,send_to:ID});
  }
  function make(tagName, text, className) {
    const elem=document.createElement(tagName);
    if(text) elem.textContent=text;
    if(className) elem.className=className;
    return elem;
  }
  const settings = document.getElementById('yummy-analytics-preferences');
  const banner=make('section','','yummy-analytics-banner');
  banner.setAttribute('aria-label','Analytics preferences');
  banner.hidden=true;
  const heading=make('h2','Website analytics');
  heading.id='yummy-analytics-heading';
  banner.setAttribute('aria-labelledby',heading.id);
  const description=make('p','Optional analytics help us improve the menu and website. You can use every feature without allowing analytics.');
  const buttons=make('div','','yummy-analytics-actions');
  const deny=make('button','Decline','yummy-analytics-decline');
  const approve=make('button','Allow analytics','yummy-analytics-allow');
  deny.type=approve.type='button';
  buttons.append(deny,approve);
  banner.append(heading,description,buttons);
  document.body.append(banner);

  function close() { banner.hidden=true; if(settings) settings.setAttribute('aria-expanded','false'); }
  function open(focus=false) { banner.hidden=false; if(settings) settings.setAttribute('aria-expanded','true'); if(focus) deny.focus(); }
  banner.id='yummy-analytics-banner';
  function setChoice(value) {
    const wasOpen=!banner.hidden;
    choice=value;
    try {localStorage.setItem(KEY,value);} catch (_) { /* session choice only */ }
    if (value==='allow') load(); else stop();
    close();
    if(wasOpen && settings && banner.contains(document.activeElement)) settings.focus({preventScroll:true});
  }
  deny.addEventListener('click',()=>setChoice('decline'));
  approve.addEventListener('click',()=>setChoice('allow'));
  if(settings) {
    settings.hidden=false;
    settings.setAttribute('aria-controls',banner.id);
    settings.setAttribute('aria-expanded','false');
    settings.addEventListener('click',()=>banner.hidden?open(true):close());
  }
  window.addEventListener('storage', e => {
    if (e.key !== KEY) return;
    choice=e.newValue==='allow'?'allow':e.newValue==='decline'?'decline':null;
    if (choice==='allow') {load();close();}
    else {stop();if(choice==='decline')close();else open();}
  });
  if(choice==='allow') load();
  else if(choice===null) open();
  else stop();

  // Allowlisted click classes; never forward anchor text, destination query strings or user fields.
  function trackClick(e) {
    if(!active || !e.isTrusted || !e.target || typeof e.target.closest!=='function') return;
    const a=e.target.closest('a[href]');
    if(a) {
      let u;
      try {u=new URL(a.href, location.href);} catch(_) {return;}
      if(u.protocol==='https:' && u.hostname==='order.toasttab.com' && u.pathname===TOAST_PATH) event('order_online_click');
      else if(u.protocol==='https:' && u.hostname==='g.page' && u.pathname===REVIEW_PATH) event('google_review_click');
      else if(u.protocol==='tel:' && u.pathname==='+13463128450') event('phone_click');
      else if(u.protocol==='https:' && u.hostname==='www.google.com' && u.pathname.startsWith('/maps/dir')) event('directions_click');
      else if(u.origin===location.origin || u.origin===DOMAIN) {
        const path=normalizePath(u.pathname);
        if(path.startsWith('/dish-') && permitted.has(path)) event('signature_dish_click',{dish_slug:path.slice(6)});
        else if(path==='/menu') {
          const slug=dishNames.get(u.searchParams.get('q'));
          if(slug) event('signature_dish_click',{dish_slug:slug});
          else if(currentPath!=='/menu') event('menu_click');
        }
      }
      return;
    }
    // Only public menu-item UUID and fixed interaction types, no review text or account actions.
    const card=e.target.closest('article.menu-card[data-analytics-dish-id]');
    if(!card) return;
    const id=card.dataset.analyticsDishId;
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return;
    const summary=e.target.closest('summary');
    const button=e.target.closest('button');
    if(summary && !summary.parentElement.open) event('menu_dish_options_click',{dish_id:id});
    else if(button && button.textContent==='Share dish') event('menu_dish_share_click',{dish_id:id});
    else if(button && button.textContent==='Read reviews') {
      const panel=button.closest('.engage')?.parentElement?.querySelector('.review-panel');
      if(panel && panel.hidden) event('menu_dish_reviews_click',{dish_id:id});
    }
  }
  // Capture before asynchronous handlers and before any navigation, without blocking links.
  document.addEventListener('click',trackClick,true);
  document.addEventListener('auxclick',e=>{if(e.button===1)trackClick(e);},true);
  document.addEventListener('change',e=>{
    if(e.isTrusted && e.target?.id==='category') event('menu_category_change');
  },true);
})();
