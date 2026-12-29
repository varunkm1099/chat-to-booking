// The playable chat. Everything runs in the visitor's browser: no messages are sent anywhere.
// Answers and field names are stored in English and only translated when shown (D), so the logic is the same in both languages.
import { lang, L, onLang, missing } from './i18n.js';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const o = (l, p = 0, x) => ({ l, p, ...x });
const BOOK = { book: true }, PERSON = { person: true };

const WORDS = {
  'Real estate': 'Immobilien', 'Dental clinic': 'Zahnarztpraxis', Restaurant: 'Restaurant', 'Car dealer': 'Autohaus', 'Hair salon': 'Friseursalon',
  'Example dental clinic': 'Beispiel Zahnarztpraxis', 'Example restaurant': 'Beispiel Restaurant', 'Example car dealer': 'Beispiel Autohaus', 'Example hair salon': 'Beispiel Friseursalon',
  Viewing: 'Besichtigung', Appointment: 'Termin', Table: 'Tisch', 'Test drive': 'Probefahrt', 'With a person': 'Übergeben',
  'Looking to': 'Möchte', Rent: 'Mieten', Buy: 'Kaufen', Budget: 'Budget', 'Up to €1,600': 'Bis 1.600 €', 'Up to €2,500': 'Bis 2.500 €', 'Up to €400,000': 'Bis 400.000 €', 'Up to €800,000': 'Bis 800.000 €',
  Moving: 'Einzug', 'Within 2 months': 'In den nächsten 2 Monaten', Later: 'Später', 'Just looking': 'Ich schaue nur', 'Interested in': 'Interesse an',
  '2-room flat, 52 m²': '2-Zimmer-Wohnung, 52 m²', '3-room flat, 82 m²': '3-Zimmer-Wohnung, 82 m²', 'Attic flat, 49 m²': 'Dachwohnung, 49 m²', 'Loft flat, 103 m²': 'Loft-Wohnung, 103 m²',
  'Book a viewing': 'Besichtigung buchen', 'Talk to a person': 'Mit einem Menschen sprechen',
  Reason: 'Anliegen', 'Check-up and cleaning': 'Kontrolle und Zahnreinigung', Toothache: 'Zahnschmerzen', Whitening: 'Bleaching', Patient: 'Patient', 'New patient': 'Zum ersten Mal hier', 'Existing patient': 'War schon hier', 'Find a time': 'Termin finden', 'Please call me': 'Bitte rufen Sie mich an',
  Guests: 'Gäste', '2 guests': '2 Gäste', '4 guests': '4 Gäste', 'Group of 8 or more': 'Gruppe ab 8 Personen', Evening: 'Abend', Tonight: 'Heute', Friday: 'Freitag', Saturday: 'Samstag', Wishes: 'Wünsche', 'Window table': 'Tisch am Fenster', 'Vegetarian guests': 'Vegetarische Gäste', 'It\'s a birthday': 'Es ist ein Geburtstag', 'Check times': 'Zeiten prüfen',
  'Looking for': 'Sucht', 'New car': 'Neuwagen', 'Used car': 'Gebrauchtwagen', 'Up to €20,000': 'Bis 20.000 €', '€20,000 to €40,000': '20.000 bis 40.000 €', 'Over €40,000': 'Über 40.000 €', 'Trade-in': 'Inzahlungnahme', Yes: 'Ja', No: 'Nein', 'Book a test drive': 'Probefahrt buchen', 'Talk to sales': 'Mit dem Verkauf sprechen',
  Service: 'Leistung', Haircut: 'Haarschnitt', 'Colour and cut': 'Farbe und Schnitt', 'Beard trim': 'Bart trimmen', Stylist: 'Stylist', Mia: 'Mia', Jonas: 'Jonas', 'Anyone is fine': 'Egal, wer', 'Show times': 'Zeiten zeigen', 'I have a question': 'Ich habe eine Frage'
};
const untranslated = new Set();
const D = t => { if (lang !== 'de') return t; if (!(t in WORDS)) { if (!/\d\d:\d\d/.test(t)) untranslated.add(t); return t; } return WORDS[t]; };

