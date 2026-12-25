// =====================================================
//  SAJILO MOTO GARAGE – all the page's JavaScript
// =====================================================

// Put the garage's WhatsApp number here: 977 + number, no + or spaces
const WHATSAPP_NUMBER = "9779800000000";


// ===== 1. THE PARTS THAT HANG ON THE RAIL =====
// Each one is a small drawing (SVG) + the text on its price tag.
// "len" is the string length in px – different lengths look more natural.

const STEEL = "#9aa3ad", STEEL_LIGHT = "#c3c9cf", DARK = "#1f1f1f", ORANGE = "#ff5a1f";

const hangingParts = [
  {
    tag: "Full servicing · Rs 1,200+",
    len: 26,
    svg: `<svg width="60" height="140" viewBox="0 0 60 140">
      <circle cx="30" cy="22" r="15" fill="none" stroke="${STEEL}" stroke-width="12"/>
      <rect x="22" y="34" width="16" height="78" rx="7" fill="${STEEL}"/>
      <rect x="26" y="44" width="3" height="56" rx="1.5" fill="${STEEL_LIGHT}"/>
      <path d="M14 108 h32 v30 h-9 v-15 h-14 v15 h-9 z" fill="${STEEL}"/>
    </svg>`
  },
  {
    tag: "Helmets & accessories",
    len: 40,
    svg: `<svg width="110" height="96" viewBox="0 0 120 105">
      <path d="M8 78 C8 30 38 6 66 6 C98 6 114 34 114 62 L114 78 Z" fill="${ORANGE}"/>
      <path d="M52 42 H112 V68 H62 C55 68 50 62 50 55 Z" fill="${DARK}"/>
      <path d="M58 46 H104" stroke="#555" stroke-width="3" stroke-linecap="round"/>
      <path d="M20 40 C30 20 50 12 66 12" stroke="#ffffff" stroke-opacity=".35" stroke-width="5" fill="none" stroke-linecap="round"/>
      <rect x="6" y="76" width="110" height="10" rx="5" fill="${DARK}"/>
      <path d="M30 86 C30 100 46 102 46 90" stroke="${DARK}" stroke-width="3" fill="none"/>
    </svg>`
  },
  {
    tag: "Spark plug check · Rs 300",
    len: 58,
    svg: `<svg width="44" height="140" viewBox="0 0 60 150">
      <rect x="25" y="2" width="10" height="16" rx="3" fill="${STEEL}"/>
      <rect x="17" y="16" width="26" height="50" rx="11" fill="#f4f4f2" stroke="#d6d6d2" stroke-width="2"/>
      <path d="M19 30 H41 M19 40 H41 M19 50 H41" stroke="#dcdcd8" stroke-width="2"/>
      <rect x="10" y="64" width="40" height="24" rx="3" fill="${STEEL}"/>
      <path d="M23 64 V88 M37 64 V88" stroke="${STEEL_LIGHT}" stroke-width="2"/>
      <rect x="19" y="88" width="22" height="38" fill="${STEEL_LIGHT}"/>
      <path d="M19 94 L41 90 M19 102 L41 98 M19 110 L41 106 M19 118 L41 114" stroke="${STEEL}" stroke-width="2"/>
      <path d="M28 126 V138 H40" stroke="${STEEL}" stroke-width="4" fill="none" stroke-linecap="round"/>
    </svg>`
  },
  {
    tag: "Chain clean & lube · Rs 250",
    len: 18,
    svg: `<svg width="40" height="170" viewBox="0 0 40 170">
      ${[0, 1, 2, 3, 4, 5].map(i =>
        `<rect x="${i % 2 ? 8 : 11}" y="${i * 26}" width="${i % 2 ? 24 : 18}" height="36" rx="${i % 2 ? 12 : 9}"
          fill="none" stroke="${i % 2 ? "#4a4a4a" : "#6b6b6b"}" stroke-width="6"/>`).join("")}
    </svg>`
  },
  {
    tag: "Puncture repair · from Rs 150",
    len: 34,
    svg: `<svg width="120" height="120" viewBox="0 0 140 140">
      <circle cx="70" cy="70" r="66" fill="${DARK}"/>
      <circle cx="70" cy="70" r="61" fill="none" stroke="#3a3a3a" stroke-width="6" stroke-dasharray="7 6"/>
      <circle cx="70" cy="70" r="44" fill="${STEEL_LIGHT}"/>
      <circle cx="70" cy="70" r="36" fill="#e9ebee"/>
      ${[0, 60, 120, 180, 240, 300].map(a =>
        `<line x1="70" y1="70" x2="${70 + 36 * Math.cos(a * Math.PI / 180)}" y2="${70 + 36 * Math.sin(a * Math.PI / 180)}"
          stroke="${STEEL}" stroke-width="5" stroke-linecap="round"/>`).join("")}
      <circle cx="70" cy="70" r="11" fill="${STEEL}"/>
      <circle cx="70" cy="70" r="4" fill="${DARK}"/>
    </svg>`
  },
  {
    tag: "Engine oil change · Rs 200 + oil",
    len: 22,
    svg: `<svg width="84" height="150" viewBox="0 0 90 150">
      <rect x="34" y="2" width="22" height="14" rx="3" fill="${ORANGE}"/>
      <rect x="38" y="16" width="14" height="12" fill="${DARK}"/>
      <rect x="10" y="28" width="70" height="118" rx="16" fill="${DARK}"/>
      <path d="M62 32 h12 a6 6 0 0 1 6 6 v24 h-18 z" fill="#2e2e2e"/>
      <rect x="18" y="62" width="54" height="56" rx="6" fill="${ORANGE}"/>
      <text x="45" y="86" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#fff">10W-40</text>
      <text x="45" y="104" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" fill="#fff">ENGINE OIL</text>
    </svg>`
  },
  {
    tag: "Electrical repairs · from Rs 300",
    len: 50,
    svg: `<svg width="36" height="160" viewBox="0 0 40 170">
      <rect x="7" y="2" width="26" height="66" rx="11" fill="${ORANGE}"/>
      <path d="M14 12 V58 M20 12 V58 M26 12 V58" stroke="#ff8a5c" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="13" y="68" width="14" height="10" rx="2" fill="${STEEL}"/>
      <rect x="17" y="78" width="6" height="78" fill="${STEEL_LIGHT}"/>
      <path d="M17 156 H23 L21 168 H19 Z" fill="${STEEL}"/>
    </svg>`
  },
  {
    tag: "Brake service · from Rs 300",
    len: 30,
    svg: `<svg width="110" height="110" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="56" fill="${STEEL_LIGHT}"/>
      <circle cx="60" cy="60" r="56" fill="none" stroke="${STEEL}" stroke-width="3"/>
      ${Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2, r = i % 2 ? 44 : 36;
        return `<circle cx="${60 + r * Math.cos(a)}" cy="${60 + r * Math.sin(a)}" r="3.5" fill="${STEEL}"/>`;
      }).join("")}
      <circle cx="60" cy="60" r="24" fill="${STEEL}"/>
      ${[0, 72, 144, 216, 288].map(d => {
        const a = d * Math.PI / 180;
        return `<circle cx="${60 + 15 * Math.cos(a)}" cy="${60 + 15 * Math.sin(a)}" r="3.5" fill="${STEEL_LIGHT}"/>`;
      }).join("")}
      <circle cx="60" cy="60" r="7" fill="${DARK}"/>
    </svg>`
  }
];

// The little hanger hook drawn above every part
const HOOK_SVG = `<svg class="hang-hook" viewBox="0 0 18 20">
  <path d="M9 20 V9 C9 4 3 4 3 8" fill="none" stroke="#555" stroke-width="2" stroke-linecap="round"/>
