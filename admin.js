// =====================================================
//  GARAGE ADMIN PAGE
//  Log in → manage bookings, roster, staff, busy days and service times.
//  Security: the database itself only allows emails in the "admins" table
//  (see supabase/setup.sql), so this page is useless to anyone else.
// =====================================================

const cfg = window.GARAGE_CONFIG || {};
const LIVE = Boolean(window.supabase && cfg.supabaseUrl && !cfg.supabaseUrl.startsWith("PASTE"));
const db = LIVE ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;

const $ = id => document.getElementById(id);


// ===== 1. SMALL HELPERS =====

// Build HTML elements safely. Customer text always goes in as plain text,
// never as HTML – so a "name" like <script> can't run on the admin page (XSS).
function el(tag, props = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, "");
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  children.flat().forEach(c => { if (c != null) e.append(c instanceof Node ? c : document.createTextNode(String(c))); });
  return e;
}

let toastTimer;
function toast(msg, bad = false) {
  const t = $("toast");
  t.textContent = msg;
  t.className = "toast" + (bad ? " bad" : "");
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 3500);
}
// Show a database error, return true if there was one
function failed(error, what = "Something went wrong") {
  if (!error) return false;
  console.error(error);
  toast(`${what}: ${error.message}`, true);
  return true;
}

const nepalToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kathmandu" }).format(new Date());
function addDays(iso, n) { const d = new Date(iso + "T00:00:00"); d.setDate(d.getDate() + n); return d.toLocaleDateString("en-CA"); }
const niceDate = iso => new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const hhmm = t => (t || "").slice(0, 5);
function niceTime(t) {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "pm" : "am"}`;
}

// Nepali mobile "98XXXXXXXX" → "97798XXXXXXXX" for WhatsApp links
function waNumber(phone) {
  const digits = (phone || "").replace(/\D/g, "");
  if (digits.startsWith("977")) return digits;
  if (digits.length === 10 && digits.startsWith("9")) return "977" + digits;
  return digits;
}
const waLink = (phone, text) => `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`;

const STATUS_LABEL = { pending: "⏳ Pending", confirmed: "✅ Confirmed", rejected: "✖ Rejected", cancelled: "✖ Cancelled", done: "🏁 Done" };


// ===== 2. LOGIN =====

function show(view) {
  ["setup-needed", "login-view", "app"].forEach(id => { $(id).hidden = id !== view; });
}

async function start() {
  if (!LIVE) return show("setup-needed");
  const { data } = await db.auth.getSession();
  if (data.session) enterApp(data.session);
  else show("login-view");
}

$("login-form").addEventListener("submit", async e => {
  e.preventDefault();
  const err = $("login-error");
  err.hidden = true;
  $("login-btn").disabled = true;
  const { data, error } = await db.auth.signInWithPassword({
    email: $("login-email").value.trim(),
    password: $("login-password").value
  });
  $("login-btn").disabled = false;
  if (error) { err.textContent = "Wrong email or password."; err.hidden = false; return; }
  enterApp(data.session);
});

async function enterApp(session) {
  // Ask the database: is this email in the admins table?
  const { data: ok, error } = await db.rpc("is_admin");
  if (error || !ok) {
    await db.auth.signOut();
    show("login-view");
    const err = $("login-error");
    err.textContent = "This account isn't an admin. Add the email to the admins table (see SETUP.md).";
    err.hidden = false;
    return;
  }
  $("who").textContent = session.user.email;
  show("app");
  openTab("bookings");
}

$("logout").addEventListener("click", async () => { await db.auth.signOut(); location.reload(); });


// ===== 3. TABS =====

const loaders = {
  bookings: () => { loadPending(); loadDay(); },
  roster: loadRoster,
  staff: loadStaff,
  days: loadDays,
  services: loadServices
};

function openTab(name) {
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === name));
  document.querySelectorAll(".panel").forEach(p => { p.hidden = p.id !== "tab-" + name; });
  loaders[name]();
}
document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => openTab(t.dataset.tab)));


// ===== 4. BOOKINGS =====

let currentDay = nepalToday();

// Ready-made WhatsApp messages to the customer
function customerMessage(b) {
  const when = `${niceDate(b.booking_date)} at ${niceTime(b.start_time)}`;
  const hi = `Namaste ${b.customer_name},`;
  return {
    confirmed: `${hi} your booking ${b.ref} (${b.service_name}) on ${when} is confirmed. See you soon! – Sajilo Moto Garage`,
    pending:   `${hi} we received your booking request ${b.ref} for ${when}. We'll confirm shortly. – Sajilo Moto Garage`,
    rejected:  `${hi} sorry, we can't take booking ${b.ref} on ${when}. Please choose another time on our website or call us. – Sajilo Moto Garage`,
    cancelled: `${hi} your booking ${b.ref} on ${when} has been cancelled. Please contact us to book again. – Sajilo Moto Garage`,
    done:      `${hi} your ${b.bike} is ready to collect. Thank you! – Sajilo Moto Garage`
  }[b.status];
}

