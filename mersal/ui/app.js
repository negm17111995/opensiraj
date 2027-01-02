// Mersal's page. Everything it shows and does goes through the engine on this computer.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)]
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)

// ---- what things are called

const sections = { home: 'Home', contacts: 'Audience', campaigns: 'Campaigns', whatsapp: 'WhatsApp', inbox: 'Replies', calendar: 'Meetings', log: 'Log', settings: 'Settings' }

// What the check of an address came to: its name, its color, and what that means.
const states = {
  pending: ['Being checked', '', 'Its turn has not come yet.'],
  mx: ['Being checked', '', 'Its turn has not come yet.'],
  unknown: ['Checking again later', '', 'There was no clear answer just now.'],
  safe: ['Safe', 'ok', 'There is somebody behind this address.'],
  printed: ['Published', 'ok', 'This address is in public use.'],
  unproven: ['Not proven', 'warn', 'The domain takes mail, but nothing proves that this mailbox exists.'],
  accepts_all: ['Accepts anything', 'warn', 'Their server says yes to every address, so its yes proves nothing.'],
  guess: ['A guess', 'danger', 'Somebody worked this address out. Nobody has seen it in use, so nothing is sent there.'],
  typo: ['Misspelled', 'danger', 'There is a slip in this address.'],
  syntax: ['Not an address', 'danger', 'It is not written like an email address.'],
  fake: ['Placeholder', 'danger', 'It is an example that a website template left behind.'],
  nobody: ['Nobody reads it', 'danger', 'Machines use this mailbox, not people.'],
  throwaway: ['Temporary mailbox', 'danger', 'It was opened for a few minutes and is gone soon.'],
  shared: ['Belongs to someone else', 'danger', 'The same address is given for several companies. It is probably whoever made their websites.'],
  nxdomain: ['Domain does not exist', 'danger', 'There is no such domain.'],
  null_mx: ['Takes no mail', 'danger', 'This domain does not take mail.'],
  no_mx: ['Takes no mail', 'danger', 'This domain does not take mail.'],
  parked: ['Domain for sale', 'danger', 'Nobody uses this domain now.'],
  gone: ['Mailbox does not exist', 'danger', 'There is no such mailbox.'],
  full: ['Mailbox full', 'danger', 'It takes nothing more, and probably nobody opens it.'],
  trap: ['Spam trap', 'danger', 'It is there to catch senders. Never write to it.'],
}
const kinds = {
  booked: ['Meeting booked', 'ok'], meeting: ['Wants a meeting', 'ok'], pricing: ['Asks for the price', 'ok'], interested: ['Interested', 'ok'], form: ['Wrote on your website', 'ok'],
  referral: ['Points to someone else', ''], human: ['Needs your answer', ''], later: ['Not now', ''], supplier: ['Has a supplier', ''], declined: ['Said no', ''],
  automatic: ['Automatic reply', ''], unsubscribe: ['Unsubscribed', 'danger'],
  accepted: ['Sent', ''], uncertain: ['Not sure it was sent', 'warn'], lost: ['Did not go out', ''],
  hard_bounce: ['Mailbox does not exist', 'danger'], bounce_review: ['Came back', 'warn'], rejected: ['Server refused it', 'danger'],
}
// What a reply can be read as.
const readings = ['booked', 'meeting', 'pricing', 'interested', 'referral', 'human', 'later', 'supplier', 'declined', 'automatic', 'unsubscribe']
const steady = { draft: ['Draft', ''], paused: ['Paused', 'warn'], running: ['Running', 'ok'], finished: ['Finished', ''] }
// Where somebody in a campaign stands, and how several of them are counted.
const places = {
  ready: ['Ready', 'ok', 'ready'], wait: ['Being checked', '', 'being checked'], later: ['Goes later', '', 'later'], sending: ['On its way', '', 'on the way'],
  held: ['Waits for you', 'warn', 'waiting for you'], unknown: ['Not sure it was sent', 'warn', 'not known to be sent'],
  out: ['Left out', 'warn', 'left out'], stopped: ['Stopped', '', 'stopped'], excluded: ['Taken out', '', 'taken out'], done: ['Done', 'ok', 'done'],
}
// Why somebody gets nothing, or gets it later.
const reasons = {
  removed: 'no longer in your audience', permission: 'permission needed first', shared: 'the address belongs to someone else', unproven: 'the address is not proven', address: 'bad address',
  unsubscribe: 'unsubscribed', declined: 'said no', answered: 'answered already', booked: 'has a meeting with you', won: 'bought already', supplier: 'has a supplier', later: 'asked for another day',
  meeting: 'wants a meeting', pricing: 'asked for the price', interested: 'is interested', referral: 'pointed to someone else', human: 'answered already', form: 'wrote on your website',
  hard_bounce: 'the mailbox does not exist', bounce_review: 'a message came back', gone: 'no longer there', manual: 'blocked by you', closed: 'answered or blocked',
  whose: 'not sure whose mailbox it is', left: 'no longer works there', old: 'what we know is old', late: 'its date has passed', rejected: 'their server refused it',
  until: 'asked for a later day', away: 'away', lately: 'had another message from you', spread: 'a colleague had a message today', deferred: 'their server asked to wait',
  similar: 'had much the same message before', elsewhere: 'in another campaign', colleague: 'a colleague answered', text: 'the message does not fit them',
  lost: 'the last try did not go out', restart: 'Mersal was closed before it went',
}
// Why a whole campaign stands still.
const stills = {
  moved: 'the conversation moved on', unknown: 'nobody knows whether the last ones arrived', bounces: 'too many came back', damaged: 'your workspace was damaged', settings: 'your settings changed',
}
// What the log calls what happened.
const told = {
  approve: 'Approved by you', halt: 'Paused', finish: 'Finished', sent: 'Sent', unknown: 'Not sure it was sent', again: 'Goes again', wait: 'Waits', later: 'Goes later', hold: 'Waits for you',
  out: 'Left out', stop: 'Stopped', on: 'Goes on', release: 'You decided', reply: 'They wrote', away: 'They are away', bounce: 'Came back', correct: 'You read it another way', won: 'They bought',
  block: 'Blocked by you', consent: 'They gave permission', meant: 'Address corrected', found: 'Found in Kashaf', kashaf: 'Kashaf was told', renew: 'Kashaf looked again',
  issue: 'Your mail stopped working', well: 'Your mail works', pause: 'Sending rests', unread: 'A letter could not be read',
}
// What Kashaf says of an address, each on its own.
const scores = { valid: 'Can take a letter', exists: 'The mailbox exists', company: 'Belongs to the company', person: 'Belongs to the person', fresh: 'Up to date', purpose: 'Suits what you sell' }
const seen = {
  no_site: 'No website', site_down: 'Website is down', ads: 'Runs ads', no_ads: 'No ads', hiring: 'Hiring', quiet_blog: 'Blog went quiet', no_booking: 'No online booking', booking: 'Online booking',
  no_chat: 'No chat', store: 'Online store', old_site: 'Old website', not_mobile: 'Website does not fit phones', no_https: 'Website is not secure', no_measure: 'Measures no visits',
  new_company: 'New company', branches: 'Several branches', top_rated: 'Top rated',
}

// ---- pieces

const badge = ([name, color]) => `<span class="pill ${color || ''}">${esc(name)}</span>`
const stateOf = c => badge(states[c.status] || [c.status, ''])
const kindOf = k => badge(kinds[k] || steady[k] || [k, ''])
const placeOf = k => badge(places[k] || steady[k] || [k, ''])
const number = n => n.toLocaleString('en-GB')
const sentence = (...parts) => parts.filter(Boolean).map(t => String(t).replace(/[.\s]+$/, '').replace(/^./, c => c.toUpperCase())).join('. ')
const clock = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
const time = t => t ? clock.format(t * 1000) : 'not yet'
const day = s => s ? new Date(s + 'T12:00').toLocaleDateString('en-GB', { dateStyle: 'medium' }) : ''
const unix = x => Math.floor(+new Date(x) / 1000) || 0
const when = x => x ? new Date(x * 1000 - new Date(x * 1000).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''
const date = t => new Date(t * 1000).toLocaleDateString('en-GB', { dateStyle: 'medium' })
const lands = new Intl.DisplayNames('en', { type: 'region' })
const land = code => /^[A-Z]{2}$/.test(code) ? lands.of(code) : code
const many = (n, one, more = one + 's') => `${number(n)} ${n === 1 ? one : more}`
const field = (name, label, value = '', type = 'text', attr = '') => `<label><span>${label}</span><input dir="auto" name="${name}" value="${esc(value)}" type="${type}" ${attr}></label>`
const area = (name, label, value = '', rows = 4, attr = '') => `<label class="full"><span>${label}</span><textarea dir="auto" name="${name}" rows="${rows}" ${attr}>${esc(value)}</textarea></label>`
const select = (name, label, list, chosen) => `<label><span>${label}</span><select name="${name}">${list.map(k => Array.isArray(k) ? k : [k, k]).map(([k, t]) => `<option ${chosen === k ? 'selected' : ''} value="${esc(k)}">${esc(t)}</option>`).join('')}</select></label>`
const act = (op, label, id = '', classes = 'light small') => `<button type="button" class="${classes}" data-do="${op}" data-id="${esc(id)}">${label}</button>`
const link = (to, t, cls = '') => `<a class="btn ${cls}" href="#${to}">${t}</a>`
const title = (name, right = '') => `<div class="title"><h1>${esc(name)}</h1>${right}</div>`
const preview = `<aside class="preview"><h3 id="sampleTitle"></h3><iframe title="Preview of the message" sandbox="allow-same-origin"></iframe></aside>`
// The letter in its frame, as tall as it is. Nothing in it can run.
function letter(frame, name, v) {
  frame.onload = () => {
    frame.style.height = 0
    frame.style.height = frame.contentDocument.documentElement.scrollHeight + frame.offsetHeight - frame.clientHeight + 'px'
  }
  frame.srcdoc = v.html
  name.textContent = v.subject
}
const data = f => Object.fromEntries(new FormData(f))

let d, groups, active, page, ref, logo = '', orders = [], pending, toastTimer
const dlg = $('dialog')

function toast(s, error = false) {
  const el = $('#toast')
  ;(dlg.open ? dlg : document.body).append(el)
  el.hidden = false
  el.className = error ? 'error' : ''
  el.textContent = s
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.hidden = true, error ? 9000 : 5500)
}
function modal(t, html) {
  $('dialog h2').textContent = t
  $('#popup').innerHTML = html
  if (!dlg.open) dlg.showModal()
  dlg.scrollTop = 0
}
async function api(op, args = {}) {
  const r = await fetch('/api', { method: 'POST', headers: { 'content-type': 'application/json', 'x-mersal-review': $('meta[name=review]').content }, body: JSON.stringify({ ...args, op }) })
  if (r.status === 401) {
    location.reload()
    return new Promise(() => {})
  }
  const result = await r.json()
  if (!r.ok) throw Error(result.error || 'Something went wrong. Check what you entered.')
  return result
}
// A list comes in parts, and is read again from the top when something changed.
const parts = {}
function list(box, op, args, paint, none, size = 50) {
  const key = JSON.stringify([op, args]), old = parts[box]
  parts[box] = { op, args, paint, none, size, key, rows: old?.key === key ? old.rows : [] }
  if (parts[box].rows.length) $(box).innerHTML = parts[box].paint(parts[box].rows)
  return load(box)
}
async function load(box, more = false) {
  const p = parts[box]
  if (!p || !$(box)) return
  const turn = p.turn = (p.turn || 0) + 1, from = more ? p.rows.length : 0
  const v = await api(p.op, { ...p.args, skip: from, limit: more ? p.size : Math.min(500, Math.max(p.size, p.rows.length)) })
  if (parts[box] !== p || p.turn !== turn || !$(box)) return
  const rows = v.rows || v, total = v.total ?? (rows.length < p.size ? from + rows.length : Infinity)
  p.rows = more ? [...p.rows, ...rows] : rows
  const left = total - p.rows.length
  $(box).innerHTML = (p.rows.length ? p.paint(p.rows) : `<p class="empty">${p.none}</p>`) + (left > 0 ? `<div class="actions">${act('more', left < Infinity ? `Show more of the ${number(left)} others` : 'Show more', box)}</div>` : '')
}