</svg>`;


// ===== 2. THE RAIL ANIMATION =====

const rail = document.getElementById("rail");
const railItems = document.getElementById("rail-items");
const ropePath = document.getElementById("rope-path");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let items = [];           // every hanging element + its swing state
let railWidth = 0, spacing = 150, loopLength = 0;
let ropeTop = 24, sag = 50;

let offset = 0;           // how far the whole rail has moved
let speed = 0;            // px per second (current)
const AUTO_SPEED = reduceMotion ? 0 : 28;   // slow drift to the right

// The rope is a curve that sags in the middle (a quadratic Bézier).
// For any x, this gives the rope's height there.
function ropeY(x) {
  const t = Math.min(Math.max(x / railWidth, 0), 1);
  return ropeTop + 4 * sag * t * (1 - t);
}

// Build (or rebuild) the hanging parts so they fill the screen width
function buildRail() {
  railWidth = rail.clientWidth;
  spacing = railWidth < 600 ? 115 : 150;
  sag = Math.min(70, railWidth * 0.06);

  // Draw the rope
  ropePath.setAttribute("d", `M0 ${ropeTop} Q ${railWidth / 2} ${ropeTop + 2 * sag} ${railWidth} ${ropeTop}`);

  // How many parts we need: enough to cover the screen plus one spare each side
  const needed = Math.ceil(railWidth / spacing) + 2;
  // Round up to a full set of parts so the pattern repeats neatly
  const count = Math.ceil(needed / hangingParts.length) * hangingParts.length;
  loopLength = count * spacing;

  railItems.innerHTML = "";
  items = [];
  for (let i = 0; i < count; i++) {
    const part = hangingParts[i % hangingParts.length];
    const el = document.createElement("div");
    el.className = "hang-item";
    el.innerHTML = `
      <div class="hang-string" style="height:${part.len}px"></div>
      ${HOOK_SVG}
      <div class="hang-art">${part.svg}</div>
      <span class="hang-tag">${part.tag}</span>`;
    railItems.appendChild(el);
    // angle = how much it's tilted, spin = how fast the tilt changes
    items.push({ el, angle: 0, spin: 0, lastX: null, seed: Math.random() * 10 });
  }
}

// Dragging the rail with mouse or finger
let dragging = false, dragStartX = 0, dragStartOffset = 0, lastPointerX = 0, lastPointerTime = 0, dragDistance = 0;

rail.addEventListener("pointerdown", e => {
  dragging = true;
  dragDistance = 0;
  dragStartX = lastPointerX = e.clientX;
  dragStartOffset = offset;
  lastPointerTime = performance.now();
  rail.classList.add("dragging");
});

window.addEventListener("pointermove", e => {
  if (!dragging) return;
  const now = performance.now();
  const dt = Math.max((now - lastPointerTime) / 1000, 0.001);
  // Smooth the speed so the swing isn't jumpy
  speed = speed * 0.7 + ((e.clientX - lastPointerX) / dt) * 0.3;
  lastPointerX = e.clientX;
  lastPointerTime = now;
  dragDistance = Math.abs(e.clientX - dragStartX);
  offset = dragStartOffset + (e.clientX - dragStartX);
});

window.addEventListener("pointerup", e => {
  if (!dragging) return;
  dragging = false;
  rail.classList.remove("dragging");
  // A tap (not a drag) on a part shows its price tag – useful on phones
  if (dragDistance < 6) {
    const tapped = e.target.closest(".hang-item");
    items.forEach(it => it.el.classList.toggle("show", it.el === tapped && !tapped.classList.contains("show")));
  }
});

// If the phone takes over the touch (e.g. page scroll), stop dragging
window.addEventListener("pointercancel", () => {
  dragging = false;
  rail.classList.remove("dragging");
});

// The animation loop – runs about 60 times a second
let lastTime = performance.now();
let prevSpeed = 0;

function animate(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);   // seconds since last frame
  lastTime = now;

  // When not dragging, ease back to the slow automatic drift (momentum + friction)
  if (!dragging) {
    speed += (AUTO_SPEED - speed) * Math.min(1, dt * 1.6);
    offset += speed * dt;
  }

  // How fast the rail is speeding up or slowing down – this is what makes parts swing
  const accel = (speed - prevSpeed) / Math.max(dt, 0.001);
  prevSpeed = speed;

  items.forEach((it, i) => {
    // Position along the rail, wrapping around so the rail never ends
    let x = ((i * spacing + offset) % loopLength + loopLength) % loopLength - spacing;

    // If it just wrapped from one side to the other, reset its swing
    if (it.lastX !== null && Math.abs(x - it.lastX) > spacing) { it.angle = 0; it.spin = 0; }
    it.lastX = x;

    // Pendulum physics: gravity pulls it straight, rail acceleration pushes it,
    // damping slowly stops the swing, plus a tiny "breeze"
    const breeze = reduceMotion ? 0 : Math.sin(now / 900 + it.seed) * 0.6;
    const force = -18 * Math.sin(it.angle) - (accel / 160) * Math.cos(it.angle) - 2.2 * it.spin + breeze;
    it.spin += force * dt;
    it.angle += it.spin * dt;
    it.angle = Math.max(-0.9, Math.min(0.9, it.angle));   // don't flip over

    const y = ropeY(x);
    it.el.style.transform = `translate(${x - 55}px, ${y}px) rotate(${it.angle}rad)`;
  });

  requestAnimationFrame(animate);
}

buildRail();
requestAnimationFrame(animate);

// Rebuild when the window size changes (e.g. phone rotated)
let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(buildRail, 150);
});


// ===== 3. SERVICE CARDS + BOOKING DROPDOWN (from data/services.json) =====

const grid = document.getElementById("services-grid");
const serviceSelect = document.getElementById("b-service");

serviceSelect.innerHTML = `<option value="">Choose a service…</option>`;

// Runs after data.js has loaded the services (see the bottom of this file)
function renderServices() {
services.forEach(s => {
  // Card
  const card = document.createElement("article");
  card.className = "service-card";
  card.innerHTML = `
    <div class="service-top">
      <span class="service-icon"></span>
      <span class="service-price"></span>
    </div>
    <h3></h3>
    <p></p>
    <a href="#book" class="service-book">Book this →</a>`;
  card.querySelector(".service-icon").textContent = s.icon;
  card.querySelector(".service-price").textContent = s.price;
  card.querySelector("h3").textContent = s.name;
  card.querySelector("p").textContent = s.detail;
  // "Book this" picks this service in the form automatically
  card.querySelector(".service-book").addEventListener("click", () => { serviceSelect.value = s.name; });
  grid.appendChild(card);

  // Dropdown option
  const option = document.createElement("option");
  option.value = s.name;
  option.textContent = `${s.name} (${s.price})`;
  serviceSelect.appendChild(option);
});
}


// ===== 4. BOOKING FORM → WHATSAPP =====

const form = document.getElementById("booking-form");
const dateInput = document.getElementById("b-date");

// Don't allow booking a date in the past
const today = new Date();
dateInput.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().split("T")[0];

form.addEventListener("submit", e => {
  e.preventDefault();   // stop the page reloading

  const value = id => document.getElementById(id).value.trim();
  const pickup = document.getElementById("b-pickup").checked;

  // Build the message line by line
  const lines = [
    "Namaste! I want to book a service 🏍️",
    `Name: ${value("b-name")}`,
    `Phone: ${value("b-phone")}`,
    `Bike: ${value("b-bike")}`,
    `Service: ${value("b-service")}`,
    `Date: ${value("b-date")}`,
    `Pick & drop: ${pickup ? "Yes" : "No"}`
  ];
  if (value("b-notes")) lines.push(`Notes: ${value("b-notes")}`);

  // encodeURIComponent makes spaces, emojis and new lines safe inside a link
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
  window.open(url, "_blank");
});


// ===== 5. BIKES FOR SALE (cards + details pop-up, from data/bikes.json) =====

// Nepali-style price: 195000 → "Rs 1,95,000"
const formatPrice = n => "Rs " + Number(n || 0).toLocaleString("en-IN");

// A drawn bike shown when a photo file isn't in the folder yet
const BIKE_PLACEHOLDER = `
  <div class="bike-placeholder">
    <svg viewBox="0 0 220 130" width="70%">
      <circle cx="50" cy="94" r="28" fill="none" stroke="#c3c9cf" stroke-width="9"/>
      <circle cx="172" cy="94" r="28" fill="none" stroke="#c3c9cf" stroke-width="9"/>
      <path d="M50 94 L80 60 H138 L172 94 M150 34 L172 94" fill="none" stroke="#9aa3ad" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="88" y="66" width="40" height="28" rx="6" fill="#9aa3ad"/>
      <path d="M106 100 H150" stroke="#b9c0c7" stroke-width="6" stroke-linecap="round"/>
      <path d="M86 56 Q108 38 132 52 L128 62 H90 Z" fill="#ff5a1f"/>
      <path d="M56 52 H88 V60 H62 Z" fill="#4a4a4a"/>
      <path d="M140 32 H162" stroke="#4a4a4a" stroke-width="6" stroke-linecap="round"/>
      <circle cx="164" cy="50" r="7" fill="#c3c9cf"/>
    </svg>
    <span>Add photo</span>
  </div>`;

// The admin panel saves paths like "/images/bikes/photo.jpg". The "/" at the start
// means "top of the website", which breaks when the site sits inside a folder
// (e.g. Live Server opened on a parent folder). Removing it makes the path
// relative to index.html, which works everywhere.
const assetUrl = path => (path || "").replace(/^\/+/, "");

// Make an <img> that swaps itself for the placeholder if the file is missing
function bikeImage(src, alt) {
  const img = document.createElement("img");
  img.src = assetUrl(src);
  img.alt = alt;
  img.loading = "lazy";
  img.onerror = () => { img.outerHTML = BIKE_PLACEHOLDER; };
  return img;
}

const bikesGrid = document.getElementById("bikes-grid");

// Runs after data.js has loaded the bikes (see the bottom of this file)
function renderBikes() {
bikes.forEach((bike, index) => {
  // Fill in safe defaults, in case a field was left empty in the admin panel
  bike.photos = bike.photos || [];
  bike.features = bike.features || [];
  bike.km = Number(bike.km || 0);
  bike.owners = Number(bike.owners || 1);

  const card = document.createElement("button");   // a button, so keyboard users can open it too
  card.className = "bike-card" + (bike.status === "sold" ? " sold" : "");
  card.innerHTML = `
    <div class="bike-photo"></div>
    <div class="bike-body">
      <div class="bike-badges"></div>
      <h3></h3>
      <div class="bike-chips">
        <span>${bike.year}</span>
        <span>${bike.km.toLocaleString("en-IN")} km</span>
        <span>${bike.owners} owner${bike.owners > 1 ? "s" : ""}</span>
      </div>
      <p class="bike-price"></p>
    </div>`;
  card.querySelector(".bike-photo").appendChild(bikeImage(bike.photos[0] || "", `${bike.brand} ${bike.model}`));
  card.querySelector("h3").textContent = `${bike.brand} ${bike.model}`;
  card.querySelector(".bike-price").textContent = formatPrice(bike.price);

  const badges = card.querySelector(".bike-badges");
  if (bike.status === "sold") badges.innerHTML += `<span class="badge badge-sold">Sold</span>`;
  if (bike.status === "reserved") badges.innerHTML += `<span class="badge badge-reserved">Reserved</span>`;
  if (bike.model3d) badges.innerHTML += `<span class="badge badge-3d">3D scan</span>`;
  if (bike.sample) badges.innerHTML += `<span class="badge">Sample</span>`;

  card.addEventListener("click", () => openBike(index));
  bikesGrid.appendChild(card);
});

// Quick list of bike names under the showroom (buttons → same pop-up)
const chips = document.getElementById("bike-chips");
bikes.forEach((bike, index) => {
  const chip = document.createElement("button");
  chip.className = "bike-chip" + (bike.status === "sold" ? " sold" : "");
  chip.textContent = `${bike.brand} ${bike.model} · ${bike.status === "sold" ? "Sold" : formatPrice(bike.price)}`;
  chip.addEventListener("click", () => openBike(index));
  chips.appendChild(chip);
});
}

// --- The pop-up ---
const modal = document.getElementById("bike-modal");
const mView = document.getElementById("m-view");
const mThumbs = document.getElementById("m-thumbs");
let slides = [];          // photos (and 3D model) of the open bike
let slideIndex = 0;
let lastFocused = null;   // so focus goes back to the card when closing

let currentBike = null;  // the bike that's open in the pop-up

function showSlide(i) {
  slideIndex = (i + slides.length) % slides.length;
  const slide = slides[slideIndex];
  if (window.Bike3D) Bike3D.unmount();   // stop any 3D view that was showing
  mView.innerHTML = "";

  if (slide.type === "3d") {
    // bikes3d.js draws the bike here – drag to turn it in any direction
    Bike3D.mount(mView, currentBike);
  } else {
    mView.appendChild(bikeImage(slide.src, slide.alt));
  }

  [...mThumbs.children].forEach((t, n) => t.classList.toggle("active", n === slideIndex));
  // Hide arrows when there's only one photo
  modal.querySelectorAll(".m-arrow").forEach(a => a.style.display = slides.length > 1 ? "" : "none");
}

function openBike(index) {
  const bike = bikes[index];
  const name = `${bike.brand} ${bike.model}`;
  lastFocused = document.activeElement;

  currentBike = bike;

  // Slides: the 3D view first (if this device can do 3D), then the photos
  slides = bike.photos.map((src, n) => ({ type: "photo", src, alt: `${name} – photo ${n + 1}` }));
  if (window.Bike3D) slides.unshift({ type: "3d" });

  // Thumbnails
  mThumbs.innerHTML = "";
  slides.forEach((slide, n) => {
    const t = document.createElement("button");
    t.className = "m-thumb";
    t.setAttribute("aria-label", slide.type === "3d" ? "3D view" : `Photo ${n + 1}`);
    if (slide.type === "3d") t.innerHTML = "<span>3D</span>";
    else t.appendChild(bikeImage(slide.src, ""));
    t.addEventListener("click", () => showSlide(n));
    mThumbs.appendChild(t);
  });

  // Text details
  document.getElementById("m-title").textContent = `${name} (${bike.year})`;
  document.getElementById("m-price").textContent = formatPrice(bike.price);
  document.getElementById("m-nego").textContent = bike.negotiable ? "Negotiable" : "Fixed price";
  const badge = document.getElementById("m-badge");
  badge.textContent = { available: "✅ Available", reserved: "⏳ Reserved", sold: "❌ Sold" }[bike.status] || "";
  badge.className = "m-badge " + bike.status;

  // Spec table – every question a buyer asks
  const specs = [
    ["Kilometres", bike.km.toLocaleString("en-IN") + " km"],
    ["Owners", bike.owners === 1 ? "1st owner" : `${bike.owners} owners`],
    ["Engine", bike.engine],
    ["Mileage", bike.mileage],
    ["Colour", bike.colour],
    ["Condition", bike.condition],
    ["Bluebook / tax", bike.bluebook],
    ["Insurance", bike.insurance],
    ["Last service", bike.lastService],
    ["Location", bike.location]
  ];
  const table = document.getElementById("m-specs");
  table.innerHTML = "";
  specs.forEach(([label, value]) => {
    const row = table.insertRow();
    row.insertCell().textContent = label;
    row.insertCell().textContent = value;
  });

  const list = document.getElementById("m-features");
  list.innerHTML = "";
  bike.features.forEach(f => { const li = document.createElement("li"); li.textContent = f; list.appendChild(li); });

  document.getElementById("m-desc").textContent = bike.description;

  // WhatsApp button with the bike already in the message
  const msg = bike.status === "sold"
    ? `Namaste! I saw the ${name} (${bike.year}) is sold. Do you have a similar bike for sale?`
    : `Namaste! I'm interested in the ${name} (${bike.year}) listed at ${formatPrice(bike.price)}. Is it still available?`;
  document.getElementById("m-whatsapp").href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;

  showSlide(0);
  modal.hidden = false;
  document.body.style.overflow = "hidden";
  modal.querySelector(".modal-close").focus();
}

