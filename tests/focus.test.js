// New in this round: no more shields, louder quiet-P nudges, quick add, squeeze sessions,
// projects, evening mode and tomorrow's first move.
const { BASE, launch, makeChecker } = require('./helpers');
const { check, done } = makeChecker();
const URL = BASE + '/index.html';
const TODAY = '2026-03-10';

(async () => {
  const browser = await launch();
  const ent = (date, p, extra = {}) => ({ id: `${date}-${p}-${Math.random().toString(36).slice(2, 6)}`, date, p, text: `${p} thing`, done: true, ...extra });
  const ALL = ['payday', 'play', 'pain', 'partnership', 'physical', 'passion'];
  const fullDay = d => ALL.map(p => ent(d, p));
  const base = () => ({
    entries: [
      ...fullDay('2026-03-04'), ...fullDay('2026-03-05'),
      ent('2026-03-09', 'payday'), ent('2026-03-09', 'play'), ent('2026-03-09', 'pain'), ent('2026-03-09', 'partnership'), ent('2026-03-09', 'physical'),
      { id: 'late', date: '2026-03-08', p: 'pain', text: 'File my taxes', done: false, planned: true },
    ], wild: {}, reviews: {}, passionFrom: '2026-03-01',
  });
  async function open(st, at = TODAY + 'T12:00:00', ctx) {
    ctx = ctx || await browser.newContext({ serviceWorkers: 'block' });
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date(at));
    await page.addInitScript(s => { if (!localStorage.getItem('fivePs.v1')) localStorage.setItem('fivePs.v1', s); }, JSON.stringify(st));
    await page.goto(URL);
    return { ctx, page, errs };
  }
  const S = (page, fn) => page.evaluate(fn);

  // ---------- shields are gone ----------
  let { ctx, page, errs } = await open(base());
  check('no shield stat in the header', (await page.locator('#shields').count()) === 0 && !(await page.locator('header').innerText()).includes('shield'));
  check('a missed day resets the streak (no shield saves it)', await S(page, () => stats(hitsByDate()).streak) === 0, await S(page, () => JSON.stringify(stats(hitsByDate()))));
  check('best streak is still remembered', await S(page, () => stats(hitsByDate()).best) === 2);
  check('heatmap legend no longer mentions shields', !(await page.locator('#heatLegend').innerText()).toLowerCase().includes('shield'));

  // ---------- quiet P's are hard to miss ----------
  check('the quiet P card glows and comes first', await page.locator('.pcard').first().getAttribute('data-card') === 'passion' && await page.locator('.pcard.quiet').count() === 1);
  check('...with a QUIET badge', (await page.locator('.pcard.quiet .qbadge').innerText()).includes('QUIET 5 DAYS'), await page.locator('.pcard.quiet .qbadge').innerText());
  const nb = await page.locator('#nudge').innerText();
  check('urgent nudge (5+ days) pushes harder', nb.includes('Don’t let it become 6'), nb);
  check('nudge offers to start right now', await page.locator('[data-nudgefocus="passion"]').isVisible());
  await page.click('[data-nudgeclose]');
  check('"Later" hides it', !(await page.locator('#nudge').isVisible()));
  await page.reload();
  check('...still hidden on reload soon after', !(await page.locator('#nudge').isVisible()));
  await page.clock.setFixedTime(new Date(TODAY + 'T15:30:00'));
  await page.reload();
  check('...but back 3 hours later, not tomorrow', await page.locator('#nudge').isVisible());
  await page.click('[data-nudgefocus="passion"]');
  check('"Do it now" opens a squeeze session on the idea', await page.locator('#focus').isVisible() && await S(page, () => run.p === 'passion' && IDEAS.passion.includes(run.text)));
  await page.click('[data-fcancel]');
  check('"Not now" closes it without logging anything', !(await page.locator('#focus').isVisible()) && await S(page, () => state.entries.length) === 18);
  check('no page errors', errs.length === 0, errs.join('|'));
  await ctx.close();

  // ---------- quick add + squeeze session on a catch-up item ----------
  ({ ctx, page, errs } = await open(base()));
  await page.selectOption('[data-keep="qP"]', 'payday');
  await page.fill('[data-keep="q"]', 'Send the proposal');
  await page.press('[data-keep="q"]', 'Enter');
  check('quick add plans it for today', await S(page, () => state.entries.some(e => e.date === '2026-03-10' && e.text === 'Send the proposal' && e.p === 'payday' && e.done === false)));
  check('...and it shows in the Today list', (await page.locator('#todo .hitem.tday').innerText()).includes('Send the proposal'));
  check('...and in the Payday card with a ▶ button', await page.locator('.pcard[data-card="payday"] [data-fentry]').count() === 1);

  await page.locator('#todo .hitem.over [data-fentry]').click();
  check('▶ Start asks how much energy you have', (await page.locator('#focus').innerText()).includes('Tired counts') && await page.locator('[data-fmins]').count() === 3);
  await page.click('[data-fmins="5"]');
  check('the timer runs', (await page.locator('#fTime').innerText()) === '5:00', await page.locator('#fTime').innerText());
  await page.reload();
  check('a running session survives a reload', await page.locator('#focus').isVisible() && await S(page, () => run.phase === 'run'));
  await page.clock.setFixedTime(new Date(TODAY + 'T12:05:01'));
  await S(page, () => tickFocus());
  check('when time is up it asks how it went', (await page.locator('#focus').innerText()).includes('5 minutes squeezed'), await page.locator('#focus').innerText());
  await page.click('[data-ffinish]');
  check('"Finished it" logs the catch-up item as done today', await S(page, () => state.entries.some(e => e.date === '2026-03-10' && e.text === 'File my taxes' && e.done === true)));
  check('...it leaves the catch-up list', (await page.locator('#todo .hitem.over').count()) === 0);
  check('...focus minutes are counted', await S(page, () => state.focus['2026-03-10']) === 5);
  check('...and a toast confirms it', (await page.locator('#toast').innerText()).includes('File my taxes'));
  check('no session left behind', !(await page.locator('#focus').isVisible()) && await S(page, () => localStorage.getItem('fivePs.focusRun')) === null);

  // stop early: progress still counts
  await page.locator('#todo .hitem.tday [data-fentry]').click();
  await page.click('[data-fmins="25"]');
  await page.clock.setFixedTime(new Date(TODAY + 'T12:13:00'));
  await page.click('[data-fstop]');
  check('stopping early logs the minutes as progress under that P', await S(page, () => state.entries.some(e => e.text === '⏱ 8 min on: Send the proposal' && e.p === 'payday' && e.done)));
  check('...but the task itself stays on the list', (await page.locator('#todo .hitem.tday').innerText()).includes('Send the proposal'));
  check('no page errors', errs.length === 0, errs.join('|'));
  await ctx.close();

  // ---------- repeatedly missed -> break it into a project ----------
  const chain = base();
  chain.entries.push({ id: 'c1', date: '2026-03-02', p: 'payday', text: 'Build the website', done: false, planned: true, carried: '2026-03-04' },
    { id: 'c2', date: '2026-03-04', p: 'payday', text: 'Build the website', done: false, planned: true, from: 'c1', carried: '2026-03-07' },
    { id: 'c3', date: '2026-03-07', p: 'payday', text: 'Build the website', done: false, planned: true, from: 'c2' });
  ({ ctx, page, errs } = await open(chain));
  const row = page.locator('#todo .hitem.over').filter({ hasText: 'Build the website' });
  check('items you keep pushing are flagged', (await row.innerText()).includes('missed 3×'), await row.innerText());
  await row.locator('[data-todoproj]').click();
  check('"Break it into steps" turns it into a project', await S(page, () => state.projects.length === 1 && state.projects[0].name === 'Build the website' && state.projects[0].p === 'payday'));
  check('...and takes it off the catch-up list', (await page.locator('#todo .hitem.over').filter({ hasText: 'Build the website' }).count()) === 0);
  check('...with the cursor in the first-step box', await S(page, () => document.activeElement.dataset.keep === 'st-' + state.projects[0].id));
  check('history says what happened to it', await S(page, () => itemHtml(state.entries.find(e => e.id === 'c3'), todayStr(), true).includes('turned into a project')));
  await page.keyboard.type('Pick a domain name'); await page.keyboard.press('Enter');
  await page.keyboard.type('Write the home page'); await page.keyboard.press('Enter');
  check('steps are added in order', await S(page, () => state.projects[0].steps.map(s => s.text).join('|')) === 'Pick a domain name|Write the home page');
  check('the next step is shown', (await page.locator('.proj .next').innerText()).includes('Pick a domain name'));
  await page.click('.proj [data-stepdone]');
  check('finishing a step logs it under the project\'s P', await S(page, () => state.entries.some(e => e.date === '2026-03-10' && e.p === 'payday' && e.text === '📁 Build the website: Pick a domain name' && e.done)));
  check('progress moves on', (await page.locator('.proj .projhead').innerText()).includes('1/2') && (await page.locator('.proj .next').innerText()).includes('Write the home page'));
  await page.click('.proj [data-fstep]'); await page.click('[data-fmins="10"]'); await page.click('[data-ffinish]');
  check('finishing the last step (via a session) finishes the project', await S(page, () => state.projects[0].done === '2026-03-10'));
  check('...and it moves to the Finished line', (await page.locator('#projects').innerText()).includes('Finished: 💰 Build the website'));
  // new project from the form
  await page.fill('[data-keep="np"]', 'Learn guitar'); await page.selectOption('[data-keep="npP"]', 'passion'); await page.press('[data-keep="np"]', 'Enter');
  check('a project can be added directly', await S(page, () => state.projects.some(p => p.name === 'Learn guitar' && p.p === 'passion' && !p.done)));
  await page.locator('.proj').filter({ hasText: 'Learn guitar' }).locator('[data-projdel]').click();
  check('...and deleted', await S(page, () => !state.projects.some(p => p.name === 'Learn guitar')));
  await page.reload();
  check('projects persist across a reload', await S(page, () => state.projects.length === 1 && state.projects[0].steps.length === 2));
  check('no page errors', errs.length === 0, errs.join('|'));
  await ctx.close();

  // ---------- evening mode ----------
  ({ ctx, page, errs } = await open(base()));
  check('evening card is hidden at noon', !(await page.locator('#evening').isVisible()));
  await ctx.close();
  ({ ctx, page, errs } = await open(base(), TODAY + 'T20:30:00'));
  const ev = page.locator('#evening');
  check('evening card shows after 19:00', await ev.isVisible() && (await ev.innerText()).includes('Win the evening'));
  check('...with up to three things to start', (await ev.locator('[data-fpick]').count()) === 3);
  check('...a catch-up item and a missing P are among them', /File my taxes/.test(await ev.innerText()) && /Passion isn’t squeezed yet/.test(await ev.innerText()), await ev.innerText());
  await ev.locator('[data-fpick]').first().click(); await page.click('[data-fmins="5"]');
  await page.clock.setFixedTime(new Date(TODAY + 'T20:36:00'));
  await S(page, () => tickFocus()); await page.click('[data-fstop]');
  check('a 5-minute session in the evening wins it', await S(page, () => state.evenings['2026-03-10'] === true) && (await ev.innerText()).includes('Evening won'));
  check('...and the toast says so', (await page.locator('#toast').innerText()).includes('Evening won'));
  check('the header counts evenings won', (await ev.locator('h2').innerText()).includes('1 evening won'));
  // tomorrow's first move
  await page.fill('[data-keep="fm"]', 'Call the bank'); await page.selectOption('[data-keep="fmP"]', 'pain'); await page.press('[data-keep="fm"]', 'Enter');
  check('tomorrow\'s first move is saved', await S(page, () => JSON.stringify(state.firstMove['2026-03-11'])) === JSON.stringify({ text: 'Call the bank', p: 'pain', done: false }));
  check('...and shown in the evening card', /tomorrow starts with/i.test(await ev.innerText()));
  // evening mode can be turned off
  await page.click('#eveBtn');
  check('evening mode can be switched off', !(await ev.isVisible()) && (await page.locator('#eveBtn').innerText()).includes('off'));
  await page.click('#eveBtn');
  check('no page errors', errs.length === 0, errs.join('|'));
  // next morning
  await page.clock.setFixedTime(new Date('2026-03-11T08:00:00'));
  await page.reload();
  check('next morning the first move is at the top of the to-do', (await page.locator('#todo .firstmove').innerText()).includes('Call the bank'));
  await page.click('#todo [data-fmdone]');
  check('marking it done logs it and clears it', await S(page, () => state.firstMove['2026-03-11'].done === true && state.entries.some(e => e.date === '2026-03-11' && e.text === 'Call the bank' && e.p === 'pain' && e.done)) && await page.locator('#todo .firstmove').count() === 0);
  await ctx.close();

  // Play unlock when Play isn't done yet
  const noPlay = base(); noPlay.evenings = { '2026-03-10': true };
  ({ ctx, page, errs } = await open(noPlay, TODAY + 'T21:00:00'));
  await page.click('[data-eveplay]');
  check('"Log my downtime as Play" adds a Play win', await S(page, () => state.entries.some(e => e.date === '2026-03-10' && e.p === 'play' && e.done)));
  await ctx.close();

  // ---------- bad imported data can't break the new sections ----------
  const junk = base();
  Object.assign(junk, { projects: [null, { id: 'x', name: 'ok', p: 'play', steps: [null, { id: 's', text: 'step' }, 5] }, { id: 'y', name: 'bad p', p: 'nope', steps: [] }, 'str'],
    focus: [], evenings: 'yes', firstMove: { '2026-03-10': { text: 7 } } });
  ({ ctx, page, errs } = await open(junk));
  check('damaged projects are dropped, good ones kept', await S(page, () => state.projects.length === 1 && state.projects[0].steps.length === 1));
  check('damaged first move is ignored', await page.locator('#todo .firstmove').count() === 0);
  check('no page errors with damaged data', errs.length === 0, errs.join('|'));
  await ctx.close();

  // old saves (no projects etc.) load fine
  ({ ctx, page, errs } = await open({ entries: [ent('2026-03-09', 'play')], wild: {}, reviews: {}, passionFrom: '2026-03-01' }));
  check('an old save without the new fields loads', await S(page, () => Array.isArray(state.projects) && typeof state.firstMove === 'object') && errs.length === 0, errs.join('|'));
  await ctx.close();

  await browser.close();
  process.exit(done());
})().catch(e => { console.error('CRASHED', e.message); process.exit(2); });