const sum = (c, at, why) => c.stand.reduce((n, s) => n + (s.at === at && (why === undefined || s.why === why) ? s.n : 0), 0)
// What needs somebody here, or only what is wrong with the mail.
function alertBar(mail) {
  const bar = (t, button, cls = '') => `<div class="note ${cls}">${t} ${button}</div>`, out = []
  if (d.stats.issue) out.push(bar(`${esc(d.stats.issue.replace(/\.$/, ''))}. Nothing is sent until this works.`, act('sync', 'Try again'), 'danger'))
  else if (d.stats.slow && d.stats.next_slot > Date.now() / 1000) out.push(bar(d.stats.slow === 'limit' ? `Your mail server says that it is enough for now. The next message goes ${time(d.stats.next_slot)}.` : `Your mail server broke off. Mersal tries again ${time(d.stats.next_slot)}.`, ''))
  for (const c of mail ? [] : active) {
    const held = sum(c, 'held'), unknown = sum(c, 'unknown'), name = `“${esc(c.name)}”`
    if (c.state === 'paused' && c.why) out.push(bar(`${name} stands still. ${esc(sentence(c.more || stills[c.why]))}.`, act('review', 'Look at it', c.id)))
    if (c.state === 'running' && held) out.push(bar(`${many(held, 'person', 'people')} in ${name} ${held === 1 ? 'waits' : 'wait'} for you to decide.`, act('review', 'Decide', c.id)))
    if (unknown && c.why !== 'unknown') out.push(bar(`Nobody knows whether ${many(unknown, 'message')} of ${name} went out. Mersal looks in your Sent folder, and does not send ${unknown === 1 ? 'it' : 'them'} again by itself.`, act('review', 'Look at it', c.id)))
  }
  return out.join('')
}

// ---- home

const listCampaigns = () => active.map(c => {
  const out = ['held', 'out'].map(at => [sum(c, at), places[at][2]]).filter(([n]) => n && c.state !== 'finished').map(([n, t]) => `${number(n)} ${t}`)
  const now = [many(c.people, 'person', 'people'), many(c.steps.length, 'message'), ...out, 'from ' + time(c.start)].join(', ')
  return `<div class="row"><div class="grow"><h3>${esc(c.name)}</h3><p>${esc(now)}</p></div>${placeOf(c.state)}${act('review', c.state === 'draft' ? 'Check and start' : 'Open', c.id)}${c.state === 'running' ? act('pause', 'Pause', c.id) : ''}</div>`
}).join('')
const comeBack = () => !d.due.length ? '' : `<h2>Come back to them</h2><p>They asked for another time, and it has come.</p>${d.due.map(x => `<div class="row"><div class="grow"><h3>${esc([x.name, x.company].filter(Boolean).join(', ') || x.email)}</h3><p>${x.kind === 'supplier' ? 'Had a supplier' : 'Said not now'}, open again since ${date(x.until)}</p></div>${act('thread', 'Read and answer', x.id)}</div>`).join('')}`

function home() {
  const synced = d.stats.synced, ready = !!d.counts.people
  const cta = !ready ? ['contacts', 'Bring people in'] : !synced ? ['settings', 'Connect your mail'] : ['new', 'Write a campaign']
  const art = `<svg viewBox="0 0 530 320" aria-hidden="true"><g transform="rotate(-20 270 164)" fill="none" stroke="white" stroke-linejoin="round">${Array.from({ length: 13 }, (_, i) => `<rect x="${38 + i * 11}" y="${113 - i * 3}" width="248" height="164" rx="8" stroke-opacity="${.12 + i * .06}"/>`).join('')}<rect fill="#fff" x="181" y="74" width="248" height="164" rx="7"/><path d="M181 88 295 169Q305 176 315 169L429 88M181 224 271 152M429 224 339 152" stroke="black" stroke-width="5"/></g></svg>`
  const metrics = [
    ['People in your audience', number(d.counts.people)],
    ['Sent today', `${d.stats.today} <small>of ${d.stats.limit}</small>`],
    ['Replies from people', number(d.counts.replies)],
    ['Unsubscribed', number(d.counts.unsubscribed)],
  ]
  const steps = [
    ['contacts', 'Choose who to write to', ready ? many(d.counts.people, 'person', 'people') : 'From Kashaf or from a file', ready],
    ['settings', 'Connect your mail', synced ? 'Connected, last read ' + time(synced) : 'Enter your address and Mersal finds the rest', synced],
    ['new', 'Write the first message', 'See how it looks and choose when to follow up', active.length],
  ]
  return `<section class="hero"><div><h1>${active.length ? 'Your campaigns' : 'Start your first campaign'}</h1><p>${ready ? 'Pick a group, write the message and choose when to follow up.' : 'Bring people in from Kashaf or a file. Every address is checked, and nothing is sent until you approve it.'}</p>${link(cta[0], cta[1])}</div>${art}</section>
  <section class="metrics">${metrics.map(([k, v]) => `<div><strong>${v}</strong><span>${k}</span></div>`).join('')}</section>
  <div id="alerts">${alertBar()}</div>${comeBack()}<div class="line top"><h2>${active.length ? "Campaigns" : "Get started"}</h2>${campaignButtons()}</div>${active.length ? listCampaigns() : `<h3>Three steps for email</h3>${steps.map(([go, h, t, done], i) => `<a class="row" href="#${go}"><span class="num">${i + 1}</span><div class="grow"><h3>${h}</h3><p>${t}</p></div>${done ? badge(['Done', 'ok']) : ''}</a>`).join('')}`}`
}

// ---- audience

const nameOf = x => `${x.trades.join(', ')} in ${x.places.join(', ')}`.replace(/^./, c => c.toUpperCase()).slice(0, 80)