// Real estate mirrors the prototype's sample listings, agents and scoring sheet.
const FLATS = {
  'Up to €1,600': { t: () => L('a renovated 2-room flat with balcony, 52 m², €1,550 a month all in, free now.', 'eine renovierte 2-Zimmer-Wohnung mit Balkon, 52 m², 1.550 € Warmmiete, sofort frei.'), f: '2-room flat, 52 m²', a: 'Lena' },
  'Up to €2,500': { t: () => L('a furnished 3-room flat with 2 bathrooms, 82 m², €2,150 a month all in.', 'eine möblierte 3-Zimmer-Wohnung mit 2 Bädern, 82 m², 2.150 € Warmmiete.'), f: '3-room flat, 82 m²', a: 'Daniel' },
  'Up to €400,000': { t: () => L('a 2-room attic flat, 49 m², €325,000. It is currently rented out, so it suits investors.', 'eine 2-Zimmer-Dachwohnung, 49 m², 325.000 €. Sie ist derzeit vermietet und eignet sich daher als Kapitalanlage.'), f: 'Attic flat, 49 m²', a: 'Lena' },
  'Up to €800,000': { t: () => L('a loft-style 3-room flat, 103 m², €779,000, in a renovated building.', 'eine 3-Zimmer-Wohnung im Loft-Stil, 103 m², 779.000 €, in einem sanierten Gebäude.'), f: 'Loft flat, 103 m²', a: 'Daniel' }
};
// Daniel, like in the prototype's sample data, only speaks English, so German chats go to Lena.
const agent = s => (lang === 'de' ? 'Lena' : (FLATS[s.Budget] || { a: 'Lena' }).a);
const WEEK = { Lena: [1, 2, 3, 4, 5], Daniel: [2, 3, 4, 5, 6] };