function bookingCard(b, showDate) {
  const actions = el("div", { class: "b-actions" });
  const act = (label, status, cls = "", ask = null) =>
    el("button", { class: "btn btn-small " + cls, text: label, onclick: () => setStatus(b, status, ask) });

  if (b.status === "pending") {
    actions.append(act("Approve", "confirmed", "btn-ok"), act("Reject", "rejected", "btn-ghost", "Reject this booking? The time becomes free again."));
  } else if (b.status === "confirmed") {
    actions.append(act("Mark done", "done", "btn-ok"), act("Cancel", "cancelled", "btn-ghost", "Cancel this booking? The time becomes free again."));
  }
  actions.append(el("a", { class: "btn btn-small btn-whatsapp", href: waLink(b.phone, customerMessage(b)), target: "_blank", rel: "noopener", text: "💬 WhatsApp" }));

  return el("article", { class: "b-card status-" + b.status },
    el("div", { class: "b-time" },
      showDate ? el("span", { class: "b-date", text: niceDate(b.booking_date) }) : null,
      el("strong", { text: niceTime(b.start_time) }),
      el("small", { text: "to " + niceTime(b.end_time) })
    ),
    el("div", { class: "b-main" },
      el("div", { class: "b-line" },
        el("strong", { text: b.service_name }),
        el("span", { class: "b-status", text: STATUS_LABEL[b.status] }),
        el("span", { class: "b-ref", text: "#" + b.ref })
      ),
      el("div", { class: "b-line" },
        el("span", { text: "👤 " + b.customer_name }),
        el("a", { href: "tel:" + b.phone, text: "📞 " + b.phone }),
        el("span", { text: "🏍️ " + b.bike }),
        b.pickup ? el("span", { class: "b-pickup", text: "Pick & drop" }) : null
      ),
      b.notes ? el("p", { class: "b-notes", text: "📝 " + b.notes }) : null,
      el("p", { class: "b-staff", text: "🔧 " + (b.staff ? b.staff.name : "No mechanic assigned") })
    ),
    actions
  );
}

async function setStatus(b, status, ask) {
  if (ask && !confirm(ask)) return;
  const { error } = await db.from("bookings").update({ status }).eq("id", b.id);
  if (failed(error, "Couldn't update")) return;
  toast(`${STATUS_LABEL[status]} – tap 💬 WhatsApp to tell ${b.customer_name}.`);
  loadPending();
  loadDay();
}

async function loadPending() {
  const { data, error } = await db.from("bookings")
    .select("*, staff(name)")
    .eq("status", "pending")
    .gte("booking_date", nepalToday())
    .order("booking_date").order("start_time");
  if (failed(error, "Couldn't load requests")) return;

  const list = $("pending-list");
  list.replaceChildren(...(data.length ? data.map(b => bookingCard(b, true)) : [el("p", { class: "hint", text: "No requests waiting ✅" })]));
  $("pending-badge").textContent = data.length;
  $("pending-badge").hidden = !data.length;
  $("pending-card").classList.toggle("has-pending", data.length > 0);
}

