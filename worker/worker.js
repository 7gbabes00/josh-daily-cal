// Josh Daily Cal — Cloudflare Worker. Holds the GitHub token and only touches ONE gist.
// Settings → Variables and Secrets (all type "Secret"):
//   GIST_TOKEN = your GitHub token   GIST_ID = the checklist Gist ID   PASSCODE = the passcode you give helpers
const FILE = 'jdc-data.json';
const ALLOW = ['https://7gbabes00.github.io'];

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ALLOW.includes(origin) ? origin : ALLOW[0],
      'Access-Control-Allow-Methods': 'GET, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Passcode',
      'Access-Control-Max-Age': '86400', 'Vary': 'Origin',
    };
    const out = (body, status = 200) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const pass = request.headers.get('X-Passcode') || '';
    if (!env.PASSCODE || pass !== env.PASSCODE) { await new Promise(r => setTimeout(r, 400)); return out({ message: 'Bad passcode' }, 401); }

    const gh = (path, init = {}) => fetch('https://api.github.com/gists/' + env.GIST_ID + path, {
      ...init,
      headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + env.GIST_TOKEN, 'User-Agent': 'jdc-worker', 'X-GitHub-Api-Version': '2022-11-28', ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
    });
    // Return only the checklist file; inline it if GitHub truncated it.
    const slim = async (r) => {
      if (!r.ok) return out({ message: 'GitHub ' + r.status }, r.status);
      const g = await r.json(); const f = g.files && g.files[FILE];
      let content = f ? f.content : null;
      if (f && f.truncated) content = await (await fetch(f.raw_url, { headers: { Authorization: 'Bearer ' + env.GIST_TOKEN } })).text();
      return out({ updated_at: g.updated_at, files: f ? { [FILE]: { content } } : {} });
    };

    const p = new URL(request.url).pathname.replace(/\/+$/, '');
    if (p === '/gist' && request.method === 'GET') return slim(await gh(''));
    if (p === '/gist' && request.method === 'PATCH') {
      let b; try { b = await request.json(); } catch (e) { return out({ message: 'Bad body' }, 400); }
      const content = b && b.files && b.files[FILE] && b.files[FILE].content;
      if (typeof content !== 'string' || content.length > 900000) return out({ message: 'Bad body' }, 400);
      try { JSON.parse(content); } catch (e) { return out({ message: 'Bad body' }, 400); }
      return slim(await gh('', { method: 'PATCH', body: JSON.stringify({ files: { [FILE]: { content } } }) }));
    }
    if (p === '/gist/commits' && request.method === 'GET') {
      const r = await gh('/commits?per_page=100');
      if (!r.ok) return out({ message: 'GitHub ' + r.status }, r.status);
      return out((await r.json()).map(c => ({ version: c.version, committed_at: c.committed_at })));
    }
    const m = p.match(/^\/gist\/([0-9a-f]{40})$/);
    if (m && request.method === 'GET') return slim(await gh('/' + m[1]));
    return out({ message: 'Not found' }, 404);
  },
};
