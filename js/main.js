// ZUGERHIMMEL – Menü, Anlässe aus events.json, Flyer-Ansicht, Formular
document.documentElement.classList.add('js');

// ---------- Menü ----------
const top_ = document.querySelector('.top');
const menu = document.querySelector('.menu');
const links = document.querySelector('.top ul');
const setMenu = open => {
  links.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
  menu.textContent = open ? 'Schliessen' : 'Menü';
  sky();
};
const hero = document.querySelector('.hero');
function sky(){
  if (hero) top_.classList.toggle('on-sky', scrollY < 40 && !links.classList.contains('open'));
}
menu.addEventListener('click', () => setMenu(!links.classList.contains('open')));
links.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => {
  if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); menu.focus(); }
});
addEventListener('scroll', sky, {passive:true});
sky();

// ---------- Anlässe ----------
// Neue Anlässe nur in events.json eintragen (Anleitung im README).
const MONTHS = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const DAYS = ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const day = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Nur echte Webadressen als Link zulassen
const web = u => /^https?:\/\//i.test(u || '') ? esc(u) : '';
const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const NTH = ['', 'ersten', 'zweiten', 'dritten', 'vierten'];

// Findet der Anlass an diesem Tag statt?
function on(ev, d){
  if ((ev.except || []).includes(iso(d))) return false;
  if (ev.weekly != null) return d.getDay() === ev.weekly && d >= day(ev.published);
  if (ev.monthly) return d.getDay() === ev.monthly.day && Math.ceil(d.getDate() / 7) === ev.monthly.week && d >= day(ev.published);
  if (ev.dates) return ev.dates.includes(iso(d));
  return d >= day(ev.start) && d <= day(ev.end || ev.start);
}
// Nächster Termin eines Anlasses, oder null wenn vorbei
function next(ev){
  if (ev.weekly != null || ev.monthly){
    for (let i = 0; i < 70; i++) if (on(ev, plus(today, i))) return plus(today, i);
    return null;
  }
  if (ev.dates) return ev.dates.map(day).find(d => d >= today) || null;
  return day(ev.end || ev.start) >= today ? day(ev.start) : null;
}
const clock = ev => (ev.time || '').match(/\d+\.\d+/)?.[0].padStart(5, '0') || '';
const order = (a, b) => a.d - b.d || clock(a.ev).localeCompare(clock(b.ev));

function row(ev, d){
  const end = ev.end && day(ev.end);
  const num = end ? `<b class="span">${d.getDate()}.–${end.getDate()}.</b>` : `<b>${d.getDate()}.</b>`;
  const when = [
    ev.weekly != null ? `Jeden ${DAYS[ev.weekly]}` :
    ev.monthly ? `Jeden ${NTH[ev.monthly.week]} ${DAYS[ev.monthly.day]} im Monat` :
    end ? `${DAYS[d.getDay()]} bis ${DAYS[end.getDay()]}` : DAYS[d.getDay()],
    ev.time, ev.place].filter(Boolean).join(', ');
  const later = (ev.dates || []).map(day).filter(x => x > d);
  return `<li>
    <div class="day">${num}${MONTHS[d.getMonth()]}<br>${d.getFullYear()}</div>
    <div><h3>${esc(ev.title)}</h3><p class="when">${esc(when)}</p><p>${esc(ev.summary)}</p>
      ${ev.host ? `<p class="more">Veranstalter: ${esc(ev.host)}</p>` : ''}
      ${later.length ? `<p class="more">Weitere Daten: ${later.map(x => `${x.getDate()}.${x.getMonth()+1}.`).join(', ')}</p>` : ''}
      ${ev.image ? `<button class="flyer" type="button" aria-label="Flyer vergrössern: ${esc(ev.title)}"><img src="${esc(ev.image)}" alt="Flyer: ${esc(ev.title)}" loading="lazy"></button>` : ''}
    </div>
    ${web(ev.link) ? `<a class="go" href="${web(ev.link)}" aria-label="${esc(ev.linkLabel || 'Mehr dazu')}: ${esc(ev.title)}">${esc(ev.linkLabel || 'Mehr dazu')}</a>` : ''}
  </li>`;
}