async function loadDay() {
  $("day-pick").value = currentDay;
  const [bookings, roster, rule] = await Promise.all([
    db.from("bookings").select("*, staff(name)").eq("booking_date", currentDay).order("start_time"),
    db.from("roster").select("start_time, end_time, staff(id, name, active)").eq("work_date", currentDay).order("start_time"),
    db.from("day_rules").select("*").eq("rule_date", currentDay).maybeSingle()
  ]);
  if (failed(bookings.error || roster.error || rule.error, "Couldn't load the day")) return;

  // Summary line: who's working, how many jobs, special day?
  const working = roster.data.filter(r => r.staff && r.staff.active);
  const active = bookings.data.filter(b => ["pending", "confirmed", "done"].includes(b.status));
  const summary = $("day-summary");
  summary.replaceChildren(...[      // .filter(Boolean) drops the parts that don't apply today
    el("h2", { text: niceDate(currentDay) + (currentDay === nepalToday() ? " (today)" : "") }),
    rule.data && rule.data.closed ? el("span", { class: "pill bad", text: "Closed" + (rule.data.note ? " – " + rule.data.note : "") }) : null,
    rule.data && !rule.data.closed && rule.data.mode ? el("span", { class: "pill", text: (rule.data.mode === "approval" ? "Approval day" : "Instant day") + (rule.data.note ? " – " + rule.data.note : "") }) : null,
    el("p", { class: "hint", text: working.length
      ? "Working: " + working.map(r => `${r.staff.name} ${niceTime(r.start_time)}–${niceTime(r.end_time)}`).join(" · ")
      : "Nobody is on the roster for this day." }),
    el("p", { class: "hint", text: `${active.length} booking${active.length === 1 ? "" : "s"}` +
      (working.length ? " · " + working.map(r => `${r.staff.name}: ${active.filter(b => b.staff && b.staff.name === r.staff.name).length}`).join(", ") : "") })
  ].filter(Boolean));

  $("day-list").replaceChildren(...(bookings.data.length
    ? bookings.data.map(b => bookingCard(b, false))
    : [el("p", { class: "hint", text: "No bookings on this day." })]));
}

$("day-pick").addEventListener("change", e => { if (e.target.value) { currentDay = e.target.value; loadDay(); } });
$("day-prev").addEventListener("click", () => { currentDay = addDays(currentDay, -1); loadDay(); });
$("day-next").addEventListener("click", () => { currentDay = addDays(currentDay, 1); loadDay(); });
$("day-today").addEventListener("click", () => { currentDay = nepalToday(); loadDay(); });


// ===== 5. ROSTER (weekly grid, Sunday to Saturday) =====

function sundayOf(iso) { const d = new Date(iso + "T00:00:00"); return addDays(iso, -d.getDay()); }
let weekStart = sundayOf(nepalToday());
const weekDays = () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
let rosterExisting = new Set();   // "staffId|date" pairs saved in the database

async function loadRoster() {
  const days = weekDays();
  $("week-label").textContent = `${niceDate(days[0])} – ${niceDate(days[6])}`;

  const [staff, roster] = await Promise.all([
    db.from("staff").select("id, name").eq("active", true).order("id"),
    db.from("roster").select("*").gte("work_date", days[0]).lte("work_date", days[6])
  ]);
  if (failed(staff.error || roster.error, "Couldn't load the roster")) return;

  rosterExisting = new Set(roster.data.map(r => `${r.staff_id}|${r.work_date}`));
  const shift = (sid, d) => roster.data.find(r => r.staff_id === sid && r.work_date === d);

  const table = $("roster-table");
  if (!staff.data.length) {
    table.replaceChildren(el("tr", {}, el("td", { class: "hint", text: "Add mechanics in the Staff tab first." })));
    return;
  }
  table.replaceChildren(
    el("thead", {}, el("tr", {}, el("th", { text: "Mechanic" }),
      ...days.map(d => el("th", { class: d === nepalToday() ? "today" : "", text: niceDate(d) })))),
    el("tbody", {}, ...staff.data.map(s =>
      el("tr", {}, el("th", { text: s.name }),
        ...days.map(d => {
          const r = shift(s.id, d);
          const input = (which, val) => el("input", { type: "time", step: "900", class: "r-" + which,
            value: val ? hhmm(val) : null, "aria-label": `${s.name} ${niceDate(d)} ${which}` });
          return el("td", { "data-staff": s.id, "data-date": d },
            input("start", r && r.start_time), input("end", r && r.end_time));
        })
      )))
  );
}

function rosterCells() { return [...document.querySelectorAll("#roster-table td[data-staff]")]; }

$("roster-standard").addEventListener("click", () => {
  rosterCells().forEach(td => {
    const saturday = new Date(td.dataset.date + "T00:00:00").getDay() === 6;   // Nepal's weekly holiday
    td.querySelector(".r-start").value = saturday ? "" : "09:00";
    td.querySelector(".r-end").value = saturday ? "" : "17:00";
  });
  toast("Filled in – press Save roster to keep it.");
});

$("roster-clear").addEventListener("click", () => {
  rosterCells().forEach(td => { td.querySelector(".r-start").value = ""; td.querySelector(".r-end").value = ""; });
  toast("Cleared – press Save roster to keep it.");
});

