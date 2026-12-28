# Distributor GRN Explorer — Nestlé Lanka

A responsive, Nestlé-blue-and-white GRN portal with two role-based login experiences:
- **Admin:** upload a monthly Excel workbook, validate its `Detail` sheet, and publish/replace that month.
- **Distributor:** view only the distributor code assigned to their account. Row-level security is enforced by Supabase, not just by the page UI.

## Architecture
- Frontend: HTML, CSS, JavaScript (static hosting on GitHub Pages).
- Authentication, database and row-level security: Supabase.
- Excel parsing: SheetJS in the browser.
- CSV export: browser-generated file download.

> GitHub Pages is static hosting. It cannot securely store uploaded Excel files, maintain private user accounts, or protect distributor data by itself. This project uses Supabase as the secure backend. Do not put a Supabase `service_role` key in frontend files.

## 1. Create Supabase backend
1. Create a Supabase project at https://supabase.com/.
2. Open **SQL Editor** and run the complete `sql/setup.sql`.
3. In **Authentication → Users**, create each admin and distributor login with email/password.
4. Copy each user's UUID. Add a matching row in `public.user_profiles` using SQL:

```sql
-- Admin example
insert into public.user_profiles(user_id,full_name,role)
values ('AUTH-USER-UUID','Portal Administrator','admin');

-- Distributor example: use the exact Customer / distributor code in the Excel Detail sheet
insert into public.user_profiles(user_id,full_name,role,distributor_code)
values ('AUTH-USER-UUID','Distributor Login','distributor','7405306');
```

Use the exact distributor code as text. If the same distributor name has multiple codes, create separate distributor accounts/profiles for each code.

## 2. Configure the frontend
1. Copy `config.example.js` to a new file named `config.js`.
2. Set `SUPABASE_URL` and the Supabase **publishable/anon key** from Project Settings → API.
3. Never use the `service_role` key in `config.js`.
4. Test locally using VS Code Live Server or another static HTTP server.

## 3. Publish to GitHub Pages
1. Create a private or public GitHub repository according to your organization's policy.
2. Upload `index.html`, `styles.css`, `app.js`, `config.js` and the other project files to the repository root. (The config file contains only the public anon key; database security is enforced by RLS.)
3. In repository **Settings → Pages**, select **Deploy from a branch**, choose `main` and `/ (root)`, then Save.
4. Wait for GitHub Pages to publish and open the generated site URL.
5. In Supabase Authentication → URL Configuration, add the GitHub Pages URL to the allowed redirect/site URL list if required by your project settings.

## 4. Admin monthly upload workflow
1. Sign in using an account whose `user_profiles.role` is `admin`.
2. Choose the Excel workbook and the reporting month.
3. The uploader reads only the worksheet named `Detail`.
4. It validates the required columns:
   `Customer`, `Distribuor`, `Calendar day`, `Billing document`, `Material`, `SKU`, `* 1,000`, `CS`, `LKR`.
5. It checks that the GRN dates belong to the selected month.
6. It calls the `replace_grn_month` database function. Existing records for that month are deleted and the new detail rows are inserted atomically.

**Important:** test first using a non-production Supabase project. A successful monthly upload replaces all previously uploaded rows for that same month.

## 5. Distributor view
- Distributor accounts are mapped to one exact `distributor_code` in `user_profiles`.
- Supabase Row Level Security restricts data returned to that code.
- The page also locks the distributor selector for distributor users.
- Distributor name alone is not treated as a unique identifier.

## 6. KPI and export logic
- Main KPI totals are calculated from the filtered `grn_rows` detail records, never from the workbook Summary sheet.
- The main KPI value, MT, CS and document count respect distributor and date filters.
- GRN document and search filters apply to the detail table and CSV export.
- CSV export contains the selected distributor name/code, detail rows, and totals for the exported rows.

## Security and production checklist
- Keep Supabase Row Level Security enabled.
- Do not expose service-role or database passwords.
- Create accounts only for authorized users.
- Assign each distributor profile the correct code and verify it before sharing access.
- Enable email confirmation / strong password policy according to organizational policy.
- Consider restricting Supabase Auth sign-ups so users cannot self-register.
- Back up the database before replacing monthly data.
- For larger datasets, add server-side pagination to avoid downloading an entire month to the browser.
- This starter does not provide a password-reset screen or audit log; add these before a formal enterprise rollout if required.

## Workbook compatibility
The uploader expects the original report structure and exact worksheet name `Detail`. It intentionally ignores `Summery` for all calculations. It preserves separate distributor codes even when distributor names are identical.
