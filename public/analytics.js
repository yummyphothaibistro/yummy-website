/* Yummy V30 regional v1.1.0: region-aware Google measurement using Google-only destination IDs. */
(() => {
  'use strict';
  const ID = 'G-1ZDF7LHH1J';
  const ADS_ID = 'AW-18645684107';
  const KEY = 'yummy_measurement_preference_v2';
  const LEGACY_KEY = 'yummy_analytics_preference_v1';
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
  const preferenceOnly = currentPath === '/privacy';
  if (!canonical || (!permitted.has(currentPath) && !preferenceOnly) || canonical.href !== DOMAIN + currentPath) return;
  // No third-party tags on the VIP/insurance demo for advertising, or on the privacy page.
  const adsPage = !preferenceOnly && currentPath !== '/rewards';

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
  // Google auto-tagging parameters are allowed only in narrowly bounded forms.
  // Never put these values in custom analytics event payloads.
  const adParams = new Map([
    ['gclid', /^[A-Za-z0-9_-]{1,256}$/], ['gbraid', /^[A-Za-z0-9_-]{1,256}$/],
    ['wbraid', /^[A-Za-z0-9_-]{1,256}$/], ['dclid', /^[A-Za-z0-9_-]{1,256}$/],
    ['gclsrc', /^(aw\.ds|aw|ds|3p\.ds)$/], ['gad_source', /^[0-9]{1,10}$/],
    ['gad_campaignid', /^[0-9]{1,20}$/]
  ]);
  function hasAdParams() {
    return [...new URLSearchParams(location.search).keys()].some(k => adParams.has(k));
  }
  function safeLocation() {
    if (!publicAnchors.has(location.hash)) return false;
    const params = new URLSearchParams(location.search);
    if ([...params.keys()].some(k => params.getAll(k).length !== 1)) return false;
    for (const [key,value] of params) {
      if (key === 'utm_source' && aiTags.has(value)) continue;
      if (adParams.has(key) && adParams.get(key).test(value)) continue;
      if (currentPath === '/menu' && key === 'q' && dishNames.has(value)) continue;
      if (currentPath === '/menu' && key === 'category' && value === 'Lunch Specials') continue;
      return false;
    }
    return true;
  }

  // Never intentionally send arbitrary query strings, fragments, form values, auth IDs or customer records.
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
  // Only a consented, validated landing URL keeps the recognized advertising markers.
  // Every later custom GA event uses the clean canonical page location.
  function landingLocation(includeAds) {
    if (!includeAds) return page.page_location;
    const result = new URL(page.page_location);
    for (const [key,value] of new URLSearchParams(location.search)) {
      if (adParams.has(key) && adParams.get(key).test(value)) result.searchParams.set(key,value);
    }
    return result.href;
  }
  const empty = Object.freeze({analytics:false, ads:false});
  const texasDefault = Object.freeze({analytics:true, ads:true});
  let policyReady=false, policyMode='opt_in', storageWritable=false;
  function browserPrivacySignal() {
    return (typeof navigator!=='undefined' &&
        (navigator.globalPrivacyControl===true || navigator.doNotTrack==='1')) ||
        window.doNotTrack==='1';
  }
  function blocked() { return policyMode==='blocked' || browserPrivacySignal(); }
  function effectiveChoice() {
    if (blocked() || !policyReady) return empty;
    // Only actual user choices are persisted. Regional defaults are re-evaluated on every page.
    return choice || (policyMode==='texas_default' && storageWritable ? texasDefault : empty);
  }
  function applyingTexasDefault() {
    return policyReady && !blocked() && !choice && policyMode==='texas_default' && storageWritable;
  }
  function parseChoice(raw) {
    try {
      const v=JSON.parse(raw);
      if (v && typeof v.analytics==='boolean' && typeof v.ads==='boolean') {
        return {analytics:v.analytics, ads:v.ads};
      }
    } catch (_) {}
    return null;
  }
  let choice=null, migrated=false;
  try {
    choice=parseChoice(localStorage.getItem(KEY));
    if (!choice) {
      const old=localStorage.getItem(LEGACY_KEY);
      // Previous consent was for analytics ONLY, not advertising.
      if (old==='allow' || old==='decline') {
        choice={analytics:old==='allow',ads:false};
        migrated=old==='allow';
      }
    }
    // An opt-out must be durable before any automatic regional default can be applied.
    const probe=KEY+'_probe';
    localStorage.setItem(probe,'1');
    localStorage.removeItem(probe);
    storageWritable=true;
  } catch (_) {}
  let analyticsActive=false, adsActive=false, initialized=false, failed=false;
  window[DISABLE]=true;
  const denied=Object.freeze({analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  function tag() { window.dataLayer.push(arguments); }
  function consent(analytics,ads) {
    return {...denied,analytics_storage:analytics?'granted':'denied',
      ad_storage:ads?'granted':'denied',ad_user_data:ads?'granted':'denied'};
  }
  function load() {
    if (initialized || failed || preferenceOnly || location.origin !== DOMAIN || !safeLocation() || !policyReady || blocked()) return;
    const allowed=effectiveChoice();
    // Do not load even GA4 on an ad-tagged landing until the visitor allows ad measurement.
    // Otherwise the Google script could inspect click IDs in the real URL.
    adsActive=allowed.ads && adsPage;
    analyticsActive=allowed.analytics && (!hasAdParams() || adsActive);
    if (!analyticsActive && !adsActive) return;
    initialized=true;
    window[DISABLE]=!analyticsActive;
    window.dataLayer=window.dataLayer || [];
    window.gtag=tag;
    tag('consent','default',denied);
    tag('consent','update',consent(analyticsActive,adsActive));
    const landingPage={...page,page_location:landingLocation(adsActive)};
    const settings={...landingPage,send_page_view:false,allow_google_signals:false,
      allow_ad_personalization_signals:false,ads_data_redaction:true,url_passthrough:false};
    tag('set',settings);
    tag('js',new Date());
    if (analyticsActive) tag('config',ID,settings);
    if (adsActive) tag('config',ADS_ID,settings);
    // A single loader. AW/G product IDs restrict the upgraded container to Google tags.
    // Do not also install GTM-NWLPLLNJ or a second inline Google tag.
    const script=document.createElement('script');
    script.async=true;
    script.src='https://www.googletagmanager.com/gtag/js?id='+(adsActive?ADS_ID:ID);
    script.referrerPolicy='origin';
    script.addEventListener('error',()=>{failed=true;analyticsActive=adsActive=false;window[DISABLE]=true;});
    document.head.append(script);
    if (analyticsActive) {
      tag('event','page_view',{...landingPage,...(aiLanding||{}),send_to:ID});
      if (aiLanding) event('ai_referral_landing');
    }
  }
  function clearCookies(names) {
    for (const name of names) {
      for (const domain of ['', '; domain='+location.hostname, '; domain=.yummyphothai.com']) {
        document.cookie=name+'=; Max-Age=0; path=/'+domain+'; SameSite=Lax';
      }
    }
  }
  function clearRevoked(next) {
    if (!next?.analytics) clearCookies(['_ga','_ga_'+ID.slice(2)]);
    if (!next?.ads) clearCookies(['_gcl_au','_gcl_aw','_gcl_dc','_gcl_gb','_gcl_gs','_gcl_ag','_gac_'+ID]);
  }
  function stop(next) {
    analyticsActive=adsActive=false;
    window[DISABLE]=true;
    if (initialized) tag('consent','update',denied);
    clearRevoked(next);
  }
  function event(name,params={}) {
    if (blocked()) { if (analyticsActive || adsActive) stop(empty); return; }
    if (!analyticsActive || !effectiveChoice().analytics || failed || !safeLocation()) return;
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
  banner.hidden=true;
  const heading=make('h2','Privacy preferences');
  heading.id='yummy-analytics-heading';
  banner.setAttribute('aria-labelledby',heading.id);
  const description=make('p','Choose optional website analytics and advertising measurement. The menu and ordering work with both turned off.');
  const standardDescription=description.textContent;
  function option(label, detail, id) {
    const row=make('label','','yummy-measurement-option');
    const input=make('input');input.type='checkbox';input.id=id;
    const content=make('span');content.append(make('strong',label),make('small',detail));
    row.append(input,content);
    return {row,input};
  }
  const analytics=option('Website analytics','Measure menu visits and website interactions with Google Analytics.','yummy-consent-analytics');
  const ads=option('Advertising measurement','Measure Google Ads referrals. With website analytics enabled, measure directions clicks linked to ads. No personalized advertising.','yummy-consent-ads');
  const buttons=make('div','','yummy-analytics-actions');
  const deny=make('button','Decline all','yummy-analytics-decline');
  const approve=make('button','Save preferences','yummy-analytics-allow');
  deny.type=approve.type='button';
  buttons.append(deny,approve);
  const notice=make('a','Privacy notice','yummy-consent-notice');notice.href='/privacy';
  banner.append(heading,description,analytics.row,ads.row,buttons,notice);
  document.body.append(banner);
  banner.id='yummy-analytics-banner';
  function close() { banner.hidden=true; if(settings) settings.setAttribute('aria-expanded','false'); }
  function open(focus=false) {
    const value=effectiveChoice();
    analytics.input.checked=value.analytics;ads.input.checked=value.ads;
    analytics.input.disabled=ads.input.disabled=blocked();
    description.textContent=blocked()
      ? 'Your browser privacy signal has turned optional measurement off. The menu and ordering remain available.'
      : applyingTexasDefault()
        ? 'Optional measurement is currently on under the Texas regional default. This is not a saved consent choice. Turn either option off or decline both at any time.'
        : standardDescription;
    banner.hidden=false;if(settings) settings.setAttribute('aria-expanded','true');
    if(focus) analytics.input.focus();
  }
  function setChoice(value) {
    const previous=effectiveChoice();
    if (blocked()) value={...empty};
    const changed=value.analytics!==previous.analytics || value.ads!==previous.ads;
    const wasOpen=!banner.hidden;
    choice=value;
    let saved=false;
    try {localStorage.setItem(KEY,JSON.stringify(value));localStorage.removeItem(LEGACY_KEY);saved=true;} catch (_) {}
    clearRevoked(effectiveChoice());
    updateFooter();
    close();
    // A running third-party script cannot be reliably unloaded. Revoke immediately and
    // reload with persisted choices so disabled tags are not reloaded.
    if (initialized && changed) {
      stop(value);
      if(saved) location.reload();
      else if(settings) settings.focus({preventScroll:true});
      return;
    }
    load();
    if(wasOpen && settings && banner.contains(document.activeElement)) settings.focus({preventScroll:true});
  }
  deny.addEventListener('click',()=>setChoice({...empty}));
  approve.addEventListener('click',()=>setChoice({analytics:analytics.input.checked,ads:ads.input.checked}));
  if(settings) {
    settings.hidden=false;
    settings.setAttribute('aria-controls',banner.id);
    settings.setAttribute('aria-expanded','false');
    settings.addEventListener('click',()=>banner.hidden?open(true):close());
  }
  window.addEventListener('storage', e => {
    if(e.key!==KEY && e.key!==null) return;
    const next=parseChoice(e.newValue);
    if (next && choice && next.analytics===choice.analytics && next.ads===choice.ads) return;
    choice=next;
    stop(next);
    if(initialized) {location.reload();return;}
    if(!policyReady) return;
    clearRevoked(effectiveChoice());
    updateFooter();
    if(choice || applyingTexasDefault() || blocked()) {load();close();} else open();
  });
  function updateFooter() {
    if(settings) settings.textContent=applyingTexasDefault() && !preferenceOnly
      ? 'Privacy preferences · Measurement on'
      : 'Privacy preferences';
  }
  function finishPolicy(mode) {
    if(policyReady) return;
    policyMode=browserPrivacySignal()?'blocked':mode;
    policyReady=true;
    banner.setAttribute('data-policy-ready','true');
    clearRevoked(effectiveChoice());
    updateFooter();
    if(blocked()) {if(!banner.hidden) open(); return;}
    if(choice || applyingTexasDefault()) load();
    if((!choice && !applyingTexasDefault()) || migrated) open();
    else if(!banner.hidden) open();
  }
  function startPolicy() {
    if(browserPrivacySignal()) {finishPolicy('blocked');return;}
    if(location.origin!==DOMAIN || !safeLocation() || typeof fetch!=='function' ||
       typeof AbortController!=='function') {finishPolicy('opt_in');return;}
    const controller=new AbortController();
    const timer=setTimeout(()=>{controller.abort();finishPolicy('opt_in');},1500);
    // Same-origin, no cookies/referrer. No precise location, identifiers, or URL parameters requested.
    fetch('/api/measurement-policy',{method:'GET',credentials:'omit',cache:'no-store',
        referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal})
      .then(response=>{
        if(!response.ok) throw Error('policy unavailable');
        return response.json();
      })
      .then(policy=>{
        if(policy?.version!==1 || !['texas_default','opt_in','blocked'].includes(policy.mode)) throw Error('invalid policy');
        finishPolicy(policy.mode);
      })
      .catch(()=>finishPolicy('opt_in'))
      .finally(()=>clearTimeout(timer));
  }
  startPolicy();

  // Allowlisted click classes; never forward anchor text, destination query strings or user fields.
  function trackClick(e) {
    if(blocked()) {if(analyticsActive || adsActive) stop(empty);return;}
    if((!analyticsActive && !adsActive) || !e.isTrusted || !e.target || typeof e.target.closest!=='function') return;
    const a=e.target.closest('a[href]');
    if(a) {
      let u;
      try {u=new URL(a.href, location.href);} catch(_) {return;}
      if(u.protocol==='https:' && u.hostname==='order.toasttab.com' && u.pathname===TOAST_PATH) event('order_online_click');
      else if(u.protocol==='https:' && u.hostname==='g.page' && u.pathname===REVIEW_PATH) event('google_review_click');
      else if(u.protocol==='tel:' && u.pathname==='+13463128450') event('phone_click');
      else if(u.origin==='https://www.google.com' && u.pathname==='/maps/dir/' &&
          u.searchParams.get('api')==='1' &&
          u.searchParams.get('destination')==='11754 Bellaire Blvd Suite 125, Houston, TX 77072, USA') {
        // This GA4 event is the single website directions measurement path.
        event('directions_click');
      }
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
