// Google results past page 3, signed out.
// Open results page 3, press F12, paste this in the Console. See README.md.
(async () => {
  const FROM = 3; // after a CAPTCHA, set this to the page it stopped at
  const TO = 10;

  // 1. Page 3 links to page 4. That link carries the tokens we need (ei, sstk).
  const onPage3 = new URL(location).searchParams.get('start') === '20';
  const next = document.querySelector('a[href*="/search?"][href*="start=30"]');
  if (!onPage3 || !next) return console.log('Open results page 3 first, then run this again.');

  // Title, site and link of each result, in order. Signed out, Google gives a /goto link, not the real address.
  const text = html => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').trim();
  const results = html => {
    const parts = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').split(/<h3[^>]*>/);
    return parts.slice(1).map((part, i) => {
      const title = text(part.split('</h3>')[0]);
      const cite = text((part.match(/<cite[^>]*>([\s\S]*?)<\/cite>/) || ['', ''])[1]);
      const site = cite.startsWith('http') ? cite.split(/[ ›]/)[0] : 'video or social post';
      const href = [...parts[i].matchAll(/<a [^>]*href="([^"]+)"/g)].pop();
      return { name: `${title} | ${site}`, title, link: href ? new URL(text(href[1]), 'https://www.google.com').href : '' };
    }).filter(r => r.title);
  };
  const names = list => list.map(r => r.name);

  for (let page = FROM; page <= TO; page++) {
    // 2. Same link, but asked for the way Google's own "More results" loader does.
    const start = (page - 1) * 10;
    const url = new URL(next.href);
    const id = `srp_${url.searchParams.get('ei')}_1${start}`;
    url.searchParams.set('start', start);
    url.searchParams.set('asearch', 'arc');
    url.searchParams.set('cs', '1');
    url.searchParams.set('yv', '3');
    url.searchParams.set('async', `arc_id:${id},ffilt:all,ve_name:MoreResultsContainer,use_ac:false,inf:1,_id:arc-${id},_pms:s,_fmt:pc`);

    const response = await fetch(url);
    if (response.url.includes('/sorry/')) return console.log(`CAPTCHA at page ${page}. Solve it here, go back to page 3, set FROM = ${page} and run again:\n${response.url}`);
    const list = results(await response.text());
    if (!list.length) return console.log(`Page ${page}: no results. Google ran out, or closed this path.`);

    console.log(`PAGE ${page}\n` + list.map((r, i) => `${i + 1}. ${r.name}\n   ${r.link}`).join('\n'));

    // 3. Page 3 is not blocked, so it shows how close the loader is to the normal page.
    if (page === 3) {
      const shown = names(results(document.querySelector('#rso').outerHTML));
      console.log(`CHECK: ${list.filter(r => shown.includes(r.name)).length} of ${shown.length} results match the page on screen, same order: ${JSON.stringify(names(list)) === JSON.stringify(shown)}`);
    }
    await new Promise(done => setTimeout(done, 6000 + Math.random() * 6000)); // slow down, or you get a CAPTCHA
  }
})();
