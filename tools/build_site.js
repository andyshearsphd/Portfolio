// Turns the design-draft canvas pages into plain static pages (index.html, us-of-data.html, arcade.html, muncie-map-co.html).
// Run from the repo root: node tools/build_site.js
const fs = require('fs');
const VIEWER = 'https://claude.ai/artifact/UqSRqxYDEFvvfTAKbnkJsU#';
const read = f => fs.readFileSync('design-draft/' + f, 'utf8');

function parts(src) {
  const t = src.match(/<x-dc>([\s\S]*?)<\/x-dc>/)[1];
  const helmet = (t.match(/<helmet>([\s\S]*?)<\/helmet>/) || [, ''])[1];
  const body = t.replace(/<helmet>[\s\S]*?<\/helmet>/, '');
  const script = (src.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/) || [, ''])[1];
  const title = (src.match(/<title>([\s\S]*?)<\/title>/) || [, 'Andy Shears'])[1];
  return { helmet, body, script, title };
}
function fixLinks(s) {
  return s.split(VIEWER).join('viewer/index.html?from=portfolio#')
    .replace(/Project-USData\.dc\.html/g, 'us-of-data.html')
    .replace(/Project-Arcade\.dc\.html/g, 'arcade.html')
    .replace(/Project-MMC\.dc\.html/g, 'muncie-map-co.html')
    .replace(/Main\.dc\.html/g, 'index.html')
    .replace(/\/_blob\/([0-9a-f]{32})/g, 'img/$1.jpg');
}
const SITE = 'https://andyshearsphd.github.io/Portfolio/';
const esc = x => x.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
function og(title, desc, file, img, alt) {
  const u = SITE + file, i = SITE + 'img/' + img + '.jpg';
  return `<meta name="description" content="${esc(desc)}">\n<meta property="og:type" content="website">\n<meta property="og:site_name" content="Andy Shears">\n<meta property="og:title" content="${esc(title)}">\n<meta property="og:description" content="${esc(desc)}">\n<meta property="og:url" content="${u}">\n<meta property="og:image" content="${i}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="627">\n<meta property="og:image:alt" content="${esc(alt)}">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="${esc(title)}">\n<meta name="twitter:description" content="${esc(desc)}">\n<meta name="twitter:image" content="${i}">\n`;
}
const OG = {
  'index.html': og('Andy Shears, PhD: Cartographer, GIS and design', 'Cartographer, GIS specialist and graphic designer with a Ph.D. in Geography. I make places make sense.', '', 'og-home', 'A colorful map of Muncie next to the name Andy Shears, PhD'),
  'muncie-map-co.html': og('Muncie Map Co. 2017 to 2024', 'The map shop I ran for seven years, from a car trunk to a downtown storefront.', 'muncie-map-co.html', 'og-mmc', 'The Muncie Map Co. storefront window'),
  'us-of-data.html': og('The United States of Data: Andy Shears', 'Eight designs built from raw geospatial data, for every state, DC, the territories and 31 national parks.', 'us-of-data.html', 'og-usdata', 'A gallery wall of The United States of Data prints'),
  'arcade.html': og('Muncie Kombat and POTUS Kombat: Andy Shears', 'Two arcade fighting games for phones, one set in Muncie and one starring the US presidents.', 'arcade.html', 'og-arcade', 'A fight scene from Muncie Kombat')
};
function page(p, extraHead, extraBody) {
  return `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${p.title}</title>\n${p.helmet}\n${p.og || ''}${extraHead || ''}\n</head>\n<body>\n${p.body}\n${extraBody || ''}\n</body>\n</html>\n`;
}

// Every page: smaller images, lazy loading, repeated inline styles folded into classes
function slim(doc, eager) {
  let n = 0;
  doc = doc.replace(/<img ([^>]*)>/g, (m, a) => {
    a = a.replace(/src="img\/([0-9a-f]{32})\.jpg"/, (s, id) => fs.existsSync(`img/web/${id}.webp`) ? `src="img/web/${id}.webp"` : s);
    // images at the top of the page load right away, the rest as you scroll
    return `<img ${n++ < eager ? '' : 'loading="lazy" '}decoding="async" ${a}>`;
  });
  const count = {};
  doc.replace(/ style="([^"]*)"/g, (m, v) => { count[v] = (count[v] || 0) + 1; });
  // images keep inline styles because the open/close script swaps them
  const names = new Map(Object.keys(count).filter(v => count[v] > 2).map((v, i) => [v, 's' + i]));
  doc = doc.replace(/<(?!img\b)([a-z][a-z0-9]*)\b([^<>]*?) style="([^"]*)"([^<>]*)>/g, (m, tag, a, v, b) => {
    const c = names.get(v);
    if (!c) return m;
    let rest = a + b;
    rest = / class="/.test(rest) ? rest.replace(/ class="([^"]*)"/, ` class="$1 ${c}"`) : ` class="${c}"` + rest;
    return `<${tag}${rest}>`;
  });
  // doubled class name so these still outrank element rules such as a:hover, as inline styles did
  const css = [...names].map(([v, c]) => `.${c}.${c}{${v.replace(/&quot;/g, '"')}}`).join('\n');
  return doc.replace(/<\/style>\s*<style>\n?/g, '\n')
    .replace(/<style>/, `<style>\n${css}`)
    .replace(/\n\s*\n+/g, '\n');
}