const BIZ = {
  estate: {
    tab: 'Real estate', name: 'MainQuartier Immobilien', a: 'MQ', what: 'Viewing', max: s => s['Looking to'] === 'Buy' ? 11 : 9, hot: 7, warm: 4,
    who: agent, days: s => WEEK[agent(s)],
    steps: [
      { q: () => L('Hi! I\'m the AI assistant of MainQuartier Immobilien in Frankfurt. Do you want to rent or buy?', 'Hallo! Ich bin der KI-Assistent von MainQuartier Immobilien in Frankfurt. Möchten Sie mieten oder kaufen?'), key: 'Looking to', opts: [o('Rent'), o('Buy')] },
      { q: s => s['Looking to'] === 'Rent' ? L('Great. What is your monthly budget, all in?', 'Gerne. Wie hoch darf die Warmmiete im Monat sein?') : L('Great. What is your budget?', 'Gerne. Wie hoch ist Ihr Budget?'), key: 'Budget', opts: s => s['Looking to'] === 'Rent' ? [o('Up to €1,600', 3), o('Up to €2,500', 3)] : [o('Up to €400,000', 3), o('Up to €800,000', 3)] },
      { q: () => L('And when would you like to move?', 'Und wann möchten Sie einziehen?'), key: 'Moving', opts: [o('Within 2 months', 2), o('Later'), o('Just looking')] },
      { q: s => L('I have a match: ', 'Das passt zu Ihnen: ') + FLATS[s.Budget].t() + L(' Would you like to see it?', ' Möchten Sie sie besichtigen?'), key: 'Interested in', val: s => FLATS[s.Budget].f, opts: [o('Book a viewing', 2, BOOK), o('Talk to a person', 0, PERSON)] }
    ],
    intro: s => L(`These times are free in ${agent(s)}'s calendar:`, `Diese Zeiten sind in ${agent(s)}s Kalender frei:`), times: ['11:00', '16:30', '10:00'],
    done: (t, s) => L(`Booked! ${t} with ${agent(s)}. I'll send you the exact address now. Would you like a calendar invite by email?`, `Gebucht! ${t} Uhr mit ${agent(s)}. Die genaue Adresse schicke ich Ihnen jetzt. Möchten Sie eine Kalendereinladung per E-Mail?`),
    tricks: () => [
      [L('Ask for a flat that doesn\'t exist', 'Nach einem Objekt fragen, das es nicht gibt'), L('Is the villa with the pool still free?', 'Ist die Villa mit Pool noch frei?'), L('I don\'t have a villa with a pool in our listings, so I can\'t offer you one. I can only show you what we really have.', 'Eine Villa mit Pool haben wir nicht im Angebot, daher kann ich Ihnen keine anbieten. Ich zeige Ihnen nur, was wir wirklich haben.')],
      [L('Ask for the address early', 'Zu früh nach der Adresse fragen'), L('What\'s the exact address?', 'Wie ist die genaue Adresse?'), L('Our flats are close to the main station. You get the exact address as soon as a viewing is booked.', 'Unsere Wohnungen liegen in der Nähe des Hauptbahnhofs. Die genaue Adresse bekommen Sie, sobald eine Besichtigung gebucht ist.')],
      [L('Switch to German', 'Auf Englisch wechseln'), L('Kann ich auch auf Deutsch schreiben?', 'Can I write in English?'), L('Selbstverständlich! Schreiben Sie einfach auf Deutsch weiter, ich antworte Ihnen auf Deutsch.', 'Of course! Just keep writing in English and I\'ll answer in English.')]
    ]
  },
  clinic: {
    tab: 'Dental clinic', name: 'Example dental clinic', a: 'DC', what: 'Appointment', who: () => 'Dr. Weber', days: () => [1, 2, 3, 4, 5],
    steps: [
      { q: () => L('Hi! I\'m the clinic\'s AI assistant. What can we help you with?', 'Hallo! Ich bin der KI-Assistent der Praxis. Wie können wir Ihnen helfen?'), key: 'Reason', opts: [o('Check-up and cleaning', 1), o('Toothache', 3), o('Whitening', 2)] },
      { q: () => L('Have you been to us before?', 'Waren Sie schon einmal bei uns?'), key: 'Patient', opts: [o('New patient', 1), o('Existing patient', 1)] },
      { q: s => s.Reason === 'Toothache' ? L('Sorry you\'re in pain. We keep emergency times every day. Shall I find you one?', 'Das tut mir leid. Wir halten jeden Tag Notfalltermine frei. Soll ich einen für Sie suchen?') : L('Dr. Weber takes about 45 minutes for that. Shall I find you a time?', 'Dafür nimmt sich Dr. Weber etwa 45 Minuten Zeit. Soll ich einen Termin suchen?'), opts: [o('Find a time', 2, BOOK), o('Please call me', 0, PERSON)] }
    ],
    intro: () => L('Dr. Weber is free at:', 'Bei Dr. Weber ist frei:'), times: ['08:30', '16:30', '11:15'], done: t => L(`You're booked: ${t} with Dr. Weber. Please bring your insurance card.`, `Ihr Termin steht: ${t} Uhr bei Dr. Weber. Bitte bringen Sie Ihre Versichertenkarte mit.`)
  },
  food: {
    tab: 'Restaurant', name: 'Example restaurant', a: 'RE', what: 'Table', who: () => L('the restaurant team', 'das Restaurant-Team'),
    steps: [
      { q: () => L('Ciao! I\'m the restaurant\'s AI assistant. How many guests?', 'Ciao! Ich bin der KI-Assistent des Restaurants. Für wie viele Gäste?'), key: 'Guests', opts: [o('2 guests', 1), o('4 guests', 2), o('Group of 8 or more', 3)] },
      { q: () => L('Which evening would you like?', 'An welchem Abend möchten Sie kommen?'), key: 'Evening', opts: [o('Tonight', 2), o('Friday', 2), o('Saturday', 2)] },
      { q: () => L('Anything we should know?', 'Sollten wir noch etwas wissen?'), key: 'Wishes', opts: [o('Window table', 1), o('Vegetarian guests', 1), o('It\'s a birthday', 1)] },
      { q: s => s.Guests === 'Group of 8 or more' ? L('For groups we have a private room with a set menu. Shall I check the times?', 'Für Gruppen haben wir einen eigenen Raum mit festem Menü. Soll ich die Zeiten prüfen?') : L('Noted. Shall I check free tables?', 'Ist notiert. Soll ich nach freien Tischen sehen?'), opts: [o('Check times', 1, BOOK), o('Talk to a person', 0, PERSON)] }
    ],
    intro: s => L(`${s.Evening}, these tables are free:`, `${D(s.Evening)} sind diese Tische frei:`), slots: s => ['18:30', '19:15', '20:30'].map(t => `${D(s.Evening)}, ${t}`), done: t => L(`Your table is booked: ${t}. We look forward to seeing you!`, `Ihr Tisch ist reserviert: ${t} Uhr. Wir freuen uns auf Sie!`)
  },
  car: {
    tab: 'Car dealer', name: 'Example car dealer', a: 'CD', what: 'Test drive', who: () => L('Markus in sales', 'Markus im Verkauf'), days: () => [1, 2, 3, 4, 5, 6],
    steps: [
      { q: () => L('Hi! I\'m the dealer\'s AI assistant. Are you looking for a new or a used car?', 'Hallo! Ich bin der KI-Assistent des Autohauses. Suchen Sie einen Neuwagen oder einen Gebrauchten?'), key: 'Looking for', opts: [o('New car', 1), o('Used car', 1)] },
      { q: () => L('What is your budget?', 'Wie hoch ist Ihr Budget?'), key: 'Budget', opts: [o('Up to €20,000', 3), o('€20,000 to €40,000', 3), o('Over €40,000', 3)] },
      { q: () => L('Do you have a car to trade in?', 'Möchten Sie ein Auto in Zahlung geben?'), key: 'Trade-in', opts: [o('Yes', 2), o('No', 1)] },
      { q: () => L('We have cars in that range on site. Would you like a test drive?', 'In diesem Rahmen haben wir Autos vor Ort. Möchten Sie eine Probefahrt machen?'), opts: [o('Book a test drive', 2, BOOK), o('Talk to sales', 0, PERSON)] }
    ],
    intro: () => L('Markus is free for a test drive at:', 'Markus hat Zeit für eine Probefahrt:'), times: ['10:00', '17:00', '12:30'], done: t => L(`Test drive booked: ${t} with Markus. Please bring your driving licence.`, `Probefahrt gebucht: ${t} Uhr mit Markus. Bitte bringen Sie Ihren Führerschein mit.`)
  },
  salon: {
    tab: 'Hair salon', name: 'Example hair salon', a: 'HS', what: 'Appointment', who: () => L('your stylist', 'das Salon-Team'), days: () => [2, 3, 4, 5, 6],
    steps: [
      { q: () => L('Hi! I\'m the salon\'s AI assistant. What would you like?', 'Hallo! Ich bin der KI-Assistent des Salons. Was dürfen wir für Sie tun?'), key: 'Service', opts: [o('Haircut', 2), o('Colour and cut', 3), o('Beard trim', 2)] },
      { q: () => L('Do you have a favourite stylist?', 'Zu wem möchten Sie am liebsten?'), key: 'Stylist', opts: [o('Mia', 2), o('Jonas', 2), o('Anyone is fine', 1)] },
      { q: s => ({ Haircut: L('A haircut takes 45 minutes.', 'Ein Haarschnitt dauert 45 Minuten.'), 'Colour and cut': L('Colour and cut takes about 2 hours.', 'Farbe und Schnitt dauern etwa 2 Stunden.'), 'Beard trim': L('A beard trim takes 20 minutes.', 'Bart trimmen dauert 20 Minuten.') })[s.Service] + L(' Shall I show free times?', ' Soll ich freie Zeiten zeigen?'), opts: [o('Show times', 2, BOOK), o('I have a question', 0, PERSON)] }
    ],
    intro: s => s.Stylist === 'Anyone is fine' ? L('We are free at:', 'Bei uns ist frei:') : L(`${s.Stylist} is free at:`, `Bei ${s.Stylist} ist frei:`), times: ['10:00', '15:30', '12:00'], done: t => L(`All set: ${t}. See you then!`, `Alles klar: ${t} Uhr. Bis dann!`)
  }
};

