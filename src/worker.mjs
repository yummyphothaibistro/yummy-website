// Only coarse Cloudflare request metadata is used; never return or retain raw location/IP.
const PATH = '/api/measurement-policy';
const VERSION = 1;
export function selectPolicy(request, env) {
  if (request.headers.get('Sec-GPC') === '1' || request.headers.get('DNT') === '1') return 'blocked';
  const cf = request.cf;
  if (env.TX_MEASUREMENT_DEFAULT === 'enabled' && cf?.country === 'US' &&
      cf?.regionCode === 'TX' && cf?.isEUCountry !== '1') return 'texas_default';
  return 'opt_in';
}
const headers = {
  'Content-Type':'application/json; charset=utf-8',
  'Cache-Control':'private, no-store, max-age=0',
  'Vary':'Sec-GPC, DNT',
  'X-Content-Type-Options':'nosniff',
  'X-Robots-Tag':'noindex, nofollow',
  'Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"
};
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== PATH) return env.ASSETS.fetch(request);
    if (request.method !== 'GET') return new Response(null,{status:405,headers:{...headers,Allow:'GET'}});
    if (url.search) return new Response(null,{status:400,headers});
    // No cookies, no location identifiers, no CORS, and no persistence.
    return new Response(JSON.stringify({version:VERSION,mode:selectPolicy(request,env)}),{headers});
  }
};
