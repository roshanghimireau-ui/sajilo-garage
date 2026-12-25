# Sajilo Moto Garage website

A bike & scooter garage website with a moving 3D bike showroom.

## Edit bikes and prices (admin panel)
1. Go to https://app.pagescms.org and sign in with GitHub.
2. Open this repository.
3. **Bikes for sale** – add, edit or mark bikes as sold. Upload photos and 3D scans (.glb).
4. **Services & prices** – change services and prices.
5. Press **Save**. The live site updates in about a minute.

## Bookings admin (time slots, staff roster, festival days)
Open `admin.html` and log in. First-time setup: see `supabase/SETUP.md`.

## Files
- `index.html`, `style.css`, `script.js` – the page
- `bikes3d.js` + `lib/` – the 3D showroom (three.js)
- `data/bikes.json`, `data/services.json` – the content (edited by the admin panel)
- `images/bikes/` – bike photos, `models/` – 3D scans
- `.pages.yml` – Pages CMS settings (bikes and prices)
- `booking.js` – booking form with real free times
- `admin.html`, `admin.js`, `admin.css` – garage admin page (bookings, roster, staff, busy days)
- `config.js` – Supabase URL + public key, WhatsApp number
- `supabase/setup.sql` – database setup, `supabase/SETUP.md` – how to set it up
- `lib/supabase.js` – Supabase library
