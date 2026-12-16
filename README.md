# Recordy

Attendance tracking for classes and teams — a React + Supabase web app wrapped
with Capacitor so it also builds as a real Android/iOS app.

- **Admin** signs in with Google. Manage classes/teams, take roll call, view
  the calendar, edit student records, and see attendance statistics.
- **Students** pick their name from a list — no login required — to see
  their own record, calendar, and stats. A student can belong to more than
  one class.

## 1. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL editor, run `supabase/schema.sql` from this repo. It creates
   the tables, Row Level Security policies, and enables Realtime.
3. Add yourself as the first admin — run this once with your own Google
   account's email:
   ```sql
   insert into admins (email) values ('you@example.com');
   ```
4. In **Authentication → Providers**, enable **Google** and fill in the
   OAuth client ID/secret (see step 2 below for creating those in Google
   Cloud Console). Under **Authentication → URL Configuration**:
   - **Site URL**: your web app's URL (`http://localhost:5173` for local
     dev; your real domain once deployed).
   - **Redirect URLs**: add that same web URL (e.g.
     `http://localhost:5173/**`), **and** add
     `com.bipongcorp.recordy://auth-callback` — this second one is what lets
     Google sign-in return to the native Android/iOS app instead of a
     browser tab (see §4).
5. Copy your project's URL and anon public key from **Project Settings →
   API**.

## 2. Set up Google OAuth

1. In [Google Cloud Console](https://console.cloud.google.com), create an
   OAuth 2.0 Client ID (Web application type).
2. Add Supabase's callback URL as an authorized redirect URI — you'll find
   the exact value on the Google provider settings page inside Supabase
   Auth once you enable it (something like
   `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`).
3. Paste the resulting Client ID and Client Secret into Supabase's Google
   provider settings.

## 3. Configure and run the app

```bash
npm install
cp .env.example .env
# edit .env with your Supabase URL + anon key
npm run dev
```

Open the printed local URL. Sign in with the Google account you added to
the `admins` table to see the admin side; anyone can tap "Continue as
Student" without signing in.

## 4. Wrap it with Capacitor (Android / iOS)

This repo includes `capacitor.config.json` but not the native `android/`/`ios/`
project folders — those are generated locally since they're large and
platform-specific:

```bash
npm run build              # produces dist/
npx cap add android        # first time only
npx cap add ios            # first time only (needs Xcode, macOS)
npx cap sync                # copies dist/ into the native projects
npx cap open android       # opens Android Studio
npx cap open ios           # opens Xcode
```

From there, run/build the app like any native Android or iOS project. Any
time you change the web app, re-run `npm run build && npx cap sync` to
push the update into the native shells.

**Live-reloading against your dev server instead of a built bundle:** add a
`server` block pointing at your machine's LAN IP to `capacitor.config.json`
while iterating, then `npx cap sync`:
```json
"server": { "url": "http://192.168.1.23:5173", "cleartext": true, "androidScheme": "https" }
```
Remove it again before shipping a real build so the app loads the bundled
`dist/` instead of your dev machine.

**Google Sign-In inside Capacitor:** wired up as a proper native deep-link
flow — signing in opens Google's sign-in page as an **in-app overlay sheet**
via `@capacitor/inappbrowser`'s `openInSystemBrowser()` (Chrome Custom Tabs
on Android, in a bottom-sheet style; SFSafariViewController on iOS), not a
separate browser app; the user never actually leaves Recordy. It has to be
*some* system-provided browser surface rather than the app's own webview,
because Google refuses to load its sign-in page inside an embedded webview
— but `openInSystemBrowser()` explicitly forces Custom Tabs/
SFSafariViewController rather than potentially falling back to a plain
external browser the way a more generic "open URL" call can. After Google
approves, the OS hands control back via a custom URL scheme
(`com.bipongcorp.recordy://auth-callback`, same pattern as
`com.finsta.app://auth-callback` if you've set up FinSta's Supabase project
before), the sheet closes, and the session is exchanged automatically. The
web app (`npm run dev` / a real browser) is unaffected and keeps using the
normal redirect flow.

This needs a few manual steps, because they live in the native project
files (`android/`, `ios/`) that get regenerated — not tracked in this repo:

- **Android minimum SDK**: `@capacitor/inappbrowser` requires
  `minSdkVersion` 26 or higher. Open `android/variables.gradle` and check
  `minSdkVersion` — bump it to at least 26 if it's lower.
- **Android** (`android/app/src/main/AndroidManifest.xml`): inside the
  existing `<activity>` block for `MainActivity` (the one that already has
  the Capacitor deep-link intent-filter comment), add:
  ```xml
  <intent-filter>
      <action android:name="android.intent.action.VIEW" />
      <category android:name="android.intent.category.DEFAULT" />
      <category android:name="android.intent.category.BROWSABLE" />
      <data android:scheme="com.bipongcorp.recordy" android:host="auth-callback" />
  </intent-filter>
  ```
  **Also required** — as a direct child of the root `<manifest>` element
  (a sibling of `<application>`, not inside it). Without this, apps
  targeting Android 11+ can't see which browsers support Custom Tabs at
  all, which can cause sign-in to fall back to a full separate browser app
  instead of the in-app sheet:
  ```xml
  <queries>
      <intent>
          <action android:name="android.support.customtabs.action.CustomTabsService" />
      </intent>
  </queries>
  ```
- **iOS** (`ios/App/App/Info.plist`): add a `CFBundleURLTypes` entry:
  ```xml
  <key>CFBundleURLTypes</key>
  <array>
    <dict>
      <key>CFBundleURLSchemes</key>
      <array>
        <string>com.bipongcorp.recordy</string>
      </array>
    </dict>
  </array>
  ```

Redo this any time you delete and re-`cap add` a platform. If you'd rather
not maintain this by hand, `npx cap sync` supports a
[`capacitor.config` `plugins` override or a small Gradle/Podfile hook](https://capacitorjs.com/docs/config)
to reinject it automatically — not set up here to keep the config plain
JSON.

## Project structure

```
src/
  supabaseClient.js         Supabase client (PKCE auth flow)
  lib/schedule.js     date/status helpers (today, weekday math, formatting)
  lib/students.js      multi-group student helpers (dedupe, "All students")
  lib/stats.js          chart data shaping for the Statistics tab
  hooks/useRecordyData.js   all Supabase reads/writes + auth (incl. the
                             native Google OAuth deep-link handling) + Realtime
  components/           UI, one file per view/piece
  App.jsx               top bar, tab routing, admin/student gating
supabase/schema.sql   tables, RLS policies, Realtime setup
```

## Data model notes

- Students are global rows (`students`), reused across classes via
  `enrollments` — this is what makes multi-class membership work without
  duplicating a person.
- Attendance is one row per `(group, student, date)` in `attendance`.
- Row Level Security currently lets **anyone with the anon key read**
  groups/students/enrollments/attendance (so students can view without
  logging in), but only accounts listed in `admins` can write. If you want
  attendance data to require a login even to view, tighten the `select`
  policies in `schema.sql`.
