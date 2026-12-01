// Turns the DC artboards into plain static HTML pages for hosting.
const fs = require('fs'), path = require('path');
const SRC = process.argv[2], OUT = process.argv[3];
const MAP = { 'Main': 'index', 'Themes': 'themes', 'Liste': 'liste', 'Enseignement': 'enseignement', 'Medias': 'medias',
  'EN': 'en', 'EN_Topics': 'en-topics', 'EN_List': 'en-list', 'Contact': 'contact', 'EN_Contact': 'en-contact' };
const BLOBS = { '/_blob/efa9e3539d125dce5e4e4a65fe74d190': 'img/banniere.jpg', '/_blob/3d4d281204cc6120ff633809f669f3ff': 'img/portrait.jpg', '/_blob/c82d0fc3971800f9ff6ea69ae1c9eb43': 'cv-massin.pdf' };
const BASE = process.env.BASE || 'https://oliviermassin.github.io';
const DESC = { fr: 'Olivier Massin, philosophe, professeur à l’Université de Neuchâtel : théorie des valeurs, métaéthique, philosophie politique, ontologie sociale, philosophie de l’esprit. Publications, conférences, chroniques.', en: 'Olivier Massin, philosopher, professor at the University of Neuchâtel: value theory, metaethics, political philosophy, social ontology, philosophy of mind. Publications, talks, columns.' };
const LD = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Person', name: 'Olivier Massin', jobTitle: 'Professeur ordinaire de philosophie', affiliation: { '@type': 'CollegeOrUniversity', name: 'Université de Neuchâtel' }, url: BASE + '/', image: BASE + '/img/portrait.jpg', sameAs: ['https://philpeople.org/profiles/olivier-massin', 'https://scholar.google.com/citations?user=W6cPXxAAAAAJ', 'https://orcid.org/0000-0002-3949-4429', 'https://oliviermassin.substack.com', 'https://www.youtube.com/@oliviermassin', 'https://www.letemps.ch/profil/olivier-massin-1'] });
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function ev(expr, scope) { return Function(...Object.keys(scope), 'return (' + expr + ');')(...Object.values(scope)); }
function holes(s, scope) { return s.replace(/\{\{([\s\S]*?)\}\}/g, (_, e) => esc(ev(e.trim(), scope))); }
function findClose(s, tag, from) {
  const re = new RegExp('<' + tag + '\\b|</' + tag + '>', 'g'); re.lastIndex = from; let depth = 1, m;
  while ((m = re.exec(s))) { depth += m[0].startsWith('</') ? -1 : 1; if (!depth) return m.index; }
  throw new Error('unclosed ' + tag);
}
function render(s, scope) {
  let out = '', i = 0;
  const re = /<sc-(for|if)\b([^>]*)>/g; let m;
  while ((m = re.exec(s))) {
    out += holes(s.slice(i, m.index), scope);
    const tag = 'sc-' + m[1], start = m.index + m[0].length, end = findClose(s, tag, start);
    const inner = s.slice(start, end), attrs = m[2];
    const val = attrs.match(/(?:list|value)="\{\{([\s\S]*?)\}\}"/)[1];
    if (m[1] === 'for') {
      const as = attrs.match(/as="(\w+)"/)[1];
      for (const x of ev(val, scope) || []) out += render(inner, Object.assign({}, scope, { [as]: x }));
    } else if (ev(val, scope)) out += render(inner, scope);
    i = end + tag.length + 3; re.lastIndex = i;
  }
  return out + holes(s.slice(i), scope);
}
fs.mkdirSync(path.join(OUT, 'img'), { recursive: true });
for (const [name, slug] of Object.entries(MAP)) {
  const src = fs.readFileSync(path.join(SRC, name + '.dc.html'), 'utf8');
  const lang = (src.match(/<html lang="(\w+)"/) || [])[1] || 'fr';
  const title = src.match(/<title>([\s\S]*?)<\/title>/)[1];
  const helmet = src.match(/<helmet>([\s\S]*?)<\/helmet>/)[1];
  const body = src.match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1];
  const script = src.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
  const Comp = Function('DCLogic', script + '\nreturn Component;')(class {});
  const vals = new Comp().renderVals() || {};
  let html = render(body, vals).replace(/\s(hint-placeholder-[\w-]+)="[^"]*"/g, '');
  for (const [b, f] of Object.entries(BLOBS)) html = html.split(b).join(f);
  html = html.replace(/(mailto:)?[A-Za-z0-9._-]+@unine\.ch/gi, m => [...m].map(c => '&#' + c.charCodeAt(0) + ';').join(''));
  for (const [n, sl] of Object.entries(MAP)) html = html.split('"' + n + '.dc.html').join('"' + sl + '.html');
  const page = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${DESC[lang]}">
<link rel="canonical" href="${BASE}/${slug === 'index' ? '' : slug + '.html'}">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${DESC[lang]}">
<meta property="og:url" content="${BASE}/${slug === 'index' ? '' : slug + '.html'}">
<meta property="og:image" content="${BASE}/img/og.jpg">
<meta property="og:locale" content="${lang === 'en' ? 'en_GB' : 'fr_CH'}">
<meta name="twitter:card" content="summary_large_image">
<link rel="alternate" hreflang="fr" href="${BASE}/">
<link rel="alternate" hreflang="en" href="${BASE}/en.html">
${slug === 'index' || slug === 'en' ? '<script type="application/ld+json">' + LD + '</script>' : ''}
<link rel="icon" href="img/portrait.jpg">
${helmet.trim()}
</head>
<body>
${html.trim()}
<p style="max-width: 1120px; margin: 0 auto; padding: 0 24px 32px; font-size: 12px; color: #8A8F93">${lang === 'en' ? 'Last updated: ' : 'Dernière mise à jour : '}${new Date().toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-CH', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, lang === 'en' ? '1 ' : '1er ')}</p>
</body>
</html>
`;
  fs.writeFileSync(path.join(OUT, slug + '.html'), page);
  console.log(slug + '.html', page.length);
}