$("roster-copy").addEventListener("click", async () => {
  const lastWeekStart = addDays(weekStart, -7);
  const { data, error } = await db.from("roster").select("*")
    .gte("work_date", lastWeekStart).lte("work_date", addDays(lastWeekStart, 6));
  if (failed(error, "Couldn't copy")) return;
  rosterCells().forEach(td => {
    const sameDayLastWeek = addDays(td.dataset.date, -7);
    const r = data.find(x => String(x.staff_id) === td.dataset.staff && x.work_date === sameDayLastWeek);
    td.querySelector(".r-start").value = r ? hhmm(r.start_time) : "";
    td.querySelector(".r-end").value = r ? hhmm(r.end_time) : "";
  });
  toast(data.length ? "Copied last week – press Save roster to keep it." : "Last week was empty.");
});

$("roster-save").addEventListener("click", async () => {
  const upserts = [], deletes = [];
  let problem = null;
  rosterCells().forEach(td => {
    const start = td.querySelector(".r-start").value, end = td.querySelector(".r-end").value;
    td.classList.remove("bad");
    const key = `${td.dataset.staff}|${td.dataset.date}`;
    if (start && end) {
      if (end <= start) { td.classList.add("bad"); problem = "End time must be after start time."; return; }
      upserts.push({ staff_id: Number(td.dataset.staff), work_date: td.dataset.date, start_time: start, end_time: end });
    } else if (start || end) {
      td.classList.add("bad"); problem = "Fill in both start and end, or leave both empty for a day off.";
    } else if (rosterExisting.has(key)) {
      deletes.push(td.dataset);
    }
  });
  if (problem) return toast(problem, true);

  const jobs = [];
  if (upserts.length) jobs.push(db.from("roster").upsert(upserts, { onConflict: "staff_id,work_date" }));
  deletes.forEach(d => jobs.push(db.from("roster").delete().eq("staff_id", Number(d.staff)).eq("work_date", d.date)));
  const results = await Promise.all(jobs);
  const err = results.find(r => r.error);
  if (failed(err && err.error, "Couldn't save the roster")) return;
  toast("Roster saved ✅");
  loadRoster();
});

$("week-prev").addEventListener("click", () => { weekStart = addDays(weekStart, -7); loadRoster(); });
$("week-next").addEventListener("click", () => { weekStart = addDays(weekStart, 7); loadRoster(); });


// ===== 6. STAFF =====

async function loadStaff() {
  const { data, error } = await db.from("staff").select("*").order("id");
  if (failed(error, "Couldn't load staff")) return;
  $("staff-list").replaceChildren(...(data.length ? data.map(s =>
    el("div", { class: "staff-row" + (s.active ? "" : " off") },
      el("input", { value: s.name, maxlength: "60", "aria-label": "Name",
        onchange: async e => {
          const name = e.target.value.trim();
          if (!name) { e.target.value = s.name; return; }
          const { error } = await db.from("staff").update({ name }).eq("id", s.id);
          if (!failed(error, "Couldn't rename")) toast("Saved ✅");
        } }),
      el("label", { class: "check" },
        el("input", { type: "checkbox", checked: s.active,
          onchange: async e => {
            const { error } = await db.from("staff").update({ active: e.target.checked }).eq("id", s.id);
            if (!failed(error, "Couldn't update")) { toast(e.target.checked ? `${s.name} is working again` : `${s.name} turned off`); loadStaff(); }
          } }),
        " Working"),
      el("button", { class: "btn btn-small btn-ghost", text: "Delete",
        onclick: async () => {
          if (!confirm(`Delete ${s.name}? Their roster is removed. Old bookings stay, without a mechanic.`)) return;
          const { error } = await db.from("staff").delete().eq("id", s.id);
          if (!failed(error, "Couldn't delete")) { toast("Deleted"); loadStaff(); }
        } })
    )) : [el("p", { class: "hint", text: "No mechanics yet. Add your first one above." })]));
}

$("staff-form").addEventListener("submit", async e => {
  e.preventDefault();
  const name = $("staff-name").value.trim();
  if (!name) return;
  const { error } = await db.from("staff").insert({ name });
  if (failed(error, "Couldn't add")) return;
  $("staff-name").value = "";
  toast(`${name} added ✅ – now set their hours in Roster.`);
  loadStaff();
});


// ===== 7. BUSY DAYS & SETTINGS =====