const list = document.querySelector('[data-events]');
if (list) fetch('events.json').then(r => r.ok ? r.json() : Promise.reject(r.status)).then(all => {
  const coming = all.map(ev => ({ev, d:next(ev)})).filter(x => x.d).sort(order);
  const max = Number(list.dataset.events) || Infinity;
  const cal = document.querySelector('.cal');
  const head = document.querySelector('[data-head]');
  let cat = '', picked = null, month = new Date(today.getFullYear(), today.getMonth(), 1);

  const draw = () => {
    const show = picked
      ? all.filter(ev => on(ev, picked)).map(ev => ({ev, d: ev.end ? day(ev.start) : picked})).sort(order)
      : coming.slice(0, max === Infinity ? undefined : max);
    const hits = show.filter(x => !cat || x.ev.category === cat);
    list.innerHTML = hits.map(x => row(x.ev, x.d)).join('') ||
      '<li class="note">Hier ist kein Anlass eingetragen. <a href="index.html#anlass-melden">Kennst du einen? Melde ihn uns.</a></li>';
    if (head) head.innerHTML = picked
      ? `<h2>${DAYS[picked.getDay()]}, ${picked.getDate()}. ${MONTHS[picked.getMonth()]}</h2><button class="btn btn-line" type="button">Alle Anlässe zeigen</button>`
      : '<h2>Die nächsten Anlässe</h2>';
  };

  // Monatsblatt
  const paint = () => {
    const first = plus(month, -((month.getDay() + 6) % 7));
    const weeks = Math.ceil(((month.getDay() + 6) % 7 + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7);
    cal.querySelector('h2').textContent = `${MONTHS[month.getMonth()]} ${month.getFullYear()}`;
    cal.querySelector('[data-go="-1"]').disabled = month <= today;
    cal.querySelector('.days').innerHTML = Array.from({length: weeks * 7}, (_, i) => {
      const d = plus(first, i);
      if (d.getMonth() !== month.getMonth()) return '<span class="cell out"></span>';
      const evs = all.filter(ev => on(ev, d) && (!cat || ev.category === cat)).sort((a, b) => clock(a).localeCompare(clock(b)));
      const cls = `cell${+d === +today ? ' today' : ''}${d < today ? ' gone' : ''}`;
      if (!evs.length) return `<span class="${cls}"><b>${d.getDate()}</b></span>`;
      return `<button type="button" class="${cls} has" data-day="${iso(d)}" aria-pressed="${!!picked && +picked === +d}"
        aria-label="${DAYS[d.getDay()]}, ${d.getDate()}. ${MONTHS[d.getMonth()]}: ${esc(evs.map(e => e.title).join(', '))}">
        <b>${d.getDate()}</b>${evs.slice(0, 2).map(e => `<span class="t">${esc(e.title.replace('Allianzgebetswoche: ', ''))}</span>`).join('')}${evs.length > 2 ? `<span class="t">und ${evs.length - 2} mehr</span>` : ''}
        <span class="dots" aria-hidden="true">${'<i></i>'.repeat(Math.min(evs.length, 3))}</span></button>`;
    }).join('');
  };
  draw();

  if (cal){
    paint();
    cal.addEventListener('click', e => {
      const go = e.target.closest('[data-go]'), cell = e.target.closest('[data-day]');
      if (go){ month = new Date(month.getFullYear(), month.getMonth() + Number(go.dataset.go), 1); paint(); }
      if (cell){
        picked = picked && iso(picked) === cell.dataset.day ? null : day(cell.dataset.day);
        paint(); draw();
        cal.querySelector(`[data-day="${cell.dataset.day}"]`).focus({preventScroll:true});
        if (picked) head.scrollIntoView({block:'nearest'});
      }
    });
    head.addEventListener('click', e => { if (e.target.closest('button')){ picked = null; paint(); draw(); } });
    const filter = document.querySelector('.filter');
    const cats = [...new Set(coming.map(x => x.ev.category))].sort();
    filter.innerHTML = ['', ...cats].map(c => `<button type="button" data-cat="${esc(c)}" aria-pressed="${!c}">${esc(c || 'Alle')}</button>`).join('');
    filter.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      filter.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      cat = b.dataset.cat; picked = null; paint(); draw();
    });
  }
  const past = document.querySelector('[data-past]');
  if (past){
    const gone = all.filter(ev => !next(ev)).map(ev => ({ev, d:day(ev.start || ev.dates.at(-1))})).sort((a,b) => b.d - a.d).slice(0, 6);
    past.innerHTML = gone.map(x => row(x.ev, x.d)).join('');
    past.closest('section').hidden = !gone.length;
  }
}).catch(() => {
  list.innerHTML = '<li class="note">Die Anlässe konnten nicht geladen werden. Lade die Seite neu oder schreib an <a href="mailto:kontakt@zugerhimmel.ch">kontakt@zugerhimmel.ch</a>.</li>';
});