function closeBike() {
  modal.hidden = true;
  if (window.Bike3D) Bike3D.unmount();   // stops the 3D view using the phone's power
  mView.innerHTML = "";
  document.body.style.overflow = "";
  if (lastFocused) lastFocused.focus();
}

modal.querySelector(".modal-close").addEventListener("click", closeBike);
modal.addEventListener("click", e => { if (e.target === modal) closeBike(); });   // click outside the box
modal.querySelector(".m-arrow.prev").addEventListener("click", () => showSlide(slideIndex - 1));
modal.querySelector(".m-arrow.next").addEventListener("click", () => showSlide(slideIndex + 1));

document.addEventListener("keydown", e => {
  if (modal.hidden) return;
  if (e.key === "Escape") closeBike();
  // Arrow keys change photo (but not while rotating a 3D model)
  if (slides[slideIndex].type !== "3d") {
    if (e.key === "ArrowLeft") showSlide(slideIndex - 1);
    if (e.key === "ArrowRight") showSlide(slideIndex + 1);
  }
});

// Swipe between photos on phones
let swipeStartX = null;
const stage = document.getElementById("m-stage");
stage.addEventListener("touchstart", e => { swipeStartX = e.touches[0].clientX; }, { passive: true });
stage.addEventListener("touchend", e => {
  if (swipeStartX === null || slides[slideIndex].type === "3d") return;
  const moved = e.changedTouches[0].clientX - swipeStartX;
  if (Math.abs(moved) > 40) showSlide(moved < 0 ? slideIndex + 1 : slideIndex - 1);
  swipeStartX = null;
});


// ===== 6. SMALL THINGS =====
document.getElementById("year").textContent = new Date().getFullYear();

// When data.js has loaded the JSON files, build the services and bikes
dataReady.then(() => {
  renderServices();
  renderBikes();
});
