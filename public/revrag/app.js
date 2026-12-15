const $ = (s) => document.querySelector(s);
const { Art, scenes, calm } = window.Pixel;
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? ms / 4 : ms));
const cell = () => (innerWidth < 821 ? 3 : 4);

// A field with a third value is the one the customer is stuck on.
// The result figures are the ones RevRag publishes on revrag.ai.
const people = [
  { tab: 'Loan', who: 'Ananya', stuck: 'Ananya can’t get past the PAN check.', app: 'Lendwise', title: 'Loan for the trip home', fields: [['Amount', '₹60,000 over 12 months'], ['Name on PAN', 'Ananya R', 'Ananya Rao']],
    err: 'This name doesn’t match your PAN card.', cta: 'Send application', says: 'Your PAN card says Ananya Rao. Shall I correct the name and carry on?', yes: 'Yes, correct it',
    done: 'Application sent', after: 'Ananya will hear back in the app.', num: '15 to 20%', label: 'more loan applications completed' },
  { tab: 'Card', who: 'Kabir', stuck: 'Kabir’s card payment was declined.', app: 'Compass Cards', title: 'Payment declined', fields: [['Toy shop', '₹2,499'], ['Online payments', 'Switched off', 'On, up to ₹25,000']],
    err: 'Turn on online payments to use this card.', cta: 'Pay again', says: 'Online payments are off on your new card. Switch them on with a ₹25,000 limit?', yes: 'Yes, switch them on',
    done: 'Payment went through', after: 'The card is active, and the present is on its way.', num: '20%', label: 'higher card activation within days' },
  { tab: 'Insurance', who: 'Meera', stuck: 'Meera’s health cover is about to lapse.', app: 'My Policies', title: 'Renew your health cover', fields: [['Covers', 'Two adults, two children'], ['Cover ends', '20 December 2026', '20 December 2027']],
    err: 'Five days left to renew.', cta: 'Renew', says: 'If this lapses you lose your no-claim bonus. Shall I renew it for another year?', yes: 'Yes, renew it',
    done: 'Cover renewed', after: 'The whole family is covered for another year.', num: '25%', label: 'higher renewal conversion' },
  { tab: 'Investing', who: 'Dev', stuck: 'Dev stopped before setting up a SIP.', app: 'Sprout', title: 'Set up your first SIP', fields: [['Fund', 'The one you picked'], ['Every month', 'Not set', '₹500']],
    err: 'Enter an amount to carry on.', cta: 'Start SIP', says: 'This is the amount that goes in each month. You said ₹500. Shall I put that in?', yes: 'Yes, put it in',
    done: 'First SIP is set up', after: 'You can change it from the home screen.', num: '15%', label: 'higher SIP setup rate' },
  { tab: 'Account', who: 'Joseph', stuck: 'Joseph’s address photo came out blurry.', app: 'Rapid Bank', title: 'Open your account', fields: [['Name', 'Joseph Mathew'], ['Address proof', 'Photo too blurry', 'Clear photo added']],
    err: 'We couldn’t read this photo.', cta: 'Open account', says: 'The page moved a little. Lay it flat near a light and I’ll take it again.', yes: 'OK, take it',
    done: 'Account opened', after: 'No trip to the branch needed.', num: '15%', label: 'more account openings completed' },
];
const PLAY = '<svg class="ico" viewBox="0 0 9 9" aria-hidden="true"><path d="M1 0h1v1h2v1h2v1h2v1h1v1H8v1H6v1H4v1H2v1H1z"/></svg>';

