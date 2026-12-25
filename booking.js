// =====================================================
//  BOOKING FORM
//  With Supabase set up (config.js): shows real free times and books them.
//  Without it: falls back to the simple WhatsApp form.
//  The real rules (capacity, roster, closed days) live in the database –
//  see supabase/setup.sql. This file only shows them.
// =====================================================

const cfg = window.GARAGE_CONFIG || {};
const LIVE = Boolean(window.supabase && cfg.supabaseUrl && !cfg.supabaseUrl.startsWith("PASTE"));
const db = LIVE ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;

const bookForm   = document.getElementById("booking-form");
const bService   = document.getElementById("b-service");
const bDate      = document.getElementById("b-date");
const bTime      = document.getElementById("b-time");
const slotArea   = document.getElementById("slot-area");
const formError  = document.getElementById("form-error");
const bookBtn    = document.getElementById("book-btn");
const resultBox  = document.getElementById("booking-result");

// ---------- Small helpers ----------

// Today's date in Nepal as "YYYY-MM-DD" (en-CA format happens to be YYYY-MM-DD)
const nepalToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kathmandu" }).format(new Date());

function addDays(isoDate, days) {
  const d = new Date(isoDate + "T00:00:00");
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-CA");
}

// "14:30:00" → "2:30 pm"
function niceTime(t) {
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suffix}`;
}

// "2026-12-27" → "Sun 27 Dec"
const niceDate = iso => new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

function showError(msg) {
  formError.textContent = msg;
  formError.hidden = !msg;
}

function setSlotMessage(msg, extraClass = "") {
  slotArea.innerHTML = "";
  const p = document.createElement("p");
  p.className = "slot-msg " + extraClass;
  p.textContent = msg;
  slotArea.appendChild(p);
}

const waLink = text => `https://wa.me/${cfg.whatsapp || WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

// Turn database error codes into friendly messages
const ERRORS = {
  SLOT_TAKEN: "Sorry, someone just booked that time. Please pick another time.",
  CLOSED: "The garage is closed on that day. Please choose another day.",
  DATE_NOT_ALLOWED: "That time is too soon or too far ahead. Please choose another time.",
  TOO_MANY_BOOKINGS: "This phone number already has 3 upcoming bookings. Please call the garage.",
  INVALID_TIME: "That time doesn't work for this service. Please choose another."
};
function friendlyError(error) {
  const code = Object.keys(ERRORS).find(k => (error.message || "").includes(k));
  if (code) return { code, text: ERRORS[code] };
  if ((error.message || "").includes("check constraint")) return { code: "CHECK", text: "Please check your name, phone number and bike model." };
  return { code: "OTHER", text: "Something went wrong. Please try again, or book on WhatsApp." };
}

// Date limits: today (Nepal time) to 30 days ahead
bDate.min = nepalToday();
bDate.max = addDays(bDate.min, 30);


// ---------- LIVE MODE: real free times ----------

let loadCounter = 0;   // so an old, slow answer can't overwrite a newer one

async function loadSlots() {
  bTime.value = "";
  showError("");
  const service = bService.value, date = bDate.value;
  if (!service || !date) { setSlotMessage("Choose a service and a day to see free times."); return; }

  const myLoad = ++loadCounter;
  setSlotMessage("Checking free times…", "loading");

  // Ask the database two things at once: about the day, and the free slots
  const [day, slots] = await Promise.all([
    db.rpc("get_day_info", { p_date: date }),
    db.rpc("get_available_slots", { p_service: service, p_date: date })
  ]);
  if (myLoad !== loadCounter) return;          // the customer changed something meanwhile

  if (day.error || slots.error) { setSlotMessage("Couldn't load times. Check your internet and try again.", "bad"); return; }

  const info = day.data[0] || {};
  if (info.closed) { setSlotMessage(`Closed on ${niceDate(date)}${info.note ? " – " + info.note : ""}. Please choose another day.`, "bad"); return; }
  if (!info.has_staff) { setSlotMessage(`No mechanics are working on ${niceDate(date)}. Please choose another day.`, "bad"); return; }
  if (!slots.data.length) { setSlotMessage(`Fully booked on ${niceDate(date)} for this service. Please try another day.`, "bad"); return; }

  slotArea.innerHTML = "";
  const head = document.createElement("p");
  head.className = "slot-head";
  head.textContent = `Free start times on ${niceDate(date)}:`;
  slotArea.appendChild(head);

  if (info.mode === "approval") {
    const note = document.createElement("p");
    note.className = "slot-note";
    note.textContent = `⏳ Busy day${info.note ? " (" + info.note + ")" : ""}: the garage will confirm your booking.`;
    slotArea.appendChild(note);
  }

  const grid = document.createElement("div");
  grid.className = "slot-grid";
  slots.data.forEach(s => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "slot-btn";
    btn.innerHTML = `<strong></strong><small class="until"></small><small class="free"></small>`;
    btn.querySelector("strong").textContent = niceTime(s.slot);
    btn.querySelector(".until").textContent = `until ${niceTime(s.slot_end)}`;
    btn.querySelector(".free").textContent = `${s.free_count} mechanic${s.free_count > 1 ? "s" : ""} free`;
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", () => {
      bTime.value = s.slot;
      grid.querySelectorAll(".slot-btn").forEach(b => {
        b.classList.toggle("selected", b === btn);
        b.setAttribute("aria-pressed", String(b === btn));
      });
      showError("");
    });
    grid.appendChild(btn);
  });
  slotArea.appendChild(grid);
}