async function loadDays() {
  const [settings, rules] = await Promise.all([
    db.from("settings").select("*").eq("id", 1).single(),
    db.from("day_rules").select("*").gte("rule_date", nepalToday()).order("rule_date")
  ]);
  if (failed(settings.error || rules.error, "Couldn't load")) return;

  const s = settings.data;
  document.querySelectorAll('input[name="default-mode"]').forEach(r => { r.checked = r.value === s.default_mode; });
  $("set-step").value = String(s.slot_step_minutes);
  $("set-notice").value = s.min_notice_minutes;
  $("set-ahead").value = s.max_days_ahead;

  $("rule-list").replaceChildren(...(rules.data.length ? rules.data.map(r =>
    el("div", { class: "rule-row" },
      el("strong", { text: niceDate(r.rule_date) }),
      el("span", { class: "pill" + (r.closed ? " bad" : ""), text: r.closed ? "Closed" : r.mode === "approval" ? "I approve" : r.mode === "instant" ? "Instant" : "Normal rule" }),
      el("span", { class: "hint", text: r.note || "" }),
      el("button", { class: "btn btn-small btn-ghost", text: "Edit", onclick: () => {
        $("rule-date").value = r.rule_date; $("rule-mode").value = r.mode || "";
        $("rule-closed").checked = r.closed; $("rule-note").value = r.note || "";
        $("rule-date").focus();
      } }),
      el("button", { class: "btn btn-small btn-ghost", text: "Remove", onclick: async () => {
        const { error } = await db.from("day_rules").delete().eq("rule_date", r.rule_date);
        if (!failed(error, "Couldn't remove")) { toast("Removed"); loadDays(); }
      } })
    )) : [el("p", { class: "hint", text: "No special days coming up." })]));
}

$("settings-save").addEventListener("click", async () => {
  const mode = document.querySelector('input[name="default-mode"]:checked');
  const { error } = await db.from("settings").update({
    default_mode: mode ? mode.value : "instant",
    slot_step_minutes: Number($("set-step").value),
    min_notice_minutes: Number($("set-notice").value),
    max_days_ahead: Number($("set-ahead").value)
  }).eq("id", 1);
  if (!failed(error, "Couldn't save")) toast("Saved ✅");
});

$("rule-form").addEventListener("submit", async e => {
  e.preventDefault();
  const { error } = await db.from("day_rules").upsert({
    rule_date: $("rule-date").value,
    mode: $("rule-mode").value || null,
    closed: $("rule-closed").checked,
    note: $("rule-note").value.trim() || null
  });
  if (failed(error, "Couldn't save the day")) return;
  toast("Day saved ✅");
  e.target.reset();
  loadDays();
});


// ===== 8. SERVICE TIMES =====

const MINUTE_CHOICES = [15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 480];

async function loadServices() {
  // Service names come from data/services.json (edited in Pages CMS)
  let names = [];
  try { names = (await (await fetch("data/services.json")).json()).map(s => s.name); } catch { /* ignore */ }

  const { data, error } = await db.from("service_durations").select("*");
  if (failed(error, "Couldn't load service times")) return;
  const saved = Object.fromEntries(data.map(d => [d.service_name, d.minutes]));
  const all = [...new Set([...names, ...Object.keys(saved)])];

  $("service-list").replaceChildren(...(all.length ? all.map(name => {
    const minutes = saved[name];
    const choices = [...new Set([...MINUTE_CHOICES, minutes || 60])].sort((a, b) => a - b);
    const label = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? " " + (m % 60) + " min" : ""}`;
    return el("div", { class: "service-row" + (names.includes(name) ? "" : " old") },
      el("span", { text: name }),
      el("select", { "data-service": name },
        ...choices.map(m => el("option", { value: m, selected: m === (minutes || 60), text: label(m) }))),
      minutes ? null : el("small", { class: "hint", text: "not set yet (uses 1 h)" }),
      names.includes(name) ? null : el("button", { class: "btn btn-small btn-ghost", text: "Remove (old service)",
        onclick: async () => {
          const { error } = await db.from("service_durations").delete().eq("service_name", name);
          if (!failed(error, "Couldn't remove")) loadServices();
        } })
    );
  }) : [el("p", { class: "hint", text: "No services found. Add them in Pages CMS → Services & prices." })]));
}

$("services-save").addEventListener("click", async () => {
  const rows = [...document.querySelectorAll("#service-list select")].map(s => ({ service_name: s.dataset.service, minutes: Number(s.value) }));
  if (!rows.length) return;
  const { error } = await db.from("service_durations").upsert(rows);
  if (!failed(error, "Couldn't save")) { toast("Service times saved ✅"); loadServices(); }
});


start();