const said = () => [['ready', 'ready'], ['wait', 'being checked'], ['unproven', 'not proven'], ['bad', 'bad addresses'], ['closed', 'answered or blocked']].filter(([k]) => d.people[k]).map(([k, t]) => `${number(d.people[k])} ${t}`).join(', ')
function audience() {
  return title('Audience', link('new', 'New campaign')) + `<div class="grid">
  <section class="panel"><h2>From Kashaf</h2><div id="orders"><p>Looking for Kashaf on this computer.</p></div></section>
  <section class="panel"><h2>From a file</h2><p>Any CSV file with an email column. Names, companies, job titles and cities are picked up by themselves.</p>
  <form id="csv" class="formgrid">${field('file', 'CSV file', '', 'file', 'accept=".csv,text/csv" required')}${field('group', 'Name this group', '', 'text', 'required maxlength=80')}<div class="full"><button>Bring them in</button></div></form></section></div>
  <div class="line"><h2 id="all">${many(d.counts.people, 'person', 'people')}</h2>${d.people.wait || d.people.unproven ? act('verify', 'Check them again') : ''}</div><p id="counts">${said()}</p>
  <div class="formgrid three actions">${select('filter', 'Group', [['', 'All groups'], ...groups])}${select('only', 'Show', [['', 'Everybody'], ['ready', 'Ready'], ['wait', 'Being checked'], ['unproven', 'Not proven'], ['bad', 'Bad addresses'], ['closed', 'Answered or blocked']])}${field('search', 'Search', '', 'search', 'placeholder="Name, company or address"')}</div><div class="scroll" id="people"></div>
  <details><summary>What leaves this computer when an address is checked</summary><p>Name services get the domain. The company's own servers and public services may be asked about the address. With a Reoon key, Reoon gets it too. Nothing else leaves.</p></details>`
}
function people() {
  const row = x => {
    const who = x.name || x.person, about = [who ? x.title : '', x.company, x.city].filter(Boolean).join(', ')
    const more = x.at !== 'closed' ? [x.ask && 'Permission needed first', x.fit && x.fit + ' for what you sell'] : [x.until && !x.won && 'Open again from ' + date(x.until)]
    return `<tr><td>${esc(who || x.company || 'No name')}<p>${esc(who ? about : x.city)}</p></td><td><bdi>${esc(x.email)}</bdi><p>${esc(x.groups.join(', '))}</p></td><td>${x.won ? badge(['Bought', 'ok']) : x.at === 'closed' ? badge(kinds[x.stop] || [sentence(reasons[x.stop] || 'Closed'), '']) : stateOf(x)}<p>${more.filter(Boolean).join('. ')}</p></td><td>${act('contact', 'Open', x.email)}</td></tr>`
  }
  const args = { group: $('[name=filter]').value, at: $('[name=only]').value, search: $('[name=search]').value }
  return list('#people', 'people', args, rows => `<table><thead><tr><th>Name and company</th><th>Address</th><th>Check</th><th></th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table>`, d.counts.people ? 'Nobody fits this.' : 'Nobody here yet.', 100)
}
async function searches() {
  const box = html => { if ($('#orders')) $('#orders').innerHTML = html }
  try {
    orders = await api('orders')
    box(orders.length
      ? `<p>Your searches in Kashaf. Everybody with an address comes in, and each address is checked.</p>${orders.map(x => `<div class="row"><div class="grow"><h3>${esc(nameOf(x))}</h3><p>${many(x.done || 0, 'customer')} ready</p></div>${act('bring', d.stats.groups[nameOf(x)] ? 'Bring in what is new' : 'Bring in', x.id)}</div>`).join('')}`
      : `<p>Kashaf has no searches yet. Start one there and it shows up here.</p>${act('orders', 'Look again', '', 'light')}`)
  } catch (err) {
    box(`<p>${esc(err.message)}</p>${act('orders', 'Look again', '', 'light')}`)
  }
}
async function bring(id) {
  if (!orders.length) await searches()
  const x = orders.find(o => String(o.id) === String(id))
  if (!x) throw Error('Kashaf no longer has this search')
  const group = nameOf(x), r = await api('import', { order: x.id, group })
  history.replaceState(null, '', '#contacts')
  await draw()
  $('[name=filter]').value = group
  people()
  toast(r.total ? `${many(r.added, 'new address', 'new addresses')} of ${r.total}. Each one is being checked.` : 'Nobody in this search has an address yet.')
}
async function contact(a) {
  const x = await api('contact', { email: a }), [, , means] = states[x.shared ? 'shared' : x.status] || [, , '']
  const dead = ['null_mx', 'nxdomain', 'gone'].includes(x.status) || x.blocked === 'hard_bounce', stop = x.blocked || x.stop
  const facts = [['Works there as', x.title], ['Decides there', x.person && x.person !== x.name ? x.person : ''], ['For what you sell', x.fit], ['Trade', x.trade], ['Place', [x.city, land(x.country)].filter(Boolean).join(', ')], ['Website', x.site], ['Kashaf saw', x.signals.map(s => seen[s] || s).join(', ')],
    ['How they write addresses', x.pattern], ['Also given for', x.also.join(', ')], ['Permission', x.consent], ['Note', x.note], ['Last checked', x.checked ? time(x.checked) : ''], ['Last seen there', x.seen ? date(x.seen) : '']]
  const sure = Object.entries(scores).filter(([k]) => k in x.marks).map(([k, t]) => [t, k === 'person' && x.theirs ? 'Yes' : x.marks[k] < 0 ? 'Nobody can tell' : x.marks[k] + '%'])
  const table = rows => `<table>${rows.filter(([, v]) => v).map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join('')}</table>`
  modal(a, `<p>${esc([x.name, x.company].filter(Boolean).join(', '))}</p><p>${stateOf(x.shared ? { status: 'shared' } : x)} ${x.won ? badge(['Bought', 'ok']) : stop ? badge(kinds[stop] || [sentence(reasons[stop] || stop), '']) : ''}</p><p>${esc(sentence(means, x.until && x.at === 'closed' ? 'Open again from ' + date(x.until) : ''))}</p>
  ${x.status === 'typo' && x.meant ? `<div class="actions">${act('meant', 'Change to ' + esc(x.meant), a, 'small')}</div>` : ''}
  ${table(facts)}${sure.length ? `<h3>How sure Kashaf is</h3>${table(sure)}` : ''}
  ${x.jobs.length ? `<h3>Campaigns</h3>${x.jobs.map(j => `<div class="row"><div class="grow"><h3>${esc(j.name)}</h3><p>${esc(sentence(`${Math.min(j.step, j.of)} of ${many(j.of, 'message')} sent`, reasons[j.why], j.more, ['ready', 'later'].includes(j.at) ? 'Next ' + time(j.next) : ''))}</p></div>${placeOf(j.at)}</div>`).join('')}` : ''}
  ${x.letters.length ? `<h3>Letters</h3>${x.letters.map(eventRow).join('')}` : ''}
  ${x.log.length ? `<details><summary>What Mersal decided about them, and why</summary>${x.log.map(logRow).join('')}</details>` : ''}
  <div class="actions">${act('verify', 'Check again', a)}${x.won ? act('won:no', 'They did not buy after all', a) : act('won', 'They bought', a)}${x.blocked ? '' : act('block', 'Never write to them', a)}${x.permission && !x.consent ? act('consent', 'They gave permission', a) : ''}${x.source && (dead || x.blocked) ? act('suppress', 'Block in Kashaf too', a) : ''}${x.source && dead && !x.cleaned ? act('remove', 'Delete it from Kashaf', a, 'small light danger') : ''}</div>`)
}

// ---- writing

const starters = {
  idea: { subject: 'question about {{company}}', body: 'Hi {{name}},\n\nI saw that {{company}} [something you noticed about them].\n\nWe help {{trade}} in {{city}} [the result you bring].\n\nWould a short example be useful?' },
  call: { subject: 'ten minutes about {{company}}', body: 'Hi {{name}},\n\n[Something you noticed about them] usually means [the problem it causes].\n\nWe solved that for [a similar company]. Could we talk about it for ten minutes this week?' },
}
const follow = [
  { days: 3, body: 'Hi {{name}},\n\nOne more thought on this. [A new angle, or a short proof]\n\nIs this yours to look after, or is there somebody better to ask?' },
  { days: 5, body: 'Hi {{name}},\n\nI don\'t want to fill your inbox, so this is my last note.\n\nIf this comes up later, reply here and I will send you the example.' },
  { days: 7, body: 'Hi {{name}},\n\n[Something new and useful for them]\n\nWorth a look?' },
]
function step(s, i) {
  return `<div class="step"><div class="line"><h3>${i ? 'Follow-up ' + i : 'First message'}</h3><div>${act('sample', 'Preview', i)} ${i ? act('delStep', 'Delete', i) : ''}</div></div><div class="formgrid">${i ? field('days', 'Days after the message before', s.days || 3, 'number', 'min=1 max=365') + field('at', 'Or on this date', when(s.at), 'datetime-local') : ''}<div class="full">${field('subject', 'Subject', s.subject, 'text', 'required maxlength=180')}</div>${area('body', 'Message', s.body, 8, 'required')}</div></div>`
}
function compose() {
  const origin = active.find(c => c.id === ref)
  return title(!origin ? 'New campaign' : origin.state === 'draft' ? 'Change it' : 'New version', link('campaigns', 'All campaigns', 'light')) + `<div class="grid"><form id="compose"><div class="formgrid">${field('name', 'Name, only you see it', origin?.name, 'text', 'required')}${select('group', 'Who gets it', groups.map(g => [g, `${g} (${d.stats.groups[g]})`]), origin?.group)}${field('start', 'Start on', when(origin?.start), 'datetime-local')}<div><small>Leave the date empty to start as soon as you approve. At least a day passes between two messages to the same person.</small></div></div>
  ${groups.length ? '' : `<p class="note">There is nobody to write to yet. ${link('contacts', 'Bring people in', 'small')}</p>`}
  <div class="actions">${act('template', 'Short question', 'idea') + act('template', 'Ask for a call', 'call')}</div>
  <p>These turn into what is known of each person. When something is not known, its sentence is left out.</p><code>{{name}} {{company}} {{title}} {{city}} {{trade}} {{site}} {{person}} {{brand}} {{sender}} {{booking}}</code>
  <div id="steps">${(origin?.steps || [starters.idea]).map(step).join('')}</div>
  <div class="actions">${act('addStep', 'Add a follow-up', '', 'light')}<button>Save and check</button></div></form>${preview}</div>`
}
const steps = () => $$('.step').map(el => Object.fromEntries([...el.querySelectorAll('input,textarea')].map(i => [i.name, i.name === 'at' ? unix(i.value) : i.name === 'days' ? +i.value : i.value])))
function sample(i = 0) {
  clearTimeout(pending)
  pending = setTimeout(async () => {
    try {
      const own = page === 'settings', s = own ? { subject: 'question about {{company}}', body: 'Hi {{name}},\n\nThis is how your message looks to {{company}}.\n\nWould a short example be useful?' } : steps()[i] || steps()[0]
      const v = await api('preview', { settings: own ? prefs().settings : undefined, step: s, group: own ? '' : $('[name=group]')?.value })
      if ($('main iframe')) letter($('main iframe'), $('#sampleTitle'), v)
    } catch (err) { toast(err.message, true) }
  }, 250)
}

// ---- campaigns