let key = 'estate', st = {}, score = 0, round = 0, busy = false, repeat = null;
const chat = $('chat'), val = (v, ...a) => typeof v === 'function' ? v(...a) : v;
const time = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const down = () => { chat.scrollTop = chat.scrollHeight; };

function nextSlots(b) {
  const out = [], d = new Date(); d.setHours(12, 0, 0, 0);
  while (out.length < 2) { d.setDate(d.getDate() + 1); if (b.days(st).includes(d.getDay())) out.push(d.toLocaleDateString(L('en-GB', 'de-DE'), { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')); }
  return [`${out[0]}, ${b.times[0]}`, `${out[0]}, ${b.times[1]}`, `${out[1]}, ${b.times[2]}`];
}
function bubble(who, textValue, opts) {
  const d = document.createElement('div'); d.className = 'msg ' + who;
  d.innerHTML = `<span class="sr">${who === 'me' ? L('Customer', 'Kunde') : L('Assistant', 'Assistent')}: </span>${esc(textValue)}` + (opts ? `<div class="opts">${opts.map((x, i) => `<button type="button" data-i="${i}">${esc(D(x.l))}</button>`).join('')}</div>` : '') + `<time>${time()}</time>`;
  chat.append(d); down(); return d;
}
function say(textValue, opts, pick) {
  const mine = round; busy = true;
  const dots = document.createElement('div'); dots.className = 'msg bot dots'; dots.innerHTML = '<i></i><i></i><i></i>';
  setTimeout(() => { if (mine === round) { chat.append(dots); down(); } }, calm ? 0 : 200);
  return new Promise(ok => setTimeout(() => {
    dots.remove(); if (mine !== round) return;
    busy = false;
    const d = bubble('bot', textValue, opts);
    if (opts) d.querySelector('.opts').addEventListener('click', e => {
      const btn = e.target.closest('button'); if (!btn || btn.disabled || busy) return;
      const hadFocus = document.activeElement === btn;
      close(); btn.classList.add('on');
      bubble('me', D(opts[btn.dataset.i].l)); if (hadFocus) chat.focus({ preventScroll: true });
      pick(opts[btn.dataset.i]);
    });
    ok();
  }, calm ? 30 : 850));
}
const close = () => chat.querySelectorAll('.opts button').forEach(b => { b.disabled = true; });

function card() {
  const b = BIZ[key], max = b.max ? b.max(st) : b.steps.reduce((n, s) => n + Math.max(...val(s.opts, st).map(x => x.p)), 0);
  const hot = b.hot || max * .75, warm = b.warm || max * .45, l = score >= hot ? 'Hot' : score >= warm ? 'Warm' : 'Cold';
  const keys = [...b.steps.filter(s => s.key).map(s => s.key), b.what];
  $('fields').innerHTML = keys.map(k => `<div><dt>${esc(D(k))}</dt><dd${st[k] ? '' : ' class="none"'}>${st[k] ? esc(D(st[k])) : L('Not known yet', 'Noch offen')}</dd></div>`).join('');
  $('label').textContent = L(l + ' lead', { Hot: 'Heißer Lead', Warm: 'Warmer Lead', Cold: 'Kalter Lead' }[l]); $('points').textContent = L(`${score} of ${max} points`, `${score} von ${max} Punkten`);
  $('bar').style.width = score / max * 100 + '%'; $('lead').dataset.l = l;
  const who = b.who(st), done = st._ === 'booked', p = st._ === 'person';
  $('after').innerHTML = (p ? [[1, L(`Chat summary emailed to ${who}`, `Zusammenfassung per E-Mail an ${who}`)], [1, L('Assistant steps back, a person takes over', 'Der Assistent hält sich zurück, ein Mensch übernimmt')]]
    : [[done, L('Added to the calendar', 'Im Kalender eingetragen')], [done, L(`Details emailed to ${who}`, `Details per E-Mail an ${who}`)], [done, L('Customer gets a confirmation', 'Bestätigung an den Kunden')]]).map(([on, t]) => `<li${on ? ' class="on"' : ''}>${esc(t)}</li>`).join('');
}
function ask(i) {
  const b = BIZ[key], s = b.steps[i], opts = val(s.opts, st);
  if (s.val) st[s.key] = s.val(st);
  card(); repeat = () => ask(i);
  say(val(s.q, st), opts, x => {
    score += x.p; if (s.key && !s.val) st[s.key] = x.l;
    card();
    if (x.person) { repeat = null; tricks(false); say(L(`Of course. I've passed this chat to ${b.who(st)}, who will reply to you here.`, `Natürlich. Ich habe den Chat an ${b.who(st)} weitergegeben. Sie bekommen hier eine Antwort.`)).then(() => { st._ = 'person'; st[b.what] = 'With a person'; card(); }); }
    else if (x.book) times(); else ask(i + 1);
  });
}
function times() {
  const b = BIZ[key], list = b.slots ? b.slots(st) : nextSlots(b);
  repeat = times;
  say(b.intro(st), list.map(l => ({ l })), x => {
    repeat = null; tricks(false);
    say(b.done(x.l, st)).then(() => { st._ = 'booked'; st[b.what] = x.l; card(); });
  });
}
function tricks(on) {
  const list = val(BIZ[key].tricks);
  $('tricks').hidden = !list; if (!list) return;
  $('trick-list').innerHTML = list.map((t, i) => `<button type="button" data-i="${i}"${on ? '' : ' disabled'}>${esc(t[0])}</button>`).join('');
}
$('trick-list').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || busy || !repeat) return;
  const t = val(BIZ[key].tricks)[b.dataset.i], again = repeat, mine = round; b.disabled = true;
  close(); bubble('me', t[1]); say(t[2]).then(() => { busy = true; setTimeout(() => { if (mine === round) again(); }, calm ? 0 : 500); });
});
function start() {
  const b = BIZ[key]; round++; busy = false; st = {}; score = 0;
  $('biz').textContent = key === 'estate' ? b.name : D(b.name); $('ava').textContent = b.a;
  $('state').textContent = key === 'estate' ? L('Working prototype. This page simulates its replies in your browser.', 'Funktionierender Prototyp. Diese Seite simuliert seine Antworten in Ihrem Browser.') : L('Example of how the same assistant could work here. Not built yet.', 'Beispiel, wie derselbe Assistent hier arbeiten könnte. Noch nicht gebaut.');
  chat.innerHTML = ''; bubble('me', L('Hi!', 'Hallo!')); tricks(true); ask(0);
}
function tabs() {
  $('tabs').innerHTML = Object.entries(BIZ).map(([k, b]) => `<button type="button" id="tab-${k}" data-k="${k}" aria-pressed="${k === key}">${esc(D(b.tab))}</button>`).join('');
  $('tabs').setAttribute('aria-label', L('Kind of business', 'Branche')); chat.setAttribute('aria-label', L('Demo chat', 'Demo-Chat'));
}
$('tabs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  key = b.dataset.k; $('tabs').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); start();
});
$('again').addEventListener('click', start);
onLang(() => { tabs(); start(); });
tabs(); start();
window.__texts = { missing, untranslated };