/* hero: five customers, five carriages */
const riding = { lit: people.map(() => true), pick: -1, off: calm ? 0 : -.95, moving: !calm };
const heroArt = new Art($('#hero-art'), cell, scenes.hero, riding);
const tabs = $('#who'), lit = new Set();
let heroJob = 0, journey = 0;
people.forEach((p, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.setAttribute('role', 'tab'); b.id = `who-${i}`; b.textContent = p.who; b.setAttribute('aria-controls', 'ticket');
  b.onclick = () => pick(i);
  b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: 4 }[e.key]; if (d) { pick((i + d) % 5); tabs.children[(i + d) % 5].focus(); } };
  tabs.append(b);
});
const nextUp = () => people.findIndex((_, n) => !lit.has(n));
function select(i) {
  [...tabs.children].forEach((b, n) => { b.setAttribute('aria-selected', n === i); b.tabIndex = n === i ? 0 : -1; b.classList.toggle('home', lit.has(n)); });
  $('#ticket').setAttribute('aria-labelledby', `who-${i}`);
}
function ticket(text, label, fn) {
  $('#ticket-text').textContent = text;
  const b = $('#ticket-go'); b.disabled = !label; b.innerHTML = label ? PLAY + label : 'Working'; b.onclick = fn ?? null;
}
function pick(i) {
  heroJob++; riding.pick = i; select(i);
  const p = people[i], n = nextUp();
  if (!lit.has(i)) ticket(p.stuck, `Help ${p.who}`, () => help(i));
  else if (n >= 0) ticket(`${p.done}. ${p.who} is back on board.`, `Next, ${people[n].who}`, () => pick(n));
  else ticket('Everyone’s on the way. Merry Christmas!', 'Start again', restart);
  riding.lit = people.map((_, k) => lit.has(k)); if (calm) heroArt.draw();
}
async function help(i) {
  journey++; riding.off = 0; riding.moving = false; pick(i);
  const me = ++heroJob;
  ticket('The agent is on it.'); await wait(850); if (me !== heroJob) return;
  lit.add(i); pick(i); syncDemo(i);
  $('#ticket-go').focus({ preventScroll: true });
  if (lit.size === people.length) depart();
}
async function roll(from, to, secs) { // moves the train, easing in and out; false if something interrupted it
  const start = performance.now(), me = journey; riding.moving = true;
  for (;;) {
    if (me !== journey) return false;
    const u = Math.min(1, (performance.now() - start) / secs / 1000); riding.off = from + (to - from) * (u * u * (3 - 2 * u));
    if (u === 1) { riding.moving = false; return true; }
    await new Promise(requestAnimationFrame);
  }
}
async function depart() { // all aboard: off to the right, round again, and back into the station
  if (calm) return;
  const me = ++journey; await wait(700);
  if (me === journey && await roll(0, 1.05, 4.5)) await roll(-.95, 0, 4);
}
function restart() { journey++; riding.off = 0; riding.moving = false; lit.clear(); pick(0); show(0); }
(async () => { // opening: the train pulls in lit, then the customers drop off one by one
  if (calm) return pick(0);
  select(0); ticket(people[0].stuck, `Help ${people[0].who}`, () => help(0));
  const me = heroJob; if (!await roll(-.95, 0, 2.6)) return; await wait(500);
  for (const i of [3, 1, 4, 2, 0]) { if (me !== heroJob) return; riding.lit[i] = false; await wait(210); }
  if (me === heroJob) pick(0);
})();

/* three cards: what the agent notices */
[
  ['screen', 'About to leave', 'Check the payment', 'Sorted', 'Tap again', 'Four quick taps and a long pause mean someone is about to give up. It asks, “Shall I check why before you try again?”', 'It found the problem, fixed it on the same screen, and the payment went through.'],
  ['voice', 'Frustrated', 'Reply calmly', 'Calmer', 'Play it again', '“It failed again!” A fast, tense voice gets a short answer: “That’s annoying. I’m retrying your payment now.”', 'It keeps its answers short and steady until the voice on the other end settles.'],
  ['face', 'Unsure', 'Explain the rate', 'Happy', 'Show the frown', 'With the camera on, a frown at a loan offer means it’s time to slow down and explain the rate.', 'A smile means it’s time to move: “Glad you like it. Want me to lock in this rate?”'],
].forEach(([id, a, doA, b, doB, textA, textB]) => {
  const el = $(`#card-${id}`), state = { on: false }, art = new Art(el.querySelector('canvas'), 4, scenes[id], state), btn = el.querySelector('button'), tag = el.querySelector('.state');
  const set = () => { tag.textContent = state.on ? b : a; tag.className = 'state ' + (state.on ? 'good' : 'bad'); btn.innerHTML = (state.on ? doB : doA) + PLAY; el.querySelector('.about').textContent = state.on ? textB : textA; if (calm) art.draw(); };
  btn.onclick = () => { state.on = !state.on; set(); }; set();
});