function campaigns() {
  const next = d.stats.next_slot > Date.now() / 1000 ? 'the next one can go ' + time(d.stats.next_slot) : 'the next one can go now'
  return title('Campaigns', campaignButtons()) + `<div id="alerts">${alertBar()}</div><section class="note">${d.stats.today} of ${d.stats.limit} sent today, ${next}.<p>Messages go out while Mersal is open and connected to your mail.</p></section>${listCampaigns() || '<p>No campaigns yet.</p>'}`
}
const label = s => sentence(places[s.at][0]) + (s.why && s.why !== 'wait' ? ', ' + (reasons[s.why] || s.why) : '')
function recipient(x) {
  const when = x.at === 'later' || x.at === 'ready' && x.next > Date.now() / 1000 ? time(x.next) : x.at === 'done' || x.at === 'unknown' ? time(x.sent) : ''
  const why = x.why === 'wait' ? '' : reasons[x.why]
  const buttons = x.at === 'held' ? (x.why === 'whose' ? act('release:theirs', 'It is theirs', x.email) + act('release:company', 'Write to the company', x.email) : act('release:go', 'Send it', x.email)) + act('release:out', 'Take out', x.email)
    : x.at === 'unknown' ? act('resolve:went', 'It went out', x.email) + act('resolve:again', 'It did not, send it', x.email)
      : ['ready', 'wait', 'later', 'out'].includes(x.at) ? act('exclude', 'Take out', x.email) : ''
  return `<div class="row whom"><div class="grow"><bdi>${esc(x.email)}</bdi><p>${esc([x.name, x.company].filter(Boolean).join(', '))}</p><small>${esc(sentence(why, x.more, when))}</small></div>${placeOf(x.at)}${buttons ? `<div class="actions">${buttons}</div>` : ''}</div>`
}
// Those of a campaign who stand in one place, with what can be done for all of them at once.
function recipients() {
  const c = active.find(x => x.id === dlg.dataset.campaign), s = c?.stand[$('[name=which]').value]
  const all = !s || s.n < 2 ? '' : s.at === 'held' ? (s.why === 'whose' ? act('release:theirs', 'All of these are theirs') + act('release:company', 'Write to the companies instead') : act('release:go', 'Send them all')) + act('release:out', 'Take them all out')
    : s.at === 'unknown' ? act('resolve:went', 'All of them went out') + act('resolve:again', 'None did, send them') : ''
  $('#together').innerHTML = all
  return list('#recipients', 'recipients', { id: c.id, at: s?.at || '', why: s ? s.why : undefined, search: $('[name=find]').value }, rows => rows.map(recipient).join(''), 'Nobody fits this.')
}
async function review(id) {
  const c = active.find(x => x.id === id)
  if (!c) throw Error('This campaign is gone')
  const editable = ['draft', 'paused'].includes(c.state), permission = sum(c, 'out', 'permission'), unproven = sum(c, 'out', 'unproven'), can = sum(c, 'ready') + sum(c, 'wait') + sum(c, 'later')
  const n = Object.keys(places).map(at => [sum(c, at), places[at][2]]).filter(([n]) => n).map(([n, t]) => `${number(n)} ${t}`).join(', ')
  const hole = c.steps.map(x => x.subject + '\n' + x.body).join('\n').match(/\[[A-Za-z][^\[\]\n]{2,90}\]/)
  // Whoever waits for a decision is shown first.
  const first = ['unknown', 'held'].map(at => c.stand.findIndex(s => s.at === at)).find(i => i >= 0) ?? ''
  const some = (await api('recipients', { id, at: sum(c, 'ready') ? 'ready' : '', limit: 50 })).rows
  const whom = `<details ${first === '' && editable ? '' : 'open'}><summary>Everybody in it (${number(c.people)})</summary><div class="formgrid">${select('which', 'Show', [['', 'Everybody'], ...c.stand.map((s, i) => [String(i), `${label(s)} (${number(s.n)})`])], String(first))}${field('find', 'Search', '', 'search', 'placeholder="Name, company or address"')}</div><div class="actions" id="together"></div><div id="recipients"></div></details>`
  const words = `<div class="formgrid">${select('sampleEmail', 'As it looks to', some.map(x => x.email))}${select('sampleStep', 'Message', c.steps.map((x, i) => [String(i + 1), i ? `Follow-up ${i}, ${x.at ? 'on ' + time(x.at) : many(x.days, 'day') + ' later'}` : 'First message, ' + time(c.start)]))}</div>
  <h3 id="reviewTitle"></h3><iframe sandbox="allow-same-origin" title="Preview of the message" id="reviewFrame"></iframe>`
  modal(c.name, `<p>${placeOf(c.state)} ${esc(n)}</p>${c.why ? `<p class="note">${esc(sentence(c.more || stills[c.why], c.state === 'paused' ? 'Nothing more goes out until you approve it again' : ''))}.</p>` : ''}
  ${!editable ? whom + `<details id="words"><summary>The ${c.steps.length > 1 ? 'messages' : 'message'}</summary>${words}</details>` : first === '' ? words + whom : whom + words}
  <details id="story"><summary>What happened in it, and why</summary><div id="history"></div></details>
  ${editable && permission ? `<form id="consent" data-id="${id}" class="note"><p>${many(permission, 'person lives', 'people live')} where permission comes before the first message. Write where you have it from and when, and they join in.</p>${field('note', 'Where the permission comes from', '', 'text', 'required minlength=6')}<div class="actions"><button class="small">Save</button></div></form>` : ''}
  ${editable && hole ? `<p class="note">There is still a part for you to fill in: ${esc(hole[0])}</p>` : editable ? `<form id="approve" data-id="${id}"><p>${d.settings.from ? `From <bdi>${esc(d.settings.from)}</bdi>, up to ${many(d.stats.limit, 'message')} a day.` : `Your mail is not connected yet. ${link('settings', 'Connect it', 'small light')}`}</p>
  ${unproven || c.unproven ? `<label class="check"><input type="checkbox" name="unproven" ${c.unproven ? 'checked' : ''}> Also write to the ${unproven ? many(unproven, 'address', 'addresses') : 'addresses'} that nobody could prove. Some of them may come back, and that hurts the name of your domain.</label>` : ''}
  <label class="check"><input required type="checkbox"> I have checked the people, the words and the dates, and I may write to all of them.</label><button ${can || unproven || sum(c, 'held') ? '' : 'disabled'}>Approve and start</button></form>` : ''}
  <div class="actions">${c.state === 'running' ? act('pause', 'Pause', id) : act('archive', 'Put away', id)}${c.reply ? '' : link('new/' + id, c.state === 'draft' ? 'Change it' : 'Make a new version', hole ? 'small' : 'light small')}</div>`)
  dlg.dataset.campaign = id
  async function show() {
    const v = await api('preview', { email: $('[name=sampleEmail]').value, step: c.steps[+$('[name=sampleStep]').value - 1] })
    if ($('#reviewFrame')) letter($('#reviewFrame'), $('#reviewTitle'), v)
  }
  $('[name=sampleEmail]').onchange = $('[name=sampleStep]').onchange = () => attempt(show)
  $('[name=which]').onchange = $('[name=find]').oninput = () => attempt(recipients)
  $('#story').ontoggle = () => attempt(() => chapters(id, '', '#history'))
  if ($('#words')) $('#words').ontoggle = () => attempt(show)
  await Promise.all([editable && show(), recipients()])
}

// ---- replies

const answers = { draft: 'Your answer waits for you to approve it', paused: 'Your answer is paused', running: 'Your answer is on its way', finished: 'Answered' }
const eventRow = x => {
  const to = x.instead || [x.named, x.post].filter(Boolean).join(', ')
  const until = { automatic: 'Away until ', meeting: 'For ', booked: 'On ', later: 'From ', supplier: 'From ' }[x.kind] || 'Named '
  const more = [x.until ? until + day(x.until) : '', to ? 'Write to ' + to : '', x.left ? (x.gone ? x.gone + ' no longer works there' : 'No longer works there') : '', x.first ? 'Answers for ' + x.first : '', answers[x.answer]]
  return `<div class="row"><div class="grow"><h3>${esc([x.name, x.company].filter(Boolean).join(', ') || x.email)}</h3><p dir="auto">${esc((['hard_bounce', 'rejected', 'bounce_review'].includes(x.kind) ? x.subject : x.body || x.subject).slice(0, 140))}</p><small>${esc(sentence(time(x.time), ...more))}</small></div>${kindOf(x.kind)}${act('thread', x.score != null && !x.answer && !['declined', 'unsubscribe'].includes(x.kind) ? 'Read and answer' : 'Open', x.id)}</div>`
}
let best = false
const letters = () => list('#messages', 'letters', { best }, rows => rows.map(eventRow).join(''), 'The first reply to a campaign shows up here.')
function inbox() {
  return title('Replies', act('sync', 'Read new mail', '', 'light')) + `<div id="alerts">${alertBar()}</div><p>${d.stats.synced ? `Last read ${time(d.stats.synced)}` : 'Your mail was not read yet'}. Mersal says what each reply means and you decide what goes back.</p>
  <div class="actions">${act('sort', best ? 'Newest first' : 'Most promising first')}</div><div id="messages"></div>
  <details id="ours"><summary>Everything that was sent (${number(d.counts.sent)})</summary><div id="sent"></div></details>`
}
async function thread(id) {
  const v = await api('thread', { id }), last = v.talk.find(x => x.id === v.last), c = v.contact
  const meaning = x => x.read ? `<div class="formgrid">${select('kind', 'Mersal read this as', readings.map(k => [k, kinds[k][0]]), x.kind).replace('<select', `<select data-id="${x.id}"`)}<div>${x.because ? `<small>Because of “${esc(x.because)}”</small>` : ''}</div></div>` : ''
  const later = last?.until && ['later', 'supplier'].includes(last.kind) ? when(unix(last.until + 'T10:00')) : ''
  const lost = last?.kind === 'referral' && !last.instead && v.company && (last.named || last.post), who = last && [last.named, last.post].filter(Boolean).join(', ')
  const a = v.answer, done = a && ['running', 'finished'].includes(a.state)
  // What stands under each of our own letters is left out here.
  const ours = x => ['accepted', 'uncertain', 'lost'].includes(x.kind), words = x => ours(x) ? x.body.replace(/\n[^\n]*\nUnsubscribe: [^]*$/, '').trim() : x.body
  modal([c.name, c.company].filter(Boolean).join(', ') || c.email, v.talk.map(x => `<div class="thread ${ours(x) ? 'out' : ''}">${kindOf(x.kind)} <small><bdi>${esc(x.email)}</bdi>, ${time(x.time)}</small><h3>${esc(x.subject)}</h3><pre dir="auto">${esc(words(x))}</pre>${x.id === v.last ? meaning(x) : ''}</div>`).join('')
    + (last?.instead ? `<div class="actions">${act('refer', 'Write to ' + esc([last.named, last.instead].filter(Boolean).join(', ')), last.id, 'small')}</div>` : lost ? `<p class="note" id="seek">Kashaf looks for ${esc(who)}.</p>` : '')
    + (a ? `<p class="note">${answers[a.state]}${a.state === 'running' && a.start > Date.now() / 1000 ? ', and goes out ' + time(a.start) : ''}. ${act('review', 'Open', a.id)}</p>` : '')
    + (v.open && !done ? `<form id="response" data-id="${last.id}" data-old="${a?.id || ''}" data-subject="${esc(last.subject)}" data-to="${esc(last.email)}">${area('body', 'Your answer', v.draft, 7, 'required')}<div class="formgrid actions">${field('start', 'Send on, empty for now', later, 'datetime-local')}</div><button>Check and send</button></form>` : '')
    + `<div class="actions">${act('contact', 'Everything about them', c.email)}${last && !c.won ? act('won', 'They bought', c.email) : ''}</div>`)
  dlg.scrollTop = dlg.scrollHeight
  if (!lost) return
  const say = t => { if ($('#seek')) $('#seek').innerHTML = t }
  try {
    const r = await api('seek', { id: last.id }), name = esc([r.name, r.title].filter(Boolean).join(', '))
    say(!r ? `Kashaf knows nobody there who fits “${esc(who)}”. Ask for the address in your answer.` : r.email ? `Kashaf knows who that is. ${act('refer', `Write to ${name}`, last.id, 'small')}` : `Kashaf knows who that is: ${name}. It has no address of theirs that is sure. Ask for it in your answer.`)
  } catch (err) { say(esc(err.message)) }
}

