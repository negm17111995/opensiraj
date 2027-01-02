// Kashaf's page. What it shows was read from the web, so it is always written as text and never as HTML.

const still = matchMedia("(prefers-reduced-motion: reduce)");
const $ = (find, root = document) => root.querySelector(find);
const main = $("#main"), sheet = $("#lead");

/** `el("p", { class: "lead" }, "text", child)`. Nothing, false and empty text are left out. */
const el = (tag, set = {}, ...inside) => {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(set)) {
    if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (key === "style") node.style.cssText = value; // the page's own rules refuse it as an attribute
    else if (value !== false && value != null) node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...inside.flat(3).filter((x) => x != null && x !== false && x !== ""));
  return node;
};
const draw = (id, kind) => {
  const [svg, use] = ["svg", "use"].map((tag) => document.createElementNS("http://www.w3.org/2000/svg", tag));
  svg.setAttribute("class", kind);
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", `#${id}`);
  svg.append(use);
  return svg;
};
const icon = (name) => draw(`i-${name}`, ["outside", "undo"].includes(name) ? "icon turns" : "icon");
const star = (kind = "") => draw("star", `star ${kind}`);
const dot = () => el("i", { class: "stop" });
const button = (words, kind, onclick, sign) => el("button", { type: "button", class: `button ${kind}`, onclick }, sign && icon(sign), words);

const ask = async (path, body) => {
  const how = body && { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) };
  const reply = await fetch(`/api/${path}`, how);
  const said = await reply.json().catch(() => ({}));
  if (!reply.ok) throw new Error(said.wrong || "Kashaf did not answer");
  return said;
};
const hush = () => $(".say .toast").classList.remove("on");
const say = (words, stays = false) => {
  const toast = $(".say .toast");
  toast.textContent = words;
  toast.classList.add("on");
  clearTimeout(say.timer);
  if (!stays) say.timer = setTimeout(hush, 2400);
};
const tell = (e) => say(e.message);
/** Waits until the typing stops. */
const calm = (wait, run) => {
  let timer;
  return (...all) => { clearTimeout(timer); timer = setTimeout(run, wait, ...all); };
};

const number = (n) => Number(n || 0).toLocaleString("en");
const size = (bytes) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.round(bytes / 1e3)} KB`);
/** As it is written at the start of a line. */
const up = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const and = (all) => (all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all.at(-1)}` : all.join(""));
const listed = (all) => up(all.filter(Boolean).join(", "));

const known = await ask("start").catch(() => null);
if (!known) main.replaceChildren(el("div", { class: "order" }, el("h2", { class: "sentence" }, "Kashaf is not running"), el("p", {}, "Open it again from its icon, then refresh this page.")));
const signalName = Object.fromEntries(known?.signals ?? []);

// ---------------------------------------------------------------- the orders, beside everything

let orders = known?.orders ?? [];
const asked = (order) => [up(and(order.trades)), " in ", and(order.places)];

const showOrders = () => {
  const at = Number(location.hash.split("/")[2]);
  $("#orders").replaceChildren(...orders.map((order) => el("li", {}, el("a", { class: "place", href: `#/order/${order.id}`, "aria-current": order.id === at && "page" },
    order.state === "running" && star(), el("span", {}, up(and(order.trades))), el("b", { title: "Ready" }, number(order.done)), el("small", {}, up(and(order.places)))))));
};
const readOrders = async () => { orders = await ask("orders"); showOrders(); };

// ---------------------------------------------------------------- a new order: a sentence waiting for its full stop

/** A pill you type in, with what matches under it. */
const finder = ({ id, hint, look, take, undo }) => {
  // Out of the Tab order: a list that scrolls is a stop of its own in Chrome, and this one closes as soon as the box is left.
  const list = el("ul", { class: "menu", id: `${id}-list`, role: "listbox", "aria-label": hint, tabindex: "-1", hidden: true });
  const input = el("input", { class: "input word", id, placeholder: hint, "aria-label": hint, autocomplete: "off", spellcheck: "false", role: "combobox", "aria-expanded": "false", "aria-controls": list.id, "aria-autocomplete": "list" });
  let found = [], at = 0, turn = 0, read = "";
  const mark = (n) => {
    at = n;
    [...list.children].forEach((item, i) => item.setAttribute("aria-selected", String(i === n && found.length > 0)));
    input.setAttribute("aria-activedescendant", found.length ? `${id}-${n}` : "");
    list.children[n]?.scrollIntoView({ block: "nearest" });
  };
  const close = () => { turn++; list.hidden = true; input.setAttribute("aria-expanded", "false"); };
  const show = (hits) => {
    [found, read] = [hits, input.value.trim()];
    const items = hits.map((hit, i) => el("li", { role: "option", id: `${id}-${i}`, onmousedown: (e) => e.preventDefault(), onclick: () => choose(hit) }, el("span", {}, hit.label), hit.beside && el("small", {}, hit.beside)));
    list.replaceChildren(...(items.length ? items : [el("li", { class: "none", role: "option", "aria-disabled": "true" }, "Nothing by that name")]));
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
    mark(0);
  };
  const refresh = async (from) => {
    const mine = ++turn;
    const hits = await from().catch((e) => { tell(e); return []; });
    if (mine === turn && document.activeElement === input) show(hits);
  };
  const choose = (hit, left) => {
    if (hit?.then) return refresh(hit.then);
    if (!hit) return;
    input.value = "";
    close();
    take(hit, left);
  };
  /** Leaving the box takes what was typed in it, as Enter would. */
  const leave = async () => {
    const typed = input.value.trim(), marked = typed === read && found[at];
    close();
    if (!typed) return;
    const hit = marked || (await look(typed).catch(() => []))[0];
    if (hit && !hit.then && input.value.trim() === typed && document.activeElement !== input) choose(hit, true);
  };
  const typed = () => refresh(() => look(input.value.trim()));
  input.addEventListener("input", calm(90, typed));
  input.addEventListener("focus", typed);
  input.addEventListener("blur", leave);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (found.length) mark((at + (e.key === "ArrowDown" ? 1 : found.length - 1)) % found.length);
    } else if (e.key === "Enter" && !list.hidden) {
      e.preventDefault();
      choose(found[at]);
    } else if (e.key === "Escape" && !list.hidden) {
      e.preventDefault();
      close();
    } else if (e.key === "Backspace" && !input.value) undo();
  });
  return [input, list];
};

