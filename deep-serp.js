// Google results past page 3, signed out.
// Open results page 3, press F12, paste this in the Console. See README.md.
(async () => {
  const FROM = 3; // after a CAPTCHA, set this to the page it stopped at
  const TO = 10;

  // 1. Page 3 links to page 4. That link carries the tokens we need (ei, sstk).
  const onPage3 = new URL(location).searchParams.get('start') === '20';
  const next = document.querySelector('a[href*="/search?"][href*="start=30"]');
  if (!onPage3 || !next) return console.log('Open results page 3 first, then run this again.');

  // Title and site of each result, in order.
  const text = html => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').trim();
  const results = html => html
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, '')
    .split(/<h3[^>]*>/).slice(1)
    .map(part => {
      const title = text(part.split('</h3>')[0]);
      const site = part.match(/<cite[^>]*>([\s\S]*?)<\/cite>/);
      return title && `${title} | ${site ? text(site[1]).split(/[ ›]/)[0] : '-'}`;
    })
    .filter(Boolean);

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

    console.log(`PAGE ${page}\n` + list.map((r, i) => `${i + 1}. ${r}`).join('\n'));

    // 3. Page 3 is not blocked, so it shows how close the loader is to the normal page.
    if (page === 3) {
      const shown = results(document.querySelector('#rso').outerHTML);
      console.log(`CHECK: ${list.filter(r => shown.includes(r)).length} of ${shown.length} results match the page on screen, same order: ${JSON.stringify(list) === JSON.stringify(shown)}`);
    }
    await new Promise(done => setTimeout(done, 6000 + Math.random() * 6000)); // slow down, or you get a CAPTCHA
  }
})();