// ---- meetings

function calendar() {
  return title('Meetings') + `<div class="grid"><form class="panel" id="meeting"><h2>New meeting</h2><div class="formgrid">${field('title', 'What it is about', '', 'text', 'required') + field('start', 'Starts, in your time', '', 'datetime-local', 'required') + field('minutes', 'Minutes', 30, 'number', 'min=5 max=480 required') + field('link', 'Link, if you have one', '', 'url') + field('guest', 'Address of your guest, if they are in your audience', '', 'email')}</div><p>Without a link you get a new Jitsi room. Send the link to your guest yourself. Mersal invites nobody, and your guest gets no more messages of a campaign. Invitations that come by mail show up here by themselves.</p><button>Save the meeting</button></form>
  <section><h2>Coming up</h2>${d.meetings.filter(m => m.end > Date.now() / 1000 - 3600).sort((a, b) => a.start - b.start).map(m => `<div class="row"><div class="grow"><h3>${esc(m.title)}</h3><p>${time(m.start)}, ${Math.round((m.end - m.start) / 60)} minutes${m.guest ? `, with ${esc(m.guest)}` : ''}</p>${/^https:/.test(m.link) ? `<a target="_blank" rel="noreferrer" href="${esc(m.link)}"><small>${esc(m.link)}</small></a>` : ''}<div class="actions">${m.link ? act('copy', 'Copy the link', m.id) : ''}${act('ics', 'Add to your calendar', m.id)}${m.guest ? act('contact', 'Who it is', m.guest) : ''}${act('cancel_meeting', 'Delete', m.id)}</div></div></div>`).join('') || '<p>No meetings yet.</p>'}</section></div>`
}
function ics(m) {
  const at = t => new Date(t * 1000).toISOString().replaceAll(/[-:]/g, '').replace('.000', '')
  const text = t => t.replace(/[\\,;]/g, '\\$&').replace(/[\r\n]/g, '')
  const file = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//OpenSiraj//Mersal//EN', 'BEGIN:VEVENT', 'UID:' + m.id + '@mersal.local', 'DTSTAMP:' + at(Math.floor(Date.now() / 1000)), 'DTSTART:' + at(m.start), 'DTEND:' + at(m.end), 'SUMMARY:' + text(m.title), ...(m.link ? ['LOCATION:' + text(m.link), 'URL:' + m.link] : []), 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([file], { type: 'text/calendar' }))
  a.download = 'Mersal.ics'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

// ---- the log

const logRow = (x, one) => {
  const why = ['reply', 'correct', 'bounce'].includes(x.what) ? kinds[x.why]?.[0].toLowerCase() : ['halt', 'later', 'hold', 'out', 'stop', 'again'].includes(x.what) ? (x.what === 'halt' ? stills : reasons)[x.why] : ''
  const what = x.what === 'won' && x.why === 'no' ? 'They did not buy after all' : x.what === 'halt' && !x.why ? 'Paused by you' : told[x.what] || x.what
  return `<div class="row tight"><div class="grow"><h3>${esc([what, why].filter(Boolean).join(', '))}</h3>${x.more ? `<p>${esc(sentence(x.more))}</p>` : ''}<small>${esc([x.email, one !== true && x.name && `“${x.name}”`, x.step && 'message ' + x.step].filter(Boolean).join(', '))}</small></div><small>${time(x.time)}</small></div>`
}
// The log is long, so it goes on from the last line that is shown.
async function chapters(campaign, email, box, more = false) {
  const el = $(box)
  if (!el) return
  const old = more ? el.rows || [] : [], rows = await api('log', { campaign, email, after: old.at(-1)?.n || 0, limit: 60 })
  if (!el.isConnected) return
  el.rows = [...old, ...rows]
  el.next = () => chapters(campaign, email, box, true)
  el.innerHTML = (el.rows.map(x => logRow(x, !!campaign)).join('') || '<p class="empty">Nothing yet.</p>') + (rows.length === 60 ? `<div class="actions">${act('on', 'Show more', box)}</div>` : '')
}
const story = () => chapters($('[name=of]').value, $('[name=about]').value.trim(), '#log')
function log() {
  return title('Log') + `<p>Every message Mersal sent, held back or stopped, and why.</p><div class="formgrid actions">${select('of', 'Campaign', [['', 'All campaigns'], ...active.map(c => [c.id, c.name])], ref)}${field('about', 'One address', '', 'email')}</div><div id="log"></div>`
}

// ---- settings

const zones = () => Intl.supportedValuesOf('timeZone')
function settings() {
  const p = d.settings, here = Intl.DateTimeFormat().resolvedOptions().timeZone, fresh = !p.from
  logo = p.logo
  const f = (k, t, type = 'text', more = '') => field(k, t, p[k], type, more)
  const kept = i => d.credentials[i] ? 'placeholder="Saved"' : ''
  const dns = ['spf', 'dkim', 'dmarc'].filter(k => d.dns?.[k] === false).map(k => k.toUpperCase())
  const connected = d.stats.synced && !d.stats.issue
  return title('Settings', d.credentials[0] ? act('sync', 'Test the connection', '', 'light') : '') + `<div id="alerts">${alertBar(true)}</div><div class="grid"><form id="settings" autocomplete="off">
  <section><h2>Your mail</h2><p>${connected ? 'Connected. Last read ' + time(d.stats.synced) + '.' : 'Enter the address and its password. Mersal finds the servers and tests the connection by itself.'}</p><div class="formgrid actions">
  ${f('from', 'Your address', 'email', 'placeholder="you@yourcompany.com" autocomplete="off"')}${field('smtp_password', 'Its password', '', 'password', `autocomplete="new-password" ${kept(0)}`)}</div>
  <div id="hint"></div>${dns.length ? `<p class="note danger">Your domain has no ${dns.join(' and no ')} record. Without it your mail goes to spam. Your mail provider explains how to add it.</p>` : ''}
  ${d.keeps ? `<label class="check"><input type="checkbox" name="remember" ${d.remember || fresh ? 'checked' : ''}> Keep the password on this computer, locked away by the system, so that Mersal goes on after a restart.</label>` : '<p class="note">This computer has no keyring that could lock the password away, so Mersal does not keep it. Enter it again after a restart.</p>'}
  ${d.starts == null ? '' : `<label class="check"><input type="checkbox" name="starts" ${d.starts ? 'checked' : ''}> Open Mersal together with this computer, so that campaigns go on by themselves.</label>`}
  <details id="servers"><summary>Servers</summary><div class="formgrid actions">${f('smtp', 'Sends through')}${select('port', 'Port', ['587', '465'], String(p.port))}${f('imap', 'Receives through')}${f('selector', 'DKIM selector')}${f('login', 'User name, if it is not the address')}${field('imap_password', 'Password for receiving, if it is another one', '', 'password', `autocomplete="new-password" ${d.credentials[1] ? 'placeholder="Saved"' : ''}`)}</div></details></section>
  <section><h2>How you look</h2><div class="formgrid actions">${f('brand', 'Your company')}${f('sender', 'Your name')}${f('address', 'Postal address of your company')}${f('booking', 'Link to book a meeting, if you have one', 'url')}${f('color', 'Color', 'color')}${select('font', 'Font', ['Arial', 'Tahoma', 'Georgia', 'Verdana'], p.font)}<div class="full">${field('logo', 'Logo, PNG or JPEG up to 256 KB', '', 'file', 'accept="image/jpeg,image/png"')}${p.logo ? `<div class="actions">${act('clearLogo', 'Remove the logo')}</div>` : ''}</div>${area('signature', 'Signature, under your name', p.signature, 3)}</div></section>
  <section><h2>How much, and when</h2><div class="formgrid actions">${f('daily', 'Messages a day', 'number', 'min=1 max=1000') + f('gap', 'Seconds between two messages', 'number', 'min=60 max=86400') + select('zone', 'Your time zone', [...new Set(['UTC', p.zone, here, ...zones()])], fresh ? here : p.zone)}</div><p>A new mailbox does best with 20 a day at first, and a little more every week.</p></section>
  <section><h2>A second opinion on addresses <small>optional</small></h2><p>Mersal checks every address by itself. If you have a Reoon account, its key adds a second look at those nobody could prove. Free accounts get 20 checks a day, and Reoon looks at a new account before its key works.</p><div class="formgrid actions">${field('reoon_key', 'Reoon key', '', 'password', `autocomplete="off" ${kept(3)}`)}<div>${d.reoon ? `<small>${esc(d.reoon)}</small>` : ''}${d.credentials[3] ? `<div class="actions">${act('forgetReoon', 'Remove the key')}</div>` : ''}</div></div></section>
  <details><summary>One-click unsubscribe and the form on your website</summary><p>People can always unsubscribe by mail. For one click, or to receive the form on your website here, run the small relay from our GitHub page on your own server.</p><div class="formgrid actions">${f('bridge', 'Address of the relay', 'url')}${field('relay_token', 'Its token', '', 'password', kept(2))}</div></details>
  ${active.some(c => c.state === 'running') ? '<p class="note">When something here changes, the running campaigns pause until you approve them again.</p>' : ''}<div class="actions"><button>Save</button>${d.credentials.some(Boolean) ? act('clearPasswords', 'Forget the passwords') : ''}</div></form>${preview}</div>`
}
function prefs() {
  const { smtp_password, imap_password, relay_token, reoon_key, remember, starts, ...p } = data($('#settings'))
  return { smtp_password, imap_password, relay_token, reoon_key, remember: !!remember, settings: { ...p, logo, daily: +p.daily, port: +p.port, gap: +p.gap } }
}
const passwords = {
  own: () => '',
  app: s => s === 'Google Workspace' ? 'Google wants an app password here, not your usual one. <a target="_blank" rel="noreferrer" href="https://myaccount.google.com/apppasswords"><u>Make one at Google</u></a> and paste it.' : `${esc(s)} wants an app password here, not your usual one. You make it in the security settings of your account there.`,
  microsoft: () => 'This mailbox is at Microsoft, and Microsoft no longer lets a program in with a password. Send from a mailbox at Google Workspace, Zoho or your hosting company instead.',
}
async function lookUp() {
  const f = $('#settings'), from = f.elements.from.value.trim()
  if (!from.includes('@') || from === d.settings.from) return
  $('#hint').innerHTML = '<p>Looking for the servers of this mailbox.</p>'
  try {
    const r = await api('find', { from })
    if (!$('#settings') || f.elements.from.value.trim() !== from) return
    for (const k of ['smtp', 'port', 'imap', 'selector']) f.elements[k].value = r[k]
    const missing = [!r.smtp && 'the server that sends', !r.imap && 'the server that receives', !r.selector && !r.free && 'the DKIM selector'].filter(Boolean)
    if (missing.length) $('#servers').open = true
    $('#hint').innerHTML = `<p class="note">${r.service ? `This mailbox is at ${esc(r.service)}. ` : ''}${passwords[r.password](r.service)}${missing.length ? ` We could not find ${missing.join(', ')}. Your mail provider can tell you.` : r.password === 'own' ? 'The servers are filled in.' : ''}${r.free && r.password !== 'microsoft' ? ' People trust mail from your own domain more than from a free mailbox.' : ''}</p>`
  } catch (err) { if ($('#hint')) $('#hint').innerHTML = `<p class="note danger">${esc(err.message)}</p>` }
}

// ---- WhatsApp. A draft stays on this computer until the user opens the chat.
const campaignButtons = () => `<div class="actions">${link('new', 'New campaign')}${link('whatsapp/new', 'New WhatsApp campaign', 'light')}</div>`
const waExample = 'Hi {{name}},\n\nThanks for asking about our services. Would a short example for {{company}} be useful?\n\nReply STOP to opt out.'
let waHead, waProposal, waDraft, waTimer
function whatsapp() {
  if (ref !== 'new') return title('WhatsApp', link('whatsapp/new', 'New WhatsApp campaign')) +
    `<div class="grid"><section id="waNext" aria-live="polite">Checking the queue…</section>
    <aside><div class="line"><h2>Campaigns</h2>${act('waRefresh','Refresh')}</div><div id="waList"></div>
    <details class="top"><summary>Record an opt-out</summary>
    <form id="waStop">${field('phone','WhatsApp number with country code','','tel','required placeholder="+44 …"')}<div class="actions"><button>Block this number</button></div></form></details></aside></div>`
  const preset = waProposal || {}
  waProposal = null
  waDraft = { ticket: crypto.randomUUID(), rows: [], order: preset.order }
  return title('New WhatsApp campaign', link('whatsapp','View queue','light')) +
    `<div class="grid"><form id="waForm">
      ${field('name','Campaign name',preset.name,'text','required maxlength="100" placeholder="Trade rates for partners"')}
      <div class="line top"><h2>Recipients</h2>${act('waSearch','Load Kashaf searches')}</div>
      <p>Choose people who asked to hear from you on WhatsApp. A listed number alone does not give permission.</p>
      <div id="waOrders"></div>
      <div id="waContacts"></div>
      <details><summary>Add a number manually</summary>
      <div class="formgrid">${field('phone','International number','','tel','placeholder="+44 …"')}${field('person','First name')}${field('company','Company')}${field('city','City')}${field('trade','Trade')}${act('waAdd','Add recipient','','light')}</div></details>
      <h2 class="top">Message</h2>
      <div class="actions">${['name','company','trade','city'].map(x=>act('waInsert','{{'+x+'}}',x)).join('')}</div>
      ${area('body','Personalize the text', preset.body ?? waExample,7,'required maxlength="1200"')}
      <p>If a number has no verified name, “Hi {{name}}” becomes “Hi there”.</p>
      <div class="top">${field('proof','How and when did they opt in?', '', 'text','required minlength="4" maxlength="300" placeholder="For example, a WhatsApp request on 2 May"')}</div>
      <label class="check"><input type="checkbox" name="consent" required> Each selected recipient opted in to these WhatsApp messages.</label>
      <div class="actions"><button>Save and check</button>${link('whatsapp','Cancel','light')}</div>
    </form>
    <aside class="waPreview"><div class="line"><h2>Message preview</h2><span class="pill" id="waCount"></span></div>
      <div id="waWho"></div><p id="waFor"></p><div class="waMessage" id="waText" dir="auto"></div>
      <p id="waLength"></p><p>Review each draft in WhatsApp before pressing Send. Mersal opens up to 40 chats in any 24 hours across all campaigns.</p>
    </aside></div>`
}
function waSelected(){
  return $$('#waContacts input:checked').map(x=>waDraft.rows[+x.value])
}
function waPreview(){
  const f=$('#waForm')
  if (!f) return
  const chosen=waSelected(), index=Number($('#waWho select')?.value)||0
  const p=chosen[index] || chosen[0] || {name:'Alex',company:'Example Travel',city:'London',trade:'travel agencies'}
  const body=f.elements.body.value.replace(/{{\s*(name|company|city|trade)\s*}}/g,(_,key)=>p[key] || (key==='name'?'there':'[missing '+key+']'))
  $('#waCount').textContent=many(chosen.length,'recipient')
  $('#waFor').textContent=chosen.length?[p.company,p.phone].filter(Boolean).join(' · '):'Sample with fictional details'
  $('#waText').textContent=body
  $('#waLength').textContent=number([...body].length)+' characters'
}
function waChoice(){
  const chosen=waSelected()
  $('#waWho').innerHTML=chosen.length>1?select('recipient','Preview for',chosen.map((x,i)=>[i,x.company || x.phone]),0):''
  waPreview()
}
function waRows(rows, checked){
  const seen=new Set(waDraft.rows.map(x=>x.phone))
  const extra=rows.filter(x=>!seen.has(x.phone))
  if(!extra.length) return toast(rows.length?'These numbers are already listed.':'No eligible numbers marked WhatsApp in that search.')
  if(!$('#waRecipients')) $('#waContacts').innerHTML='<div class="waScroll" id="waRecipients"></div>'
  const first=waDraft.rows.length
  waDraft.rows.push(...extra)
  $('#waRecipients').insertAdjacentHTML('beforeend',extra.map((p,i)=>`<label class="row tight">
    <input type="checkbox" value="${first+i}" ${checked?'checked':''}><span class="grow">${esc([p.name,p.company].filter(Boolean).join(' · ')||p.phone)}
    <small>${esc([p.phone,p.city].filter(Boolean).join(' · '))}</small></span></label>`).join(''))
  waChoice()
}
async function waSearch(){
  const current=waDraft
  const rows=await api('orders')
  if (!$('#waOrders') || current!==waDraft) return
  $('#waOrders').innerHTML=rows.length?select('order','Search in Kashaf',rows.map(x=>[x.id,nameOf(x)]),current.order)+
    `<div class="actions">${act('waLoad','Show WhatsApp numbers','','light')}</div>`:'<p>No searches yet. Open Kashaf to find businesses, or add a number below.</p>'
}
async function waQueue(){
  const {campaigns,head,used,limit,next,active}=await api('wa_status')
  if (!$('#waNext')) return
  clearTimeout(waTimer)
  if(next && head?.state==='waiting') waTimer=setTimeout(()=>{if($('#waNext'))attempt(waQueue)},Math.min(86401000,Math.max(1000,next*1000-Date.now()+350)))
  waHead=head
  const review=head?.state==='review'
  $('#waNext').innerHTML=`<div class="line"><h2>${review?'Check the open chat':head?'Next conversation':'Queue empty'}</h2>
    <span class="pill">${used} of ${limit} opened in 24h</span></div>`+(head?
    `<p>${esc(head.name)}</p><section class="waPreview"><h3>${esc(head.company||head.phone)}</h3><p>${esc(head.phone)}</p>
      <div class="waMessage" dir="auto">${esc(head.message)}</div>
      <p>${review?'Check WhatsApp first. Mark sent only if you pressed Send. Skipping still counts the opened chat.':head.blocked?'This contact is blocked. Skip to continue.':next?'Available after '+new Date(next*1000).toLocaleString('en-GB')+'. Refresh when ready.':'Use this browser’s WhatsApp account. You review and press Send in WhatsApp.'}</p>
      ${!review&&!next&&!head.blocked?select('waClient','Open with',[['web','WhatsApp Web in this browser'],['link','WhatsApp link (wa.me)']],'web'):''}
      <div class="actions">${review?act('waSent','Mark sent',head.id,''):!next&&!head.blocked?act('waOpen','Open in WhatsApp',head.id,''):''}
      ${act('waSkip','Skip',head.id,'light')}${act('waBlock','Opted out',head.id,'light')}</div></section>`:
    '<p>Choose New WhatsApp campaign to prepare a message for people who opted in.</p>')+
    '<p>Campaigns run in order. All share one rolling limit on this computer. WhatsApp can apply its own restrictions. Record any STOP requests here.</p>'
  $('#waList').innerHTML=campaigns.map(c=>`<div class="row"><div class="grow"><h3>${esc(c.name)}</h3>
    <p>${c.sent} marked sent · ${c.left} left · ${c.total-c.left-c.sent} skipped or blocked</p></div>
    ${badge([c.stopped?'Stopped':c.id===active?'Current':c.left?'Queued':'Finished',c.id===active?'ok':''])}${c.left?act('waCancel','Stop',c.id):''}</div>`).join('')||'<p>No campaigns yet.</p>'
}
async function waClick(op,id){
  const f=$('#waForm')
  if(op==='waSearch')return waSearch()
  if(op==='waLoad'){
    const current=waDraft
    const r=await api('wa_people',{order:+f.elements.order.value})
    if(!$('#waForm') || current!==waDraft)return
    if(r.limited)toast('Checked the first 10,000 results. Narrow your search for more.')
    return waRows(r.people,false)
  }
  if(op==='waAdd'){
    const val=k=>f.elements[k].value.trim().slice(0,160)
    const phone=val('phone').replace(/[ ().-]/g,'')
    if(!/^\+[1-9][0-9]{6,14}$/.test(phone)) throw Error('Enter + followed by the country code and number.')
    waRows([{phone,company:val('company'),name:val('person'),trade:val('trade'),city:val('city')}],true)
    for(const k of ['phone','company','person','trade','city'])f.elements[k].value=''
    return
  }
  if(op==='waInsert'){
    const field=f.elements.body
    field.setRangeText('{{'+id+'}}',field.selectionStart,field.selectionEnd,'end')
    field.focus()
    return waPreview()
  }
  if(op==='waRefresh')return waQueue()
  if(op==='waCancel'){
    if(!confirm('Stop this campaign and skip all remaining conversations?'))return
    await api('wa_cancel',{id:+id})
    return waQueue()
  }
  const item=waHead
  if(!item || +id!==item.id)return waQueue()
  if(op==='waOpen'){
    const useWeb=$('[name=waClient]')?.value==='web'
    const tab=window.open('about:blank','_blank')
    if(!tab)throw Error('Allow pop-ups for Mersal to open WhatsApp.')
    tab.opener=null
    try {
      const {url}=await api('wa_open',{id:item.id,state:item.state})
      if(!/^https:\/\/wa\.me\/[1-9][0-9]+\?text=/.test(url))throw Error('Check the WhatsApp number.')
      const link=new URL(url)
      const web=new URL('https://web.whatsapp.com/send')
      web.searchParams.set('phone',link.pathname.slice(1))
      web.searchParams.set('text',link.searchParams.get('text'))
      tab.location.replace(useWeb?web.href:url)
    } catch(err) { tab.close(); throw err }
    finally { await waQueue() }
    return
  }
  if(op==='waBlock'){
    if(!confirm('Block '+item.phone+' in all WhatsApp campaigns?'))return
    await api('wa_optout',{phone:item.phone})
  }else if(op==='waSkip'||op==='waSent')await api(op==='waSkip'?'wa_skip':'wa_sent',{id:item.id,state:item.state})
  return waQueue()
}
async function waSave(v){
  const people=waSelected()
  if(!people.length)throw Error('Select WhatsApp recipients or add a number first.')
  if(!confirm('Queue '+many(people.length,'conversation')+' for manual review? You send each message in WhatsApp.'))return
  await api('wa_queue',{name:v.name,body:v.body,proof:v.proof,consent:v.consent==='on',ticket:waDraft.ticket,people})
  location.hash='whatsapp'
}

// ---- moving about

// Says whether anything is new.
async function refresh() {
  const v = await api('state', { since: d?.version })
  $('#local').className = ''
  $('#local').textContent = 'On your computer'
  if (v.same) return false
  d = v
  groups = Object.keys(d.stats.groups)
  active = d.campaigns
  return true
}
async function draw() {
  clearTimeout(pending)
  if (dlg.open) dlg.close()
  ;[page, ref] = (location.hash.slice(1) || 'home').split('/')
  if (!Object.hasOwn(sections, page) && page !== 'new') page = 'home'
  await refresh()
  paint()
}
function paint() {
  clearTimeout(waTimer)
  $('nav').innerHTML = Object.entries(sections).map(([k, v]) => `<a class="${k === (page === 'new' ? 'campaigns' : page) ? 'active' : ''}" href="#${k}">${v}</a>`).join('')
  $('main').innerHTML = ({ home, contacts: audience, new: compose, campaigns, whatsapp, inbox, calendar, log, settings })[page]()
  if (page === 'whatsapp') {
    if (ref === 'new') {
      waPreview()
      if (waDraft.order) attempt(waSearch)
    } else attempt(waQueue)
  }
  if (page === 'contacts') {
    attempt(people)
    searches()
  }
  if (page === 'inbox') {
    attempt(letters)
    $('#ours').ontoggle = () => attempt(() => list('#sent', 'letters', { sent: true }, rows => rows.map(eventRow).join(''), 'Nothing yet.'))
  }
  if (page === 'log') attempt(story)
  if (page === 'new' || page === 'settings') sample()
  $('nav .active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
async function attempt(fn, b) {
  if (b) b.disabled = true
  try { await fn() } catch (err) { toast(err.message, true) } finally { if (b) b.disabled = false }
}
// The request ID lives only in a local fragment. Consume it once, with the page key.
// Never put secrets, approval flags or a campaign body into the URL.
async function agentReview(id) {
  history.replaceState(null, '', '#home')
  const { action, args } = await api('agent_take', { id })
  if (action === 'whatsapp') {
    waProposal = args
    history.replaceState(null, '', '#whatsapp/new')
    return draw()
  }
  if (action === 'settings') {
    history.replaceState(null, '', '#settings')
    await draw()
    const form = $('#settings')
    const changes = { ...args }
    if (args.from && args.from.toLowerCase() !== d.settings.from.toLowerCase()) {
      for (const k of ['smtp', 'imap', 'selector', 'login']) changes[k] ??= ''
    }
    for (const [key, value] of Object.entries(changes)) {
      const field = form.elements.namedItem(key)
      if (!field || field.type === 'password' || field.type === 'file') continue
      if (field.type === 'checkbox') field.checked = value === true
      else {
        if (field.tagName === 'SELECT' && ![...field.options].some(x => x.value === String(value))) field.add(new Option(String(value), String(value)))
        field.value = String(value)
      }
    }
    if (args.remove_logo) logo = ''
    $('#servers').open = true
    const notice = document.createElement('section')
    notice.innerHTML = '<h2>Review your agent’s changes</h2><p>Check the mail servers and sender before entering any password. Save to apply. Leaving this page discards these changes.</p><p class="note"></p>'
    notice.lastChild.textContent = 'Proposed fields · ' + Object.keys(changes).join(', ')
    form.prepend(notice)
    if (args.choose_logo) form.elements.logo?.focus()
    return sample()
  }
  if (action === 'approve') {
    history.replaceState(null, '', '#campaigns')
    await draw()
    if (!active.some(c => c.id === args.id && c.revision === args.revision)) throw Error('Campaign changed. Ask for a fresh review.')
    return review(args.id)
  }
  const labels = {
    clear: 'Forget all saved credentials', forget_reoon: 'Remove the Reoon key', starts: 'Change startup preference',
    block: 'Stop all mail to this contact', correct: 'Change reply classification', resolve: 'Resolve uncertain delivery',
    cleanup: args.remove ? 'Remove the address from Kashaf' : 'Suppress the address in Kashaf',
    consent: 'Record permission to contact', release: 'Decide held recipients', won: 'Change conversion status',
    archive: 'Archive campaign', exclude: 'Exclude a recipient', refer: 'Add referral', meant: 'Correct the email address',
    cancel_meeting: 'Delete meeting'
  }
  if (!Object.hasOwn(labels, action)) throw Error('Unknown request')
  const campaign = active.find(c => c.id === args.id)
  const details = Object.entries(args).map(([k,v]) => '<p><b>'+esc(k)+'</b> · '+esc(v)+'</p>').join('')
  modal(labels[action], '<p>Your agent requested this change. Check the details before confirming.</p>' +
    (campaign ? '<p>'+esc(campaign.name)+' · '+number(campaign.people)+' recipients</p>' : '') + details +
    '<div class="actions"><button id="accept-agent">Confirm change</button>'+act('close','Cancel','','light')+'</div>')
  $('#accept-agent').onclick = e => attempt(async () => {
    if (action === 'cleanup') {
      if (prompt('Type the exact email address to confirm') !== args.email) return
      args.confirm = args.email
    }
    if (action === 'clear' || action === 'forget_reoon') {
      await api('settings', { settings:d.settings, remember:d.remember, [action]:true })
    } else await api(action, args)
    await draw()
    toast('Saved')
  },e.currentTarget)
}

const arrive = async () => {
  const order = /^#contacts\/(\d+)$/.exec(location.hash)?.[1]
  await draw()
  if (order) await bring(order)
  if (page === "home" && /^#agent\/[a-f0-9]{40}$/.test(location.hash)) await agentReview(ref)
}
window.addEventListener('hashchange', () => { window.scrollTo(0, 0); attempt(arrive) })
document.addEventListener('input', e => {
  if (e.target.closest('#waContacts')) return waChoice()
  if (e.target.closest('#waForm')) return waPreview()
  if (e.target.closest('#compose')) sample(Math.max(0, $$('.step').indexOf(e.target.closest('.step'))))
  if (e.target.closest('#settings')) sample()
  if (['filter', 'only', 'search'].includes(e.target.name)) attempt(people)
  if (['of', 'about'].includes(e.target.name)) attempt(story)
})
document.addEventListener('change', e => {
  const t = e.target
  if (t.name === 'from') lookUp()
  if (t.name === 'kind') attempt(async () => { await api('correct', { id: t.dataset.id, kind: t.value }); await thread(t.dataset.id) })
  if (t.name === 'file' && t.files[0] && !$('#csv [name=group]').value) $('#csv [name=group]').value = t.files[0].name.replace(/\.csv$/i, '').replace(/[_-]+/g, ' ').slice(0, 80)
  if (t.name === 'logo' && t.files[0]) {
    const file = t.files[0]
    if (file.size > 262144 || !['image/jpeg', 'image/png'].includes(file.type)) {
      t.value = ''
      return toast('Choose a PNG or JPEG of up to 256 KB', true)
    }
    const r = new FileReader()
    r.onload = () => { logo = r.result; sample() }
    r.readAsDataURL(file)
  }
})
document.addEventListener('submit', e => {
  e.preventDefault()
  const f = e.target, v = data(f), id = f.dataset.id
  attempt(async () => {
    switch (f.id) {
      case 'waForm': return waSave(v)
      case 'waStop':
        if(!confirm('Remove this number from all current and future WhatsApp campaigns?'))return
        await api('wa_optout',{phone:v.phone})
        f.reset()
        toast('Number blocked in WhatsApp campaigns.')
        return waQueue()
      case 'csv': {
        if (v.file.size > 1500000) throw Error('Split the file into parts of up to 1.5 MB')
        const r = await api('import', { group: v.group, csv: await v.file.text() })
        await draw()
        return toast(`${many(r.added, 'new address', 'new addresses')} of ${r.total}. Each one is being checked.`)
      }
      case 'compose': {
        const r = await api('draft', { name: v.name, group: v.group, start: unix(v.start), steps: steps() })
        // A draft that was changed takes the place of the one before it.
        if (active.find(c => c.id === ref)?.state === 'draft') await api('archive', { id: ref })
        history.pushState(null, '', '#campaigns')
        await draw()
        return review(r.draft)
      }
      case 'settings': {
        const runs = () => active.some(c => c.state === 'running'), before = runs()
        await api('settings', prefs())
        if (d.starts != null && !!v.starts !== d.starts) await api('starts', { on: !!v.starts })
        await refresh()
        if (!d.credentials[0] || !d.settings.from) {
          await draw()
          return toast('Saved')
        }
        toast('Saved. Connecting to your mail.')
        let wrong
        try { await api('sync') } catch (err) { wrong = err }
        await draw()
        const stopped = before && !runs() ? ' Your campaigns are paused. Look at them once with the new settings and approve them again.' : ''
        return wrong ? toast(wrong.message + stopped, true) : toast('Connected. Mersal can send, and reads the replies.' + stopped)
      }
      case 'meeting':
        await api('meeting', { ...v, start: unix(v.start), minutes: +v.minutes })
        return draw()
      case 'consent':
        await api('consent', { id, note: v.note })
        await refresh()
        return review(id)
      case 'approve': {
        const c = active.find(c => c.id === id), n = sum(c, 'ready') + sum(c, 'wait') + sum(c, 'later') + (v.unproven ? sum(c, 'out', 'unproven') : 0), held = sum(c, 'held')
        if (!confirm(`Start “${c.name}” for ${many(n, 'person', 'people')}? These are real messages.${held ? ` ${many(held, 'more waits', 'more wait')} until you decide.` : ''}`)) return
        await api('approve', { id, revision: c.revision, authorized: true, unproven: !!v.unproven })
        await draw()
        return toast('Started. The first message goes out in a moment.')
      }
      case 'response': {
        const { old, subject, to } = f.dataset
        await api('reply', { id, body: v.body })
        // An answer that was not approved yet gives way to this one.
        if (old) await api('archive', { id: old })
        const r = await api('draft', { name: 'Answer to ' + to, group: 'Replies', reply: id, start: unix(v.start), steps: [{ subject: /^re:/i.test(subject) ? subject : 'Re: ' + (subject || 'your message'), body: v.body }] })
        await refresh()
        return review(r.draft)
      }
    }
  }, e.submitter)
})
document.addEventListener('click', e => {
  if (e.target.closest('a') && dlg.open) dlg.close()
  const b = e.target.closest('[data-do]')
  if (!b) return
  const [op, how] = b.dataset.do.split(':'), { id } = b.dataset
  attempt(async () => {
    if (op.startsWith('wa') && page === 'whatsapp' && op !== 'wait') return waClick(op,id)
    const m = d.meetings.find(x => x.id === id)
    switch (op) {
      case 'close': return dlg.close()
      case 'more': return load(id, true)
      case 'on': return $(id).next()
      case 'copy': await navigator.clipboard.writeText(m.link); return toast('Copied')
      case 'ics': return ics(m)
      case 'orders': return searches()
      case 'bring': return bring(id)
      case 'sync': await api('sync'); await draw(); return toast('Connected, and your inbox is read')
      case 'clearPasswords':
        if (confirm('Forget the passwords and keys? Nothing is sent until you enter them again.')) {
          await api('settings', { settings: prefs().settings, clear: true })
          await draw()
        }
        return
      case 'forgetReoon': await api('settings', { ...prefs(), reoon_key: '', forget_reoon: true }); await draw(); return toast('The key is gone')
      case 'clearLogo': logo = ''; $('[name=logo]').value = ''; return sample()
      case 'contact': return contact(id)
      case 'thread': return thread(id)
      case 'sort': best = !best; return paint()
      case 'refer': { const r = await api('refer', { id }); await refresh(); return review(r.draft) }
      case 'review': await refresh(); return review(id)
      case 'exclude': case 'release': case 'resolve': {
        const campaign = dlg.dataset.campaign, s = active.find(c => c.id === campaign).stand[$('[name=which]').value]
        if (!id && !confirm({ theirs: `Each of the ${s.n} mailboxes belongs to the person named there?`, company: `Write to the ${s.n} companies without a name?`, go: `Send to all ${s.n}?`, out: `Take all ${s.n} out?`, went: `All ${s.n} went out?`, again: `None of the ${s.n} went out? They are sent again.` }[how])) return
        await api(op, { id: campaign, email: id, how, why: s?.why || '', went: how === 'went' })
        await refresh()
        return review(campaign)
      }
      case 'won':
        await api('won', { email: id, yes: how !== 'no' })
        await draw()
        return toast(how === 'no' ? 'Changed' : 'Well done. Kashaf looks first where they came from.')
      case 'verify': await api(op, { email: id }); await draw(); return toast('Checking again')
      case 'meant': await api(op, { email: id }); await draw(); return toast('Changed')
      case 'consent': {
        const note = prompt('Where do you have the permission from, and since when?')
        if (!note) return
        await api(op, { email: id, note })
        break
      }
      case 'block':
        if (!confirm('Never write to ' + id + ' again?')) return
        await api(op, { email: id })
        break
      case 'remove': case 'suppress': {
        const answer = prompt((op === 'remove' ? 'This deletes the address from the company in Kashaf, and keeps it from coming back.' : 'Kashaf will never offer this address again.') + ' Type the address to go on.')
        if (answer !== id) return
        await api('cleanup', { email: id, confirm: answer, remove: op === 'remove' })
        break
      }
      case 'cancel_meeting': case 'archive':
        if (!confirm(op === 'archive' ? 'Put this campaign away?' : 'Delete this meeting?')) return
        await api(op, { id })
        break
      case 'pause': await api(op, { id }); break
      case 'template': {
        const now = steps()[0]
        if (!Object.values(starters).some(s => s.body === now.body) && !confirm('Replace the first message?')) return
        $$('.step')[0].outerHTML = step(starters[id], 0)
        return sample()
      }
      case 'sample': return sample(+id)
      case 'delStep': { const s = steps(); s.splice(+id, 1); $('#steps').innerHTML = s.map(step).join(''); return sample() }
      case 'addStep': {
        const i = steps().length
        if (i >= 6) return toast('Six messages are the most')
        $('#steps').insertAdjacentHTML('beforeend', step({ ...follow[Math.min(i - 1, 2)], subject: 'Re: ' + steps()[0].subject.replace(/^re:\s*/i, '') }, i))
        return sample(i)
      }
    }
    await draw()
  }, b)
})
// While addresses are being checked or mail comes in, the page keeps up with it.
setInterval(async () => {
  if (document.hidden || dlg.open || ['new', 'settings', 'calendar'].includes(page)) return
  try {
    if (!await refresh() || dlg.open) return
    if (page === 'home' || page === 'campaigns') return paint()
    if ($('#alerts')) $('#alerts').innerHTML = alertBar()
    if (page === 'contacts') {
      $('#all').textContent = many(d.counts.people, 'person', 'people')
      $('#counts').textContent = said()
      await load('#people')
    }
    if (page === 'inbox') await load('#messages')
    if (page === 'log' && !($('#log').rows?.length > 60)) await story()
  } catch {
    $('#local').className = 'bad'
    $('#local').textContent = 'Mersal is closed'
  }
}, 12000)
attempt(arrive)