const lookTrades = async (typed) => {
  if (!typed) return known.trades;
  const hits = await ask(`trades?q=${encodeURIComponent(typed)}`);
  // Any words will do. The sources are searched for them as they are.
  return hits.some((hit) => hit.matched || hit.label === typed.toLowerCase()) ? hits : [...hits, { id: typed, label: typed, beside: "search for these exact words" }];
};
const WORLD = { world: true, label: "the whole world" };
const findPlaces = (typed) => ask(`places?q=${encodeURIComponent(typed)}`);
/** The country this computer is in, by its clock. */
const here = async () => {
  const town = Intl.DateTimeFormat().resolvedOptions().timeZone.split("/").pop().replaceAll("_", " ");
  const near = (await findPlaces(town)).find((hit) => hit.city);
  return near ? (await findPlaces(near.city.country)).filter((hit) => hit.countries).slice(0, 1) : [];
};
const lookPlaces = async (typed) => {
  if (!typed) return [WORLD, ...await here()];
  const hits = await findPlaces(typed);
  const world = typed.length > 1 && [WORLD.label, "whole world", "world", "everywhere", "العالم كله", "كل العالم"].some((name) => name.startsWith(typed.toLowerCase()));
  const far = { label: `“${typed}”`, beside: "look for it on the open map", then: () => ask(`places/far?q=${encodeURIComponent(typed)}`) };
  return [...world ? [WORLD] : [], ...hits, ...typed.length > 2 ? [far] : []];
};
/** What is sold decides who is looked for. Left empty, it is whoever runs the company. */
const lookSells = async (typed) => {
  const all = known.sells.map((one) => ({ ...one, id: one.label, beside: `looks first for ${one.first}` }));
  if (!typed) return all;
  const hit = await ask(`sells?q=${encodeURIComponent(typed)}`);
  const near = all.filter((one) => one.label.includes(typed.toLowerCase()) && one.label !== typed.toLowerCase());
  return [{ id: typed, label: typed, beside: `looks first for ${hit.known ? hit.first : "whoever runs the company"}` }, ...near];
};
const lookCountries = async (typed) => (typed ? (await findPlaces(typed)).filter((hit) => hit.countries) : []);

const draft = { trades: [], places: [], except: [], sells: known?.orders[0]?.spec.sells ? [{ id: known.orders[0].spec.sells, label: known.orders[0].spec.sells }] : [], want: 50, megabytes: 30, signals: [], phone: false };
const codes = (places) => [...new Set(places.flatMap((p) => p.countries ?? []))];
const spec = () => ({
  trades: draft.trades.map((t) => t.id),
  area: { world: draft.places.some((p) => p.world), countries: codes(draft.places), cities: draft.places.filter((p) => p.city).map((p) => p.city), except: codes(draft.except) },
  want: draft.want || null, megabytes: draft.megabytes || null, signals: draft.signals, phone_is_enough: draft.phone,
  sells: draft.sells[0]?.id ?? "",
});