// ---------- Unternehmer ----------
// Einträge stehen in unternehmer.json. Solange die Liste leer ist, bleibt das Beispiel stehen.
const firms = document.querySelector('[data-firms]');
if (firms) fetch('unternehmer.json').then(r => r.json()).then(all => {
  if (!all.length) return;
  firms.innerHTML = [...all].sort((a, b) => a.firma.localeCompare(b.firma, 'de')).map(f => `<li>
    ${f.bild ? `<img src="${esc(f.bild)}" alt="" loading="lazy">` : ''}
    <h3>${esc(f.firma)}</h3><p class="when">${esc([f.name, f.branche, f.ort].filter(Boolean).join(', '))}</p>
    ${f.satz ? `<p>«${esc(f.satz)}»</p>` : ''}${web(f.link) ? `<a href="${web(f.link)}" rel="sponsored">Zur Webseite</a>` : ''}</li>`).join('');
  document.querySelector('[data-firms-note]').hidden = true;
}).catch(() => {});

// ---------- Flyer gross anzeigen ----------
document.addEventListener('click', e => {
  const f = e.target.closest('.flyer'); if (!f) return;
  const dlg = document.createElement('dialog');
  dlg.append(f.firstElementChild.cloneNode());
  const close = Object.assign(document.createElement('button'), {className:'btn', type:'button', textContent:'Schliessen'});
  dlg.append(close);
  dlg.addEventListener('click', ev => { if (ev.target === dlg || ev.target === close) dlg.close(); });
  dlg.addEventListener('close', () => { dlg.remove(); f.focus(); });
  document.body.append(dlg);
  dlg.showModal();
});

// ---------- Formulare ----------
// Dankesseite auf derselben Adresse, egal ob Vorschau oder zugerhimmel.ch
document.querySelectorAll('input[name=_next]').forEach(i => { i.value = new URL('danke.html', location.href).href; });
// Adresse der Seite mitschicken, falls der Browser sie nicht selbst übermittelt
document.querySelectorAll('input[name=_url]').forEach(i => { i.value = location.origin + location.pathname; });

// Links wählen im Kontaktformular das passende Anliegen vor
const contact = document.getElementById('kontakt');
const TOPICS = {
  '#gespraech': 'Ich habe Fragen und suche das Gespräch',
  '#anlass-melden': 'Ich möchte einen Anlass melden',
  '#initiative': 'Ich möchte mitdenken oder eine Initiative vorstellen',
  '#unternehmen': 'Ich möchte mein Unternehmen vorstellen'
};
if (contact){
  const pick = () => {
    if (!TOPICS[location.hash]) return;
    contact.elements.Anliegen.value = TOPICS[location.hash];
    contact.scrollIntoView();
  };
  addEventListener('hashchange', pick);
  pick();
}