/* demo: watch the agent finish the step */
new Art($('#room-art'), 4, scenes.room);
const tap = $('#tap'); let run = 0, demo = 0;
function point(el, side = .5) { // moves the agent's fingertip to something on the screen
  const s = tap.parentElement.getBoundingClientRect(), r = el.getBoundingClientRect();
  tap.style.translate = `${Math.round(r.left - s.left + r.width * side)}px ${Math.round(r.top - s.top + r.height / 2)}px`;
}
const bar = (n) => `<div class="steps" aria-hidden="true">${[1, 2, 3, 4, 5].map((s) => `<i${s <= n ? ' class="on"' : ''}></i>`).join('')}</div>`;
const status = (text, cls) => { const s = $('#demo-status'); s.textContent = text; s.className = `state ${cls}`; };
function agent(text, label, fn) {
  const b = $('#agent-go'); $('#agent-text').textContent = text; $('#agent-step').textContent = `Customer ${demo + 1} of 5`;
  b.disabled = !label; b.innerHTML = label ? PLAY + label : 'Working'; b.onclick = fn ?? null;
}
function show(i) {
  run++; demo = i; tap.className = 'tap';
  const p = people[i]; $('#app-name').textContent = p.app; $('#app-tab').textContent = p.tab;
  if (lit.has(i)) return finish(i);
  $('#app').innerHTML = `${bar(4)}<h4>${p.title}</h4>${p.fields.map((f, n) => `<div class="field${f[2] ? ' bad' : ''}" data-i="${n}"><small>${f[0]}</small><b>${f[1]}</b></div>`).join('')}<p class="err">${p.err}</p><div class="cta">${p.cta}</div>`;
  status('Stuck at step 4 of 5', 'bad');
  agent(p.says, p.yes, () => fix(i));
}
async function fix(i) {
  const p = people[i], me = ++run;
  agent('On it. Watch the screen.');
  const n = p.fields.findIndex((f) => f[2]), el = $(`.field[data-i="${n}"]`), b = el.querySelector('b'), cta = $('.cta');
  point($('#app h4'), .9); tap.className = 'tap show'; await wait(140); if (me !== run) return;
  point(el, .86); await wait(620); if (me !== run) return;
  tap.classList.add('press'); el.className = 'field fixing'; b.textContent = ''; await wait(240); if (me !== run) return;
  for (const ch of p.fields[n][2]) { b.textContent += ch; await wait(42); if (me !== run) return; }
  el.className = 'field ok'; $('.err').style.visibility = 'hidden'; cta.classList.add('on'); tap.classList.remove('press');
  await wait(280); if (me !== run) return;
  point(cta); await wait(620); if (me !== run) return;
  tap.classList.add('press'); await wait(420); if (me !== run) return;
  tap.className = 'tap'; lit.add(i); pick(i); finish(i); $('#agent-go').focus({ preventScroll: true });
  if (lit.size === people.length) { // the train leaves once the hero is back in view
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); if (lit.size === people.length) depart(); } }, { threshold: .4 }); seen.observe($('#hero-art'));
  }
}
function finish(i) {
  const p = people[i], n = nextUp();
  $('#app').innerHTML = `${bar(5)}<h4>${p.done}</h4><p class="after">${p.after}</p><p class="num"><b>${p.num}</b>${p.label}, according to RevRag</p>`;
  status('Made it to the last screen', 'good');
  if (n >= 0) agent(people[n].stuck, `Next, ${people[n].who}`, () => { show(n); pick(n); });
  else agent('That’s everyone. Merry Christmas!', 'Start again', restart);
}
function syncDemo(i) { if (lit.has(demo)) { const n = nextUp(); show(n >= 0 ? n : i); } }
show(0);

/* follow-up: one train, four stops */
const line = { at: 0 }, lineArt = new Art($('#line-art'), () => (innerWidth < 560 ? 2 : 4), scenes.stops, line), stopsEl = [...$('#stops').children];
const goStop = (n) => {
  line.at = n; stopsEl.forEach((s, i) => s.classList.toggle('now', i === n));
  $('#line-state').textContent = stopsEl[n].dataset.say; $('#line-go').innerHTML = (n === 3 ? 'Back to the start' : 'Next stop') + PLAY; if (calm) lineArt.draw();
};
$('#line-go').onclick = () => goStop((line.at + 1) % 4); goStop(0);

/* wreath, closing scene and the board at the very bottom */
new Art($('#wreath-art'), 4, scenes.wreath);
new Art($('#close-art'), cell, scenes.close, { lit: people.map(() => true), pick: -1, off: 0 });
const board = () => {
  const d = new Date(), time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
  const today = new Date(d.getFullYear(), d.getMonth(), d.getDate()), past = d.getMonth() === 11 && d.getDate() > 25;
  const days = Math.round((new Date(d.getFullYear() + past, 11, 25) - today) / 864e5);
  $('#board').textContent = `Bengaluru, ${time}`; $('#days').textContent = days === 0 ? 'Merry Christmas!' : `${days} ${days === 1 ? 'day' : 'days'} to Christmas`;
};
board(); setInterval(board, 15000);