const newOrder = () => {
  const cost = el("p", { class: "cost", "aria-live": "polite" });
  const go = el("button", { class: "button" }, el("span", {}, "Find them", dot()));
  const mark = el("span", { class: "mark-q" }, "?");
  const except = el("span", { class: "slot" }), without = el("span", { class: "part", hidden: true }, el("span", {}, "except"), except);

  /** The chosen ones as pills, then a pill to type the next in. */
  const slot = (key, id, hint, look, box = el("span", { class: "slot" })) => {
    const same = (a, b) => a.label === b.label && (a.beside ?? "") === (b.beside ?? "");
    const chips = el("span", { class: "slot" });
    const change = (all) => { draft[key] = all; paint(); };
    const take = (hit, left) => {
      if (hit.place) return places.take(hit.place, true);
      const rest = draft[key].filter((had) => !same(had, hit) && !had.world && !hit.world && key !== "sells");
      change([...rest, hit]);
      if (hit.world && !left) $("#find-except").focus();
    };
    const typing = finder({ id, hint, look, take, undo: () => change(draft[key].slice(0, -1)) });
    const paint = () => {
      chips.replaceChildren(...draft[key].map((one) => el("button", { type: "button", class: "chip", "aria-label": `Remove ${one.label}`, onclick: () => { change(draft[key].filter((x) => x !== one)); typing[0].focus(); } }, one.said ?? one.label, icon("close"))));
      typing[0].placeholder = draft[key].length ? "and" : hint;
      typing[0].parentElement.hidden = draft[key].some((had) => had.world) || (key === "sells" && draft.sells.length > 0);
      refresh();
    };
    box.append(chips, el("span", { class: "slot" }, ...typing));
    Object.assign(box, { paint, take });
    return box;
  };

  const price = calm(250, async () => {
    if (!whole()) return cost.replaceChildren("Ready means a named decision maker and a published email on a domain that accepts mail.");
    const mine = JSON.stringify(spec().area);
    const e = await ask("estimate", spec()).catch(() => null);
    if (!e || mine !== JSON.stringify(spec().area)) return;
    const cap = draft.megabytes * 1e6;
    const file = !e.everything ? "The places data for this area is already on your computer, so nothing is downloaded again."
      : cap && e.everything > cap ? `This area is large: its places data is ${size(e.everything)}. It takes what fits in your ${number(draft.megabytes)} MB, then stops.`
      : `All the places data for this area is ${size(e.everything)}.`;
    cost.replaceChildren(file, e.each_site ? ` Each website takes about ${size(e.each_site)}.` : "", e.registers.length ? ` It also looks for the owners by name in ${and(e.registers)}.` : "");
  });
  const whole = () => draft.trades.length > 0 && draft.places.length > 0;
  const refresh = () => {
    const everywhere = draft.places.some((p) => p.world);
    if (!everywhere) draft.except = [];
    without.hidden = !everywhere;
    // The sentence ends after what is sold: behind its name, or behind the box that still waits for one.
    (draft.sells.length ? sells.firstChild : sells.lastChild)?.append(mark);
    form.classList.toggle("whole", whole());
    go.disabled = !whole();
    price();
  };

  const count = (key, label) => el("input", { class: "input n", inputmode: "numeric", autocomplete: "off", value: draft[key] || "", placeholder: "no limit", "aria-label": label, oninput: (e) => { draft[key] = Number(e.target.value.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\D/g, "")) || 0; price(); } });
  const picked = el("span", {}, "Only companies that show a certain sign");
  const signs = el("fieldset", { class: "choice" }, el("legend", { hidden: true }, "Company signs"), known.signals.map(([key, name]) => el("label", {}, el("input", { type: "checkbox", checked: draft.signals.includes(key), onchange: (e) => {
    draft.signals = e.target.checked ? [...draft.signals, key] : draft.signals.filter((k) => k !== key);
  } }), el("span", {}, icon("check"), name))));
  const phone = el("label", { class: "switch" }, el("input", { type: "checkbox", checked: draft.phone, onchange: (e) => { draft.phone = e.target.checked; } }), el("span"), "Count a name with a phone number as ready, even without an email");

  const form = el("form", { class: "order", novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const left = [...form.querySelectorAll(".word")].find((box) => box.value.trim() && !box.closest("[hidden]"));
    if (left) { say(`Pick “${left.value.trim()}” from the list first`); left.focus(); } else if (whole()) send();
  } });
  const trades = slot("trades", "find-trade", "type of business", lookTrades), places = slot("places", "find-place", "city or country", lookPlaces);
  const sells = slot("sells", "find-sells", "anything", lookSells);
  slot("except", "find-except", "country", lookCountries, except);
  form.append(
    el("h2", { class: "sentence" }, ...[["Find me", trades], ["in", places]].map(([word, box]) => el("span", { class: "part" }, el("span", {}, word), box)), without, el("span", { class: "part" }, el("span", {}, "to sell them"), sells)),
    el("div", { class: "limits" }, "Stop at", count("want", "How many ready"), "ready, or at", count("megabytes", "How many megabytes"), "MB"),
    el("div", { class: "more-set" }, phone, el("details", { class: "fold" }, el("summary", {}, picked), el("p", {}, "Companies must match every sign you select."), signs)),
    el("div", { class: "start" }, go, cost),
    ...(known.extra ? [el("small", { class: "muted" }, "Searches run on this device and send business types and locations to external map services, directories and company websites.")] : []),
  );
  [trades, places, except, sells].forEach((box) => box.paint());

  /** The full stop leaves the button and lands at the end of the sentence. That is the yes. */
  const land = async () => {
    const [from, to] = [$(".stop", go).getBoundingClientRect(), mark.getBoundingClientRect()];
    if (!still.matches) {
      const ball = el("i", { class: "fly" });
      ball.style.left = `${from.left}px`;
      ball.style.top = `${from.top}px`;
      form.append(ball);
      $(".stop", go).style.opacity = 0;
      const [x, y] = [to.left + to.width / 2 - 7 - from.left, to.bottom - 24 - from.top];
      await ball.animate([{ transform: "none" }, { transform: `translate(${x * 0.55}px, ${Math.min(y, 0) - 34}px) scale(1.25)`, offset: 0.55, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" }, { transform: `translate(${x}px, ${y}px)` }], { duration: 460, easing: "cubic-bezier(0.2, 0.6, 0.4, 1)" }).finished;
      ball.remove();
    }
    mark.replaceChildren(dot());
    form.classList.add("said");
  };
  const send = async () => {
    go.disabled = true;
    try {
      const [{ id }] = await Promise.all([ask("orders", spec()), land()]);
      Object.assign(draft, { trades: [], places: [], except: [] });
      await readOrders();
      location.hash = `#/order/${id}`;
    } catch (e) {
      tell(e);
      go.disabled = false;
    }
  };
  main.replaceChildren(form);
  if (matchMedia("(min-width: 60rem)").matches) $("#find-trade").focus();
};

/** In a table a source goes by its name alone: `the open map` is `Open map`. */
const bare = (label) => up(label.replace(/^(the|an?) /, ""));

// ---------------------------------------------------------------- one order: the work, then the people

const GRADES = [["ready", "Ready", ["full", "ready"]], ["call", "Name and phone", ["call"]], ["unnamed", "Needs review", ["no_name", "phone_only"]], ["all", "All", []]];
const place = (lead) => listed([lead.city_name || lead.city, lead.country_name]);

const TITLES = {
  "on the sign": "Named on the sign", "name on the door": "The place carries their name", "only practitioner on the site": "The only name on their website",
  "first practitioner on the site": "The first name on their website, likely the owner", "name in the address": "Named in the email address", operator: "Runs the place",
};
const job = (role, title, said) => TITLES[title] ?? (said ? said[0].toUpperCase() + said.slice(1) : known.jobs[role]);
/** Names keep their own direction, so an Arabic one never pulls the words around it with it. */
const name = (text) => el("bdi", {}, text);
const within = (text) => `\u2068${text}\u2069`;
/** A long address breaks before its @. */
const address = (text) => [text.slice(0, text.indexOf("@")), el("wbr"), text.slice(text.indexOf("@"))];

const FREE = /@(gmail|yahoo|hotmail|outlook|live|icloud|aol|msn|ymail|gmx|proton)\b/;
const whose = (mail, theirs, domain) => theirs ? "their own email" : mail.desk || FREE.test(mail.address) || !mail.address.endsWith(`@${domain}`) ? "company email" : "someone at the company";
const SURE = { printed: "published", confirmed: "confirmed", old: "published in the past", likely: "likely, from how the company writes its emails", guess: "a guess, do not send to it" };
const LINES = { mobile: "mobile", landline: "landline", line: "phone", service: "service line", other: "" };

const row = (lead) => el("tr", { onclick: (e) => { if (!e.target.closest("a")) openLead(lead.id, lead.order_id); } },
  el("td", {}, el("button", { type: "button", class: "open-lead", "data-lead": lead.id }, name(lead.name)), lead.manual_ready && el("small", { class: "picked" }, "Added to Ready"), el("small", {}, listed([lead.fits === false ? "Its own site speaks of another trade" : lead.trade_name, place(lead)]))),
  el("td", {}, lead.person ? [el("b", {}, name(lead.person)), el("small", {}, listed([job(lead.role, lead.title, lead.job), lead.fit?.toLowerCase()]))]
    : lead.candidate && [name(lead.candidate), el("small", {}, "Candidate · role unconfirmed")]),
  el("td", {}, lead.email && [el("b", { class: lead.email_is_theirs ? "ltr theirs" : "ltr" }, address(lead.email)), el("small", {}, listed([whose({ address: lead.email, desk: lead.desk }, lead.email_is_theirs, lead.domain), lead.proof !== "printed" && SURE[lead.proof]]))]),
  el("td", {}, lead.phone && [el("b", { class: "ltr n" }, lead.phone_shown), el("small", {}, listed([lead.phone_is_theirs ? "their own number" : LINES[lead.phone_kind], lead.whatsapp && "WhatsApp"]))]));

const orderView = (order) => {
  const filter = { grade: "ready", signals: [], words: "", scores: "" };
  let rows = [], total = 0, turn = 0, counted = "";

  // ---- the work
  const live = el("p", {}), doing = el("div", { class: "do" }), sums = el("ul", { class: "sums" }), signs = el("fieldset", { class: "choice" });
  const line = el("div", { class: "live" });
  const [stretch, tail] = [el("i"), el("span", { class: "tail" }, dot())];
  const reach = el("div", { class: "reach", role: "progressbar", "aria-label": "How far it got", "aria-valuemin": 0, "aria-valuemax": 100 }, el("span", {}, "Kashaf"), stretch, tail);
  let part = 0;
  const measure = () => {
    const free = reach.clientWidth - reach.firstChild.offsetWidth - tail.offsetWidth;
    const long = Math.max(1, Math.round(free * part));
    stretch.style.transform = `scaleX(${long + 2})`;
    tail.style.transform = `translateX(${long - 1}px)`;
  };
  // The tail grows when its font arrives.
  const widths = new ResizeObserver(measure);
  [reach, tail].forEach((part) => widths.observe(part));

  const resume = async (limits) => {
    if (["running", "waiting"].includes(order.state)) return;
    const updated = await ask(`orders/${order.id}/go`, limits);
    Object.assign(order.spec, updated);
    order.state = "waiting";
    extend.hidden = true;
    paint();
    await readOrders();
  };
  const extraCount = el("input", { class: "input n", type: "number", min: 1, max: 10000, required: true, value: 100, "aria-label": "Additional ready leads" });
  const extraData = el("input", { class: "input n", type: "number", min: 0, max: 5000, value: 0, "aria-label": "Additional MB" });
  const target = el("span", { "aria-live": "polite" });
  const extraLabel = el("label", {}, "Extra MB ", extraData);
  const extend = el("form", { class: "extend", hidden: true, onsubmit: async (e) => {
    e.preventDefault();
    const submit = e.currentTarget.querySelector("button");
    submit.disabled = true;
    try { await resume({ add: Number(extraCount.value), add_mb: Number(extraData.value) || undefined }); }
    catch (err) { tell(err); } finally { submit.disabled = false; }
  } }, el("label", {}, "Find ", extraCount, " more"), extraLabel, target, el("button", { class: "button small", type: "submit" }, "Start"));
  const showTarget = () => {
    target.textContent = `${number(order.done)} saved + ${number(Number(extraCount.value))} new = ${number(order.done + Number(extraCount.value))} ready`;
  };
  extraCount.oninput = showTarget;
  const needsData = () => {
    const cap = order.spec.megabytes;
    if (!cap) return false;
    const remaining = cap * 1e6 - order.bytes;
    return remaining <= 0 || (order.can_expand && remaining < 1e6);
  };
  const toggleMore = () => {
    extend.hidden = !extend.hidden;
    if (extend.hidden) return;
    const cap = order.spec.megabytes;
    const spent = needsData();
    extraLabel.hidden = !cap;
    extraData.value = spent ? 30 : 0;
    extraData.min = spent ? 1 : 0;
    showTarget();
    extraCount.select();
  };
  const paint = () => {
    const { counts, bytes, state, note, done, sources = [], reading = [], seconds } = order, { want, megabytes } = order.spec;
    const busy = state === "running" || state === "waiting";
    line.replaceChildren(star(state === "running" ? "works" : busy ? "" : "held"), live, doing);
    const work = reading.length ? `Reading ${listed(reading.slice(0, 3).map(within))}` : "Looking for companies";
    live.textContent = state === "waiting" ? "Waiting for the one before it to finish" : state === "running" ? note || work : note || "Stopped";

    const hit = want && done >= want, spent = needsData();
    const left = order.can_expand || sources.some((s) => s.waiting > 0 || s.unanswered > 0) || counts.unread > 0;
    const skipped = sources.find((s) => s.id === "extra")?.unanswered || 0;
    if (busy) extend.hidden = true;
    if (!busy && skipped && !live.textContent.includes("Skipped")) live.textContent += ` · Skipped ${number(skipped)} ${skipped === 1 ? "area" : "areas"}`;
    doing.replaceChildren();
    if (busy) doing.append(button("Stop", "line small", () => ask(`orders/${order.id}/stop`, {}).then(() => say("It finishes what it has in hand, then stops")).catch(tell), "pause"));
    else if (left) {
      if (!hit && (state !== "done" || spent || (order.can_expand && (want || megabytes)))) doing.append(button(spent ? "Add 30 MB and continue" : "Continue", "line small", () => resume(spent ? {add_mb: 30} : {}).catch(tell), "play"));
      doing.append(button("Find more", "small", toggleMore, "add"));
    }
    promote.hidden = busy || !total || filter.grade === "ready";
    if (!extend.hidden) showTarget();

    part = state === "done" ? 1 : Math.min(1, want ? done / want : megabytes ? bytes / (megabytes * 1e6) : counts.companies ? 1 - counts.unread / counts.companies : 0);
    reach.classList.toggle("full", state === "done");
    reach.setAttribute("aria-valuenow", Math.round(part * 100));
    measure();

    const sum = (value, words) => el("li", {}, el("b", {}, value), ` ${words}`);
    sums.replaceChildren(...[
      sum(number(done), want ? `ready of ${number(want)}` : "ready"), counts.full > 0 && sum(number(counts.full), "with their own email"), sum(number(counts.companies), counts.companies === 1 ? "company" : "companies"),
      sum(size(bytes), megabytes ? `used of ${number(megabytes)}` : "used"), done > 0 && sum(size(bytes / done), "for each ready one"), busy && seconds > 0 && sum(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`, "minutes"),
    ].filter(Boolean));
    paintChoices();
    paintSources();
  };

  // ---- the people
  const grades = el("fieldset", { class: "choice" }, GRADES.map(([key, name]) => el("label", {}, el("input", { type: "radio", name: "grade", value: key, checked: key === filter.grade, onchange: () => { filter.grade = key; read(); } }), el("span", {}, name, el("b", { "data-count": key })))));
  const words = el("input", { class: "input", type: "search", placeholder: "Name, email or number", "aria-label": "Look through the leads", oninput: () => { ++turn; promote.hidden = true; save.hidden = saveJSON.hidden = true; updateWords(); } });
  const updateWords = calm(200, () => { filter.words = words.value; read(); });
  const save = el("a", { class: "button line small", download: true }, icon("download"), "CSV");
  const saveJSON = el("a", { class: "button line small", download: true }, "JSON");
  const write = button("Write to them with Mersal", "small", async () => {
    // Opened at once: a browser lets no page open another one after a wait.
    const tab = window.open("", "_blank");
    if (tab) { tab.opener = null; tab.document.title = tab.document.body.textContent = "Opening Mersal"; }
    write.disabled = true;
    try {
      const there = `${(await ask("mersal", {})).at}#contacts/${order.id}`;
      if (tab) tab.location = there; else location.href = there;
    } catch (e) { tab?.close(); tell(e); }
    write.disabled = false;
  });
  write.title = "Mersal reviews contacts from the entire search. Use CSV for a filtered selection.";
  const signsFold = el("details", { class: "fold" }, el("summary", {}, "Company signs"), el("p", {}, "Match every selected sign."), signs);
  const scoreNames = [["valid", "Can take a letter"], ["exists", "The mailbox exists"], ["company", "Belongs to the company"], ["person", "Belongs to the person"], ["fresh", "Up to date"], ["purpose", "Suits what you sell"]];
  const comparisons = [["ge", "At least"], ["gt", "Above"], ["le", "At most"], ["lt", "Below"], ["eq", "Exactly"]];
  const tests = scoreNames.map(([key, label]) => {
    const op = el("select", { class: "input", "aria-label": `${label} comparison` }, comparisons.map(([value, name]) => el("option", {value}, name)));
    const value = el("input", { class: "input n", type: "number", min: 0, max: 100, placeholder: "Any", "aria-label": `${label} percentage` });
    const field = el("div", {}, el("span", {}, label), op, value, "%");
    return {key, op, value, field};
  });
  const scoreTitle = el("summary", {}, "Email scores");
  const matchCount = el("span", { class: "muted", "aria-live": "polite" });
  const clear = button("Clear scores", "quiet small", () => {
    tests.forEach(({op, value}) => { op.value = "ge"; value.value = ""; });
    applyScores();
  });
  const scoresFold = el("details", { class: "fold" }, scoreTitle, el("p", {}, "Use the primary email. Leave a field blank to ignore it. Unknown scores never match a percentage."),
    el("div", { class: "scores" }, tests.map(t => t.field)), clear);
  function applyScores() {
    const bad = tests.find(t => !t.value.validity.valid);
    if (bad) { bad.value.reportValidity(); return; }
    const active = tests.filter(t => t.value.value !== "");
    filter.scores = active.map(t => [t.key, t.op.value, t.value.valueAsNumber].join(":")).join(",");
    scoreTitle.textContent = active.length ? `Email scores (${active.length})` : "Email scores";
    read();
  }
  for (const {op, value} of tests) {
    op.onchange = applyScores;
    const later = calm(250, applyScores);
    value.oninput = () => { ++turn; promote.hidden = true; save.hidden = saveJSON.hidden = true; later(); };
  }
  const promote = button("Add filtered to Ready", "line small", async () => {
    if (!total || !confirm(`Add the matching companies to Ready for this search? All ${number(total)} matches will be reviewed. Companies already in Ready will be skipped. Email scores stay unchanged.`)) return;
    promote.disabled = true;
    try {
      const {added} = await ask(`leads/ready?${query(0)}`, { total });
      Object.assign(order, await ask(`orders/${order.id}`));
      paint();
      await Promise.all([read(), readOrders()]);
      say(`Added ${number(added)} to Ready`);
    } catch (err) { tell(err); } finally { promote.disabled = false; }
  });
  const review = el("div", {class:"review-actions"}, matchCount, promote);
  const handoff = el("p", {class:"handoff muted"}, "Mersal opens the entire search. Export CSV to import just these matches.");
  const body = el("tbody"), table = el("table", { class: "table leads" }, el("thead", {}, el("tr", {}, ["Company", "Decision maker", "Email", "Phone"].map((name) => el("th", { scope: "col" }, name)))), body);
  const empty = el("div", { class: "nothing" }), next = el("div", { class: "after" });

  const paintChoices = () => {
    const { counts } = order;
    const many = { ready: counts.full + counts.ready, call: counts.call, unnamed: counts.no_name + counts.phone_only, all: counts.companies };
    grades.querySelectorAll("[data-count]").forEach((b) => { b.textContent = number(many[b.dataset.count]); });
    const shows = Object.entries(order.shows ?? {}).filter(([key]) => signalName[key]).sort((a, b) => b[1] - a[1]);
    signsFold.hidden = !shows.length;
    if (signs.dataset.shows === String(shows)) return;
    signs.dataset.shows = String(shows);
    signs.replaceChildren(...shows.map(([key, n]) => el("label", {}, el("input", { type: "checkbox", checked: filter.signals.includes(key), onchange: (e) => {
      filter.signals = e.target.checked ? [...filter.signals, key] : filter.signals.filter((k) => k !== key);
      read();
    } }), el("span", {}, icon("check"), signalName[key], el("b", {}, number(n))))));
  };
  const query = (skip) => new URLSearchParams({ order: order.id, grades: GRADES.find(([key]) => key === filter.grade)[2].join(), signals: filter.signals.join(), scores: filter.scores, words: filter.words, limit: 100, skip });
  const read = async (skip = 0) => {
    if (tests.some(t => !t.value.validity.valid)) return;
    const mine = ++turn;
    promote.hidden = true;
    const got = await ask(`leads?${query(skip)}`).catch(tell);
    if (!got || mine !== turn) return;
    // While it runs, only the first hundred are read again. What was opened after them stays.
    const fresh = new Set(got.leads.map((lead) => lead.id));
    rows = skip ? [...rows.filter((r) => !fresh.has(r.id)), ...got.leads] : got.leads;
    total = got.total;
    matchCount.textContent = `${number(total)} ${total === 1 ? "match" : "matches"}`;
    promote.hidden = !total || filter.grade === "ready" || ["running", "waiting"].includes(order.state);
    save.href = `/api/export?${query(0)}`;
    saveJSON.href = `/api/export.json?${query(0)}`;
    write.hidden = saveJSON.hidden = save.hidden = !total;
    handoff.hidden = !total || total === order.counts.companies;
    table.hidden = !total;
    // Whoever stands on a line with the keyboard stays on it when the lines are drawn again.
    const held = body.contains(document.activeElement) && document.activeElement.dataset.lead;
    body.replaceChildren(...rows.map(row));
    if (held) $(`[data-lead="${held}"]`, body)?.focus({ preventScroll: true });
    empty.replaceChildren(...(total ? [] : nothing()));
    empty.hidden = total > 0;
    next.replaceChildren(...(rows.length < total ? [el("p", { class: "muted" }, `${number(rows.length)} of ${number(total)}`), button("Show more", "line small", () => read(rows.length))] : []));
  };
  const nothing = () => {
    const busy = order.state === "running" || order.state === "waiting";
    if (filter.words || filter.signals.length || filter.scores) return [el("h3", {}, "Nobody matches that")];
    if (busy) return [el("h3", {}, "Still looking"), el("p", {}, "The first one to be ready shows up here by itself.")];
    return [el("h3", {}, "Nobody here"), el("p", {}, order.counts.call > 0 ? "Look under “Name and phone”, there are people you can call." : "Try a wider area, or a type of business close to this one.")];
  };

  // ---- where they came from
  const from = el("tbody");
  const rest = (seconds) => { const n = Math.ceil(seconds / 60); return `Resting for ${number(n)} minute${n === 1 ? "" : "s"}`; };
  const paintSources = () => from.replaceChildren(...(order.sources ?? []).filter((s) => s.found || s.bytes || s.unanswered || s.resting != null).map((s) => el("tr", {},
    el("td", {}, bare(s.label), s.changed && el("small", { class: "unsure" }, up(s.changed)), s.unanswered > 0 && el("small", { class: "muted" }, `${number(s.unanswered)} ${s.id === "extra" ? (s.unanswered === 1 ? "area skipped" : "areas skipped") : (s.unanswered === 1 ? "question unanswered" : "questions unanswered")}`), s.resting != null && el("small", { class: "muted" },
      s.id === "extra" && s.why && ` ${s.why}`,
      ` ${rest(s.resting)} `, !s.must_wait && button("Try it now", "quiet small", () => ask(`sources/${s.id}/wake`, {}).then(() => { s.resting = null; paintSources(); }).catch(tell)))),
    el("td", { class: "n" }, number(s.found)), el("td", { class: "n" }, number(s.fresh)), el("td", { class: "n" }, size(s.bytes)))));

  const forget = button("Delete this search", "quiet small", () => {
    if (forget.dataset.sure) return ask(`orders/${order.id}/forget`, {}).then(async () => { await readOrders(); location.hash = "#/"; }).catch(tell);
    forget.dataset.sure = "yes";
    forget.lastChild.textContent = "Sure? The companies stay in your database. Delete it";
  }, "trash");

  const sold = order.spec.sells && `To sell them ${order.spec.sells}, so it looks first for ${order.sells?.first ?? "whoever runs the company"}`;
  main.replaceChildren(
    el("section", { class: "band night" }, line, el("h2", {}, asked(order), dot()), sold && el("p", { class: "except" }, sold), order.except.length > 0 && el("p", { class: "except" }, `Except ${and(order.except)}`),
      order.spec.signals.length > 0 && el("p", { class: "except" }, `Only companies that show ${order.spec.signals.map((key) => `“${signalName[key]}”`).join(" and ")}`), reach, sums, extend),
    el("section", { class: "found" }, el("div", { class: "tools" }, grades, el("p", { class: "with-icon" }, icon("search"), words), el("div", { class: "takes" }, write, save, saveJSON)), signsFold, scoresFold, review, handoff, table, empty, next,
      el("details", { class: "fold from" }, el("summary", {}, "Where they came from"), el("table", { class: "table" }, el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Source"), ["Found", "New", "Data"].map((name) => el("th", { scope: "col", class: "n" }, name)))), from), forget)),
  );
  paint();
  read();

  // ---- news, once a second while it runs
  const later = calm(700, () => read());
  let last = 0;
  return {
    id: order.id,
    async news(news) {
      Object.assign(order, news);
      const now = JSON.stringify(news.counts), over = news.state !== "running";
      if (over) Object.assign(order, await ask(`orders/${order.id}`).catch(() => ({})));
      paint();
      if (over) return read();
      // Words being selected in the list are not pulled away from under the hand.
      const chosen = getSelection();
      if (now === counted || rows.length > 100 || (!chosen.isCollapsed && body.contains(chosen.anchorNode))) return;
      counted = now;
      if (Date.now() - last > 2500) { last = Date.now(); read(); } else later();
      if (Object.keys(order.shows ?? {}).length === 0 || Date.now() % 5 === 0) order.shows = (await ask(`orders/${order.id}`).catch(() => order)).shows;
    },
  };
};

// ---------------------------------------------------------------- one company, and where every fact came from

const NETWORKS = { facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn", tiktok: "TikTok", youtube: "YouTube", x: "X", twitter: "X", whatsapp: "WhatsApp", telegram: "Telegram", snapchat: "Snapchat", contact: "contact page" };
const web = (url) => { try { const u = new URL(url); return ["http:", "https:"].includes(u.protocol) ? u : null; } catch { return null; } };
const outside = (url, words, kind = "") => (web(url) ? el("a", { href: web(url).href, target: "_blank", rel: "noreferrer noopener", class: kind }, words) : words);
const network = (url) => { const host = web(url)?.hostname.replace(/^www\./, "") ?? ""; return Object.entries(NETWORKS).find(([key]) => host.startsWith(`${key}.`) || host.includes(`.${key}.`))?.[1] ?? (host || url); };

/** "Published on the company website and in the open places file", each with its link when there is one. */
const origin = (proofs, published = false) => {
  const seen = new Map();
  for (const p of proofs) {
    const year = p.source === "archive" && p.url.match(/\/web\/(\d{4})/)?.[1];
    const words = year ? `${p.label} from ${year}` : p.label;
    if (!seen.has(words) || (!seen.get(words)[0] && p.url)) seen.set(words, [p.url, ["site", "osm"].includes(p.source) ? "on" : "in"]);
  }
  return [...seen].flatMap(([words, [url, at]], i) => [
    i ? (i === seen.size - 1 ? " and " : ", ") : published ? "Published " : "From ", published && `${at} `, url ? outside(url, words) : words]).filter(Boolean);
};
const signalWords = (key, value) => {
  const name = signalName[key];
  if (key === "built_with") return `Built with ${value}`;
  if (!name) return key === "asked_privacy" ? "Asks for its data not to be collected" : null;
  if (["ads", "top_rated"].includes(key)) return `${name}: ${value}`;
  if (["quiet_blog", "new_company", "old_site"].includes(key)) return `${name}, ${{ quiet_blog: "last post on", new_company: "on", old_site: "from" }[key]} ${value}`;
  if (["booking", "store"].includes(key) && value) return `${name} with ${value}`;
  return key === "branches" ? `${name} (${value})` : name;
};
const STATES = { read: "was read", down: "does not open", guarded: "keeps programs out", kept_out: "asks programs not to read it", empty: "is still being built" };

/** Six questions about one address, each with its own answer. None of them stands for the others, so there is no sum. */
const marks = (all) => el("ul", { class: "marks" }, all.map(({ name, score, why }) => el("li", {},
  el("span", {}, name), el("i", { style: `--v:${score ?? 0}` }), el("b", {}, score == null ? "not known" : `${score}%`), el("small", {}, why))));

const openLead = async (id, order) => {
  const lead = await ask(`leads/${id}${order ? `?order=${order}` : ""}`).catch(tell);
  if (!lead) return;
  const about = (kind, value) => lead.proofs.filter((p) => p.kind === kind && p.value === value);
  const copy = (text) => button("Copy", "quiet small end", () => navigator.clipboard.writeText(text).then(() => say("Copied")));
  const people = new Map(lead.people.map((p) => [p.id, p.name]));
  /** One person may be named in two alphabets. */
  const names = (p) => [p, ...lead.people.filter((other) => other.same_as === p.id)];
  /** The line above it already says so when the sign is all there is. */
  const namedBy = (p) => {
    const from = names(p).flatMap((one) => about("person", one.name_key));
    return !(p.title === "on the sign" && from.every((proof) => proof.source === "sign")) && el("small", {}, origin(from));
  };
  /** What keeps somebody from being written to, or what they are to this company. */
  const stands = (p) => p.gone ? up(p.gone) : p.outside ? up(p.outside) : p.role === "candidate" ? "Not sure enough to write to by name" : p.town ? `Sits in ${p.town}` : "";
  const mobile = lead.phones.find((p) => p.number === lead.phone && p.kind === "mobile") ?? lead.phones.find((p) => p.whatsapp || p.kind === "mobile");
  const list = (title, items) => items.length > 0 && [el("h3", {}, title), el("ul", { class: "rows" }, items)];

  const never = button("Never show again", "danger small", async () => {
    if (!never.dataset.sure) { never.dataset.sure = "yes"; never.lastChild.textContent = "Sure? Its emails and numbers will never show again"; return; }
    const own = lead.domain && !FREE.test(`@${lead.domain}`) ? [lead.domain] : [];
    try {
      for (const value of [...own, ...lead.emails.map((e) => e.address), ...lead.phones.map((p) => p.number)]) await ask("leave-alone", { value, reason: "asked for on the page" });
      sheet.close();
      say("It will not show again");
      readOrders().then(route);
    } catch (e) { tell(e); }
  });

  sheet.replaceChildren(...[
    el("div", { class: "top" }, el("div", {}, el("h2", {}, name(lead.person ?? lead.name)), el("p", { class: "muted" }, lead.person ? listed([job(lead.role, lead.title, lead.job), within(lead.name)]) : listed([lead.trade_name, place(lead)]))),
      el("button", { type: "button", class: "button round", "aria-label": "Close", onclick: () => sheet.close() }, icon("close"))),
    lead.evidence && el("p", { class: "muted" }, [
      lead.evidence.decision_maker === "multiple_sources" ? `Named by ${number(lead.person_sources)} sources that do not copy each other` :
        lead.evidence.decision_maker === "single_source" ? "Named by one source" : "Decision maker unconfirmed",
      lead.fit && `${lead.fit} for ${lead.sells_name}`,
      lead.evidence.contact.replaceAll("_", " "),
      lead.evidence.mailbox_verified ? "Somebody answered from this mailbox" : lead.evidence.email_domain_accepts_mail ? "Mail domain checked, individual mailbox unverified" : null
    ].filter(Boolean).join(" · ")),
    el("div", { class: "do" }, lead.email && el("a", { class: "button small", href: `mailto:${lead.email}` }, icon("messages"), "Email"), lead.phone && el("a", { class: "button line small", href: `tel:${lead.phone}` }, icon("phone"), "Call"),
      mobile && outside(`https://wa.me/${mobile.number.slice(1)}`, "WhatsApp", "button line small"), lead.site && outside(lead.site, "Website", "button line small")),
    lead.permission === "ask_first" && el("div", { class: "notice warn" }, icon("alert"), el("p", {}, `The law in ${lead.country_said} asks for consent before marketing emails. Start with a question, not an offer.`)),
    list("People and evidence", lead.people.filter((p) => !p.same_as).map((p) => el("li", {}, el("div", {}, el("b", {}, names(p).flatMap((one, i) => [i ? ", " : "", name(one.name)])), el("small", {}, listed([job(p.role, p.title, p.job), !TITLES[p.title] && p.title && p.title.toLowerCase() !== job(p.role, p.title, p.job)?.toLowerCase() && within(p.title), p.fit?.toLowerCase()])),
      stands(p) && el("small", { class: p.town && !p.gone && !p.outside && p.role !== "candidate" ? "" : "unsure" }, stands(p)), namedBy(p))))),
    lead.pattern && el("p", { class: "muted pattern" }, `How they write their addresses: ${lead.pattern}.`),
    list("Emails", lead.emails.map((e) => el("li", {}, el("div", {}, el("b", { class: "ltr" }, address(e.address)),
      el("small", {}, listed([e.person_id && people.get(e.person_id) ? `belongs to ${within(people.get(e.person_id))}` : whose(e, false, lead.domain), e.receives === false && "the domain takes no mail", e.receives && "the domain takes mail"])),
      el("small", { class: e.proof === "confirmed" ? "sure" : e.proof === "printed" ? "" : "unsure" }, e.proof === "printed" ? origin(about("email", e.address), true) : up(SURE[e.proof] ?? "")),
      e.marks && el("details", { class: "fold", open: e.address === lead.email }, el("summary", {}, "How sure it is"), marks(e.marks))), copy(e.address)))),
    list("Phone numbers", lead.phones.map((p) => el("li", {}, el("div", {}, el("b", { class: "ltr n" }, p.shown), el("small", {}, listed([people.get(p.person_id) && `belongs to ${within(people.get(p.person_id))}`, LINES[p.kind], p.whatsapp && "WhatsApp"])), el("small", {}, origin(about("phone", p.number), true))), copy(p.number)))),
    list("About the company", [
      el("li", {}, el("div", {}, el("b", {}, name(lead.name)), el("small", {}, listed([lead.trade_name, lead.address && within(lead.address), place(lead)])), lead.rating && el("small", {}, `Rated ${lead.rating}${lead.reviews ? ` by ${number(lead.reviews)} people` : ""}`))),
      lead.site && el("li", {}, el("div", {}, el("b", { class: "ltr" }, lead.domain ?? lead.site), el("small", {}, listed([`its website ${STATES[lead.site_state] ?? "was not opened yet"}`, lead.mail_by && `its email runs on ${lead.mail_by}`])))),
      ...Object.entries(lead.signals).map(([key, value]) => signalWords(key, value)).filter(Boolean).map((words) => el("li", {}, words)),
      lead.links.length > 0 && el("li", {}, el("div", {}, lead.links.flatMap((url, i) => [i ? ", " : "", outside(url, network(url))]))),
    ].filter(Boolean)),
    list("Where it was found", [...new Map(lead.places.map((b) => [[b.name, b.address, b.city].join("\n"), b])).values()].map((b) => el("li", {}, el("div", {}, el("b", {}, name(b.name)), el("small", {}, listed([b.address && within(b.address), b.city])))))),
    el("div", { class: "do" }, never),
  ].flat(2).filter(Boolean));
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
};
sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close(); });

// ---------------------------------------------------------------- how good each source has been, everywhere it was asked

const sourcesView = async () => {
  const { sources } = await ask("sources").catch((e) => { tell(e); return { sources: [] }; });
  const sum = (markets, what) => markets.reduce((all, m) => all + (m[what] ?? 0), 0);
  /** Of so many, how many in a hundred. Of a few it says nothing. */
  const part = (some, of) => (of < 5 ? "–" : `${Math.round((some / of) * 100)}%`);
  const COLUMNS = ["Companies", "Right business", "Who decides", "Ready", "Answered", "Data"];
  const cells = (markets) => {
    const [read, mailed] = [sum(markets, "read"), sum(markets, "mailed")];
    return [number(sum(markets, "found")), part(read - sum(markets, "astray"), read), part(sum(markets, "decides"), read), part(sum(markets, "ready"), read), part(sum(markets, "replied"), mailed), size(sum(markets, "bytes"))]
      .map((words, i) => el("td", { class: words === "–" ? "n none" : "n", "data-title": COLUMNS[i] }, words));
  };
  const countries = [...new Map(sources.flatMap((s) => s.markets.map((m) => [m.country, m.country_name]))).entries()].filter(([code]) => code).sort((a, b) => a[1].localeCompare(b[1]));
  let only = "", open = new Set();
  const body = el("tbody");
  const paint = () => body.replaceChildren(...sources.flatMap((s) => {
    const markets = s.markets.filter((m) => !only || m.country === only);
    if (!markets.length) return [];
    const wide = open.has(s.id);
    const turn = () => { wide ? open.delete(s.id) : open.add(s.id); paint(); $(`[data-source="${s.id}"]`, body).focus({ preventScroll: true }); };
    return [
      el("tr", { onclick: turn }, el("td", {}, el("button", { type: "button", class: "open-lead", "data-source": s.id, "aria-expanded": String(wide) }, bare(s.label)),
        s.changed && el("small", { class: "unsure" }, up(s.changed))), cells(markets)),
      ...wide ? markets.slice(0, 40).map((m) => el("tr", { class: "market" }, el("td", {}, listed([m.trade_name, m.city, m.country_name])), cells([m]))) : [],
    ];
  }));
  const pick = countries.length > 1 && el("fieldset", { class: "choice" }, [["", "Everywhere"], ...countries].map(([code, label]) => el("label", {}, el("input", { type: "radio", name: "country", checked: code === only, onchange: () => { only = code; paint(); } }), el("span", {}, label))));
  paint();
  main.replaceChildren(el("section", { class: "found sources" }, el("h2", {}, "What each source is worth"),
    el("p", { class: "muted" }, "Counted on this computer, search by search. The next search asks the better ones first, and a source that starts to answer differently is marked here."),
    pick, sources.length ? el("table", { class: "table leads" }, el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Source"), COLUMNS.map((title) => el("th", { scope: "col", class: "n" }, title)))), body)
      : el("div", { class: "nothing" }, el("h3", {}, "Nothing counted yet"), el("p", {}, "The first search fills this page."))));
};

// ---------------------------------------------------------------- moving between them

let showing = null;
const route = async () => {
  const [, kind, id] = location.hash.split("/");
  showing = null;
  if (sheet.open) sheet.close();
  if (kind === "order") {
    // An order that was deleted leads back to the start. A program that is closed leaves the page as it is.
    const order = await ask(`orders/${Number(id)}`).catch((e) => { tell(e); if (!(e instanceof TypeError)) location.replace("#/"); });
    if (order) showing = orderView(order);
  } else if (kind === "sources") await sourcesView();
  else newOrder();
  $("#worth").toggleAttribute("aria-current", kind === "sources");
  showOrders();
};

if (known) {
  addEventListener("hashchange", route);
  $("#fresh").addEventListener("click", () => { if (["", "#/"].includes(location.hash)) $("#find-trade")?.focus(); });
  await route();
  const wire = new EventSource("/api/news");
  let lost = false;
  wire.addEventListener("message", (e) => {
    const news = JSON.parse(e.data), order = orders.find((o) => o.id === news.order);
    // One that was started from the terminal while the page was open.
    if (!order) return readOrders();
    if (order && (order.done !== news.done || order.state !== news.state)) { Object.assign(order, { done: news.done, state: news.state }); showOrders(); }
    if (showing?.id === news.order) showing.news(news);
  });
  wire.addEventListener("open", async () => {
    if (!lost) return;
    lost = false;
    hush();
    // It may have come back as a newer build, which brings a newer page with it.
    const now = await ask("start").catch(() => null);
    if (now && now.build !== known.build) return location.reload();
    await readOrders();
    route();
  });
  wire.addEventListener("error", () => { if (!lost) say("Kashaf stopped. Open it again and it goes on from where it was", true); lost = true; });
}