// Main page: evaluate the component, then fill the template
const main = parts(read('Main.dc.html'));
class DCLogic { constructor() { this.props = {}; this.state = {}; } setState() {} }
const Comp = new Function('DCLogic', main.script + '; return Component;')(DCLogic);
const vals = new Comp().renderVals();
const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
function fill(tpl, ctx) {
  // loops
  tpl = tpl.replace(/<sc-for list="\{\{(\w+)\}\}" as="(\w+)"[^>]*>([\s\S]*?)<\/sc-for>/g, (m, list, as, inner) =>
    (ctx[list] || []).map(item => fill(inner, Object.assign({}, ctx, { [as]: item }))).join('\n'));
  // conditionals
  tpl = tpl.replace(/<sc-if value="\{\{([\w.]+)\}\}"[^>]*>([\s\S]*?)<\/sc-if>/g, (m, v, inner) => (get(ctx, v) ? fill(inner, ctx) : ''));
  // holes
  tpl = tpl.replace(/\{\{([\w.]+)\}\}/g, (m, v) => {
    const x = get(ctx, v);
    if (typeof x === 'function' || x == null) return '';
    return String(x).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  });
  return tpl;
}
let body = main.body;
// click handlers become data attributes the page script handles
body = body.replace(/onClick="\{\{c\.toggle\}\}"/g, 'data-card-toggle').replace(/onClick="\{\{t\.open\}\}"/g, 'data-tile-toggle');
let html = fill(body, vals);
html = html.replace(/<sc-[^>]*>|<\/sc-[^>]*>/g, '');
html = html.replace(/>(View &gt;|View >)<\/div>/g, '><span data-view-label>View &gt;</span></div>');
html = html.replace(/ target="_blank"/g, '');
main.body = fixLinks(html);
const js = `<script>
(function(){
 function open(el,on){var img=el.querySelector('img');
  if(on){el.dataset.open='1';el.style.gridColumn='1 / -1';if(img){img.dataset.h=img.style.cssText;img.style.cssText='width:100%;height:480px;object-fit:contain;background:#0E1A20;display:block'}}
  else{delete el.dataset.open;el.style.gridColumn='';if(img&&img.dataset.h!=null){img.style.cssText=img.dataset.h}}
  var b=el.querySelector('button[data-card-toggle]');if(b)b.textContent=on?'Close \\u00d7':'View >';
  var v=el.querySelector('[data-view-label]');if(v)v.textContent=on?'Close \\u00d7':'View >';}
 document.addEventListener('click',function(e){
  var b=e.target.closest('[data-card-toggle]');
  if(b){var a=b.closest('article');open(a,!a.dataset.open);return}
  var t=e.target.closest('[data-tile-toggle]');
  if(t&&!e.target.closest('a')){var it=t.parentElement;open(it,!it.dataset.open)}
 });
 var tt=document.getElementById('to-top');
 if(tt){var f=function(){var on=window.scrollY>400;tt.style.opacity=on?'1':'0';tt.style.pointerEvents=on?'auto':'none'};window.addEventListener('scroll',f,{passive:true});f();}
})();
</script>`;
main.og = OG['index.html'];
fs.writeFileSync('index.html', slim(page(main, '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>', js), 2));

for (const [src, out] of [['Project-USData.dc.html', 'us-of-data.html'], ['Project-Arcade.dc.html', 'arcade.html'], ['Project-MMC.dc.html', 'muncie-map-co.html']]) {
  const p = parts(read(src));
  p.body = fixLinks(p.body);
  p.og = OG[out];
  fs.writeFileSync(out, slim(page(p, '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'), 1));
}
console.log('built');
