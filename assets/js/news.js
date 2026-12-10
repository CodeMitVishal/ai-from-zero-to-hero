// news.js — "AI news": loaded by the visitor's own browser, only after they agree.
// Nothing runs on a server of ours. The browser asks three public APIs that allow other sites to read them:
//   - Hacker News search (hn.algolia.com): stories that link to an official AI site, ranked by votes
//   - Google's AI blog feed (blog.google)
//   - GitHub's public API (api.github.com): the newest release of each official AI developer kit
// Official sites such as openai.com and anthropic.com do not allow other sites to read their feeds from a
// browser, so their news arrives through the Hacker News stories that link to them.
// Only headlines, sources, dates and links are shown; every item links to the original.

/** Official domains: a Hacker News story counts only if it links to one of these. */
export const OFFICIAL = [
  ['anthropic.com', 'Anthropic'], ['claude.com', 'Anthropic'], ['openai.com', 'OpenAI'], ['blog.google', 'Google'],
  ['deepmind.google', 'Google DeepMind'], ['ai.google.dev', 'Google'], ['genai.owasp.org', 'OWASP'], ['owasp.org', 'OWASP'],
  ['nist.gov', 'NIST'], ['huggingface.co', 'Hugging Face'], ['github.blog', 'GitHub'], ['mistral.ai', 'Mistral AI'],
  ['ai.meta.com', 'Meta AI'], ['microsoft.com', 'Microsoft', /\/(ai|copilot|research|security)\b/i],
  ['aws.amazon.com', 'AWS', /\/(blogs\/machine-learning|bedrock|sagemaker|ai)\b/i], ['x.ai', 'xAI'],
];
export const SDKS = [
  ['anthropics/anthropic-sdk-python', 'Anthropic Python SDK'],
  ['openai/openai-python', 'OpenAI Python SDK'],
  ['googleapis/python-genai', 'Google Gen AI Python SDK'],
  ['modelcontextprotocol/modelcontextprotocol', 'Model Context Protocol specification'],
  ['huggingface/transformers', 'Hugging Face Transformers'],
];
/** Hosts this feature may contact (also listed in the content security policy and the privacy notice). */
export const NEWS_HOSTS = ['hn.algolia.com', 'blog.google', 'api.github.com'];

const DAYS = 14;
const get = async (url, as = 'json') => {
  const r = await fetch(url, { signal: AbortSignal.timeout(15000), credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!r.ok) throw new Error(`${new URL(url).host}: ${r.status}`);
  return as === 'json' ? r.json() : r.text();
};
const https = (u) => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : null; } catch { return null; } };
// Big company sites count only in their AI sections (the optional third field is a path pattern).
const sourceOf = (url) => {
  try {
    const u = new URL(url), h = u.hostname.replace(/^www\./, '');
    const m = OFFICIAL.find(([d, , path]) => (h === d || h.endsWith('.' + d)) && (!path || path.test(u.pathname)));
    return m ? m[1] : null;
  } catch { return null; }
};

async function hackerNews() {
  const since = Math.floor(Date.now() / 1000) - DAYS * 86400;
  const domains = [...new Set(OFFICIAL.map(([d]) => d))];
  const lists = await Promise.allSettled(domains.map((d) => get(`https://hn.algolia.com/api/v1/search?tags=story&restrictSearchableAttributes=url&hitsPerPage=10&numericFilters=created_at_i>${since},points>15&query=${encodeURIComponent(d)}`)));
  const seen = new Set(), out = [];
  for (const l of lists) if (l.status === 'fulfilled') for (const h of l.value.hits || []) {
    const url = https(h.url), source = url && sourceOf(url);
    if (!source || seen.has(url)) continue;
    seen.add(url);
    out.push({ title: h.title, url, source, date: (h.created_at || '').slice(0, 10), points: h.points || 0, comments: h.num_comments || 0, discussion: `https://news.ycombinator.com/item?id=${encodeURIComponent(h.objectID)}` });
  }
  return { items: out.sort((a, b) => b.points - a.points), ok: lists.some((l) => l.status === 'fulfilled') };
}
async function googleBlog() {
  const xml = new DOMParser().parseFromString(await get('https://blog.google/technology/ai/rss/', 'text'), 'application/xml');
  return [...xml.querySelectorAll('item')].slice(0, 6).map((it) => ({
    title: it.querySelector('title')?.textContent.trim(), url: https(it.querySelector('link')?.textContent.trim()), source: 'Google',
    date: (() => { const d = new Date(it.querySelector('pubDate')?.textContent); return isNaN(d) ? '' : d.toISOString().slice(0, 10); })(),
  })).filter((i) => i.title && i.url);
}
async function releases() {
  const lists = await Promise.allSettled(SDKS.map(([repo, name]) => get(`https://api.github.com/repos/${repo}/releases?per_page=1`).then((r) => (r[0] ? { name, version: r[0].tag_name, date: (r[0].published_at || '').slice(0, 10), url: https(r[0].html_url) } : null))));
  return lists.filter((l) => l.status === 'fulfilled' && l.value?.url).map((l) => l.value).sort((a, b) => (a.date < b.date ? 1 : -1));
}

/** Top 10: official stories ranked by votes; if fewer than 10, filled with the newest Google AI blog posts. */
export async function loadNews() {
  const [hn, gb, rel] = await Promise.allSettled([hackerNews(), googleBlog(), releases()]);
  const top = hn.status === 'fulfilled' ? hn.value.items.slice(0, 10) : [];
  if (top.length < 10 && gb.status === 'fulfilled') for (const g of gb.value) if (top.length < 10 && !top.some((t) => t.url === g.url)) top.push(g);
  return {
    top, releases: rel.status === 'fulfilled' ? rel.value : [],
    failed: [hn, gb, rel].filter((x) => x.status === 'rejected' || (x.value && x.value.ok === false)).length,
    loadedAt: new Date(),
  };
}
