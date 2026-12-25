# Booking system setup (Supabase) – about 15 minutes

The website works without this (bookings go to WhatsApp). After this setup it
shows **real free times**, stops double bookings, and you get the admin page.

## 1. Create a free Supabase project
1. Go to **supabase.com** → **Start your project** → sign in with **GitHub**.
2. **New project**
   - Name: `sajilo-garage`
   - Database password: make a strong one and save it somewhere safe
   - Region: the closest to Nepal (e.g. **Mumbai** or **Singapore**)
   - Plan: **Free**
3. Wait 1–2 minutes while it's created.

## 2. Create the database
1. Left menu → **SQL Editor** → **New query**.
2. Open `supabase/setup.sql`, copy **everything**, paste it in, press **Run**.
   You should see "Success. No rows returned".
3. New query again, run this with **your own email**:
   ```sql
   insert into admins (email) values ('your-email@example.com');
   ```
   (use small letters)

## 3. Create your admin login
1. Left menu → **Authentication** → **Users** → **Add user** → **Create new user**.
2. Same email as step 2.3, a strong password, tick **Auto Confirm User**.
3. **Authentication** → **Sign In / Providers** (or **Settings**) → turn **off**
   "Allow new users to sign up". (Even if someone signed up, they'd see nothing,
   because only emails in the `admins` table are allowed – but turning it off is tidier.)

## 4. Connect the website
1. **Project Settings** → **API** (or the **Connect** button at the top).
2. Copy the **Project URL** and the **anon / publishable** key.
3. Open `config.js` and paste them:
   ```js
   supabaseUrl: "https://abcdefgh.supabase.co",
   supabaseAnonKey: "eyJ...",
   ```
   ⚠️ Never use the **service_role / secret** key in the website – that key skips all security.
4. Save, then in VS Code **Commit** and **Push**.

## 5. First-time setup in the admin page
Open `admin.html` (Live Server, or `your-site.netlify.app/admin.html`) and log in.
1. **Staff** – add your mechanics (e.g. Ram, Hari).
2. **Roster** – press **Fill 9:00–17:00, Sun–Fri**, change any hours, **Save roster**.
   Do this for each week (or use **Copy last week**).
3. **Service times** – set how long each service takes → **Save times**.
4. **Busy days** – choose *Confirm instantly* or *I approve each booking*.
   Add festivals: e.g. Dashain → *I approve each booking*, or tick **Closed**.

Now open the website, pick a service and a day – free times appear. 🎉

## Good to know
- **Free plan pause:** Supabase pauses free projects that have very little use for
  about a week. You get an email first. If it happens: open the Supabase dashboard
  → your project → **Resume project**. Your data stays.
- **How capacity works:** a time is free when a mechanic is on the roster for the
  whole job and has no other pending/confirmed booking then. 2 mechanics working =
  2 bikes at the same time. Pending bookings hold the time until you approve or reject.
- **Security:** customers can only check free times and make a booking. They can't
  see other people's bookings or phone numbers. Only admin emails can manage things.