async function submitLive() {
  const v = id => document.getElementById(id).value.trim();
  const name = v("b-name"), phone = v("b-phone"), bike = v("b-bike");

  // Check the form before sending (the database checks again anyway)
  if (!bService.value || !bDate.value) return showError("Please choose a service and a day.");
  if (!bTime.value) return showError("Please tap one of the free times.");
  if (name.length < 2) return showError("Please enter your name.");
  if (!/^[0-9+ -]{7,20}$/.test(phone)) return showError("Please enter a valid phone number, e.g. 98XXXXXXXX.");
  if (!bike) return showError("Please enter your bike model.");

  bookBtn.disabled = true;
  bookBtn.textContent = "Booking…";
  const { data, error } = await db.rpc("book_slot", {
    p_name: name, p_phone: phone, p_bike: bike,
    p_service: bService.value, p_date: bDate.value, p_time: bTime.value,
    p_pickup: document.getElementById("b-pickup").checked,
    p_notes: v("b-notes") || null
  });
  bookBtn.disabled = false;
  bookBtn.textContent = "Book this time";

  if (error) {
    const f = friendlyError(error);
    showError(f.text);
    if (f.code === "SLOT_TAKEN" || f.code === "CLOSED") loadSlots();   // show what's still free
    return;
  }
  showResult(data[0], { name, phone, bike });
}

function showResult(b, person) {
  const confirmed = b.status === "confirmed";
  const when = `${niceDate(bDate.value)}, ${niceTime(b.start_time)} – ${niceTime(b.end_time)}`;
  const message = [
    `Namaste! ${confirmed ? "I booked" : "I requested"} a service 🏍️`,
    `Booking no: ${b.ref}`,
    `Service: ${bService.value}`,
    `When: ${when}`,
    `Name: ${person.name}`,
    `Bike: ${person.bike}`
  ].join("\n");

  resultBox.innerHTML = `
    <p class="result-icon"></p>
    <h3></h3>
    <p class="result-ref">Booking number <strong></strong></p>
    <p class="result-when"></p>
    <p class="result-help"></p>
    <div class="result-actions">
      <a class="btn btn-whatsapp" target="_blank" rel="noopener">Send to the garage on WhatsApp</a>
      <button type="button" class="btn btn-ghost" id="book-again">Make another booking</button>
    </div>`;
  resultBox.querySelector(".result-icon").textContent = confirmed ? "✅" : "⏳";
  resultBox.querySelector("h3").textContent = confirmed ? "You're booked!" : "Request sent – waiting for the garage";
  resultBox.querySelector(".result-ref strong").textContent = b.ref;
  resultBox.querySelector(".result-when").textContent = `${bService.value} · ${when}`;
  resultBox.querySelector(".result-help").textContent = confirmed
    ? "Please arrive 5 minutes early. Keep your booking number."
    : "It's a busy day, so the garage confirms each booking. They'll contact you soon. Your time is held for you.";
  resultBox.querySelector("a").href = waLink(message);
  resultBox.querySelector("#book-again").addEventListener("click", resetForm);

  bookForm.hidden = true;
  resultBox.hidden = false;
  resultBox.scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetForm() {
  bookForm.reset();
  bTime.value = "";
  resultBox.hidden = true;
  bookForm.hidden = false;
  setSlotMessage("Choose a service and a day to see free times.");
}


// ---------- FALLBACK MODE: no database yet → WhatsApp like before ----------

function submitWhatsApp() {
  const v = id => document.getElementById(id).value.trim();
  if (!v("b-name") || !v("b-phone") || !v("b-bike") || !bService.value || !bDate.value) {
    return showError("Please fill in service, day, name, phone and bike.");
  }
  const lines = [
    "Namaste! I want to book a service 🏍️",
    `Name: ${v("b-name")}`,
    `Phone: ${v("b-phone")}`,
    `Bike: ${v("b-bike")}`,
    `Service: ${bService.value}`,
    `Preferred day: ${niceDate(bDate.value)}`,
    `Pick & drop: ${document.getElementById("b-pickup").checked ? "Yes" : "No"}`
  ];
  if (v("b-notes")) lines.push(`Notes: ${v("b-notes")}`);
  window.open(waLink(lines.join("\n")), "_blank");
}


// ---------- Start ----------

if (LIVE) {
  bService.addEventListener("change", loadSlots);
  bDate.addEventListener("change", loadSlots);
} else {
  // No database yet: hide the time slots and use WhatsApp
  slotArea.hidden = true;
  document.getElementById("book-intro").textContent =
    "Fill this in and press the button. WhatsApp opens with your booking message already written. Just press send.";
  document.querySelector(".book-points").hidden = true;
  bookBtn.textContent = "Send booking on WhatsApp";
}

bookForm.addEventListener("submit", e => {
  e.preventDefault();
  showError("");
  LIVE ? submitLive() : submitWhatsApp();
});
