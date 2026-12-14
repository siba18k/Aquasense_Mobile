# AquaSense UJ — Technical Architecture & System Specification (V3)

*University of Johannesburg · Real-Time Smart Campus Water Quality Monitoring Platform*  
*Updated to match current production codebase (`siba18k/Aquasense_Mobile`, Expo SDK 54, Supabase, Groq AI, ESP32)*

---

## 1. System Overview

**AquaSense UJ** is a four-layer IoT potable water quality monitoring and early-warning platform built for the University of Johannesburg (UJ). It continuously measures **pH**, **Total Dissolved Solids (TDS)**, **Turbidity**, and **Temperature** across UJ campuses (**UJ APK**, **UJ APB**, **UJ DFC**, and **UJ SWC**), evaluates readings against South Africa's mandatory **SANS 241:2015** drinking water standard, and delivers live telemetry, AI-powered water insights, community verification, and instant push alerts to students and facilities staff.

1. **Layer 1 — Hardware (`ESP32-WROOM-32`):** Low-cost microcontroller paired with pH, TDS (Keystudio V1.0), turbidity, and waterproof DS18B20 temperature sensors in an IP66 waterproof enclosure (**~R3,275** Phase 1 single-node budget including SANS 241 lab validation; **~R1,275** per additional hardware node).
2. **Layer 2 — Firmware (`firmware/`):** Arduino C/C++ with 30-sample median filtering, DS18B20 temperature compensation, local SANS 241:2015 evaluation, HTTPS REST ingestion, and configurable USB or solar deep-sleep power modes.
3. **Layer 3 — Cloud Backend (`backend/supabase/`):** Supabase PostgreSQL with Row-Level Security (RLS), Realtime WebSockets, Supabase Auth, `pg_cron`, and 3 Deno Edge Functions (`evaluate-reading`, `send-push-alert`, `daily-aggregation`).
4. **Layer 4 — Client Applications & AI Layer (`app/` + Web Portal):**
   - **Mobile App:** React Native `0.81.5` + Expo SDK `54` (`~54.0.36`) + Expo Router `6` (`~6.0.24`, Vanilla JS), Android package `ac.za.uj.aquasense`, iOS bundle `ac.za.uj.aquasense`.
   - **Web Companion:** Next.js / Vercel dashboard at `https://aquasense-web-chi.vercel.app/`.
   - **AI Layer:** Groq Chat Completions API (`openai/gpt-oss-120b`) powering the live-data **AquaAI Assistant**, automated alert digests, daily campus reports, and per-node anomaly insights.

---

## 2. End-to-End Data Flow

| Stage | Component | Description |
| :--- | :--- | :--- |
| **1. Wake** | ESP32 RTC / Loop | Wakes every 15 minutes (`SLEEP_INTERVAL_US = 900,000,000` µs) in solar deep-sleep mode, or delays 15 minutes in indoor USB mode. |
| **2. Sample & Filter** | `firmware/sensors.cpp` | Reads DS18B20 temperature first, then collects 30 analog samples per probe at 40 ms intervals with bubble-sort median filtering and TDS temperature compensation. |
| **3. Edge Classification** | `firmware/sans241.h` | Evaluates pH, TDS, turbidity, and temperature against SANS 241:2015 thresholds locally (`SAFE` / `CAUTION` / `UNSAFE`). |
| **4. Secure Ingestion** | `firmware/supabase_client.h` | Connects to 2.4 GHz Wi-Fi (`wifi_manager.h`), sends HTTPS `POST` to `/rest/v1/readings` (up to 3 retries), and updates node heartbeat on HTTP `201`. |
| **5. Serverless Alerting** | Supabase Edge Functions | Database Webhook invokes `evaluate-reading` on `readings` `INSERT`; non-`SAFE` readings insert into `alerts`, triggering `send-push-alert` to dispatch Expo Push Notifications within ~5 seconds. |
| **6. Realtime UI & AI** | Mobile App, Web & Groq AI | Supabase Realtime WebSockets stream live readings, alerts, and direct messages without polling. AquaAI components query live `nodes`, latest 50 `readings`, and unresolved `alerts` for natural-language guidance. |

---

## 3. Hardware & Firmware Layer (`firmware/`)

### GPIO Pinout & Sensor Allocation

| Component | GPIO Pin | Interface | SANS 241:2015 Role | Approx. Cost |
| :--- | :--- | :--- | :--- | :--- |
| **ESP32-WROOM-32** | 3.3V / GND | Wi-Fi 2.4 GHz MCU | System controller | R250 |
| **Analog pH Sensor** | `GPIO34` (`ADC1_CH6`) | Analog (0–3.3V) | pH (`5.0–9.7` SAFE) | R350 |
| **TDS Sensor (Keystudio V1.0)** | `GPIO35` (`ADC1_CH7`) | Analog (0–3.3V) | TDS (`≤ 1200 mg/L` SAFE) | R150 |
| **Analog Turbidity Sensor** | `GPIO32` (`ADC1_CH4`) | Analog (0–3.3V) | Turbidity (`≤ 5.0 NTU` SAFE) | R200 |
| **DS18B20 Waterproof Probe** | `GPIO4` | OneWire Digital | Temperature (`5.0–25.0 °C` SAFE) + TDS compensation | R75 |
| **IP66 Enclosure & Wiring** | N/A | Hardware housing | Weatherproofing, PCBs, connectors | R250 |

All analog sensors are wired exclusively to **ADC1** channels (`GPIO32`, `GPIO34`, `GPIO35`) because ESP32 **ADC2** conflicts with the Wi-Fi radio.

### Signal Processing & Power Modes
- **Median Filter:** 30 samples spaced 40 ms apart, sorted via inline bubble sort to reject electrical noise spikes.
- **TDS Temperature Compensation:** `compVoltage = voltage / (1.0 + 0.02 * (tempC - 25.0))`, converted via cubic polynomial `(133.42 * compVoltage^3 - 255.86 * compVoltage^2 + 857.39 * compVoltage) * 0.5`.
- **Two Power Modes (`firmware/config.h`):**
  - `POWER_MODE_USB` — Indoor taps/fountains on continuous 5V USB power.
  - `POWER_MODE_SOLAR` — Outdoor JoJo tanks using 5V solar panel + 3000 mAh 18650 Li-ion battery (~10 µA deep sleep, ~240 mA active for ~3 s; ~30 days autonomy without solar).

### Firmware Files (`firmware/`)
- `aquasense.ino` — Setup lifecycle, sensor orchestration, retry loop, heartbeat update, and deep sleep (`OneWire` + `DallasTemperature` libraries).
- `config.h` — Wi-Fi SSID/password, Supabase URL/anon key, `NODE_ID` UUID, GPIO pins, sampling counts, power mode flag, and two-point pH calibration voltages.
- `sensors.h` / `sensors.cpp` — Analog reads, 30-sample median filter, pH/turbidity/TDS equations, and DS18B20 acquisition.
- `sans241.h` — Shared SANS 241:2015 classification (`SAFE`, `CAUTION`, `UNSAFE`).
- `wifi_manager.h` — Station-mode Wi-Fi connect with timeout (`15,000 ms`) and radio shutdown before deep sleep.
- `supabase_client.h` — HTTPS `POST` payload builder and node heartbeat updater.

---

## 4. SANS 241:2015 Evaluation Matrix (`app/utils/sans241.js` & `firmware/sans241.h`)

Both the ESP32 firmware and the mobile app enforce identical classification rules:

| Parameter | Unit | SAFE | CAUTION | UNSAFE (Severe) |
| :--- | :--- | :--- | :--- | :--- |
| **pH** | pH | `5.0 – 9.7` | `4.0 – < 5.0` or `> 9.7 – 11.0` | `< 4.0` or `> 11.0` |
| **TDS** | mg/L | `≤ 1200` | `> 1200 – 2400` | `> 2400` |
| **Turbidity** | NTU | `≤ 5.0` | `> 5.0 – 10.0` | `> 10.0` |
| **Temperature** | °C | `5.0 – 25.0` | `< 5.0` or `> 25.0` | Flagged as CAUTION |

---

## 5. Supabase Cloud Backend (`backend/supabase/`)

### PostgreSQL Schema & Active Tables/Views (RLS Enabled)
Row-Level Security (RLS) is enforced across all tables, separating public/student reads, authenticated student contributions, and role-gated administrator mutations:

| Table / View | Purpose |
| :--- | :--- |
| `nodes` | Campus sensor directory (`node_id`, `campus`, `location_name`, `latitude`, `longitude`, `status`, `last_seen`) |
| `readings` | Timestamped telemetry stream (`ph`, `tds`, `turbidity`, `temperature`, `sans_status`, `created_at`) |
| `readings_daily` | Daily pre-aggregated averages and worst status per node (`pg_cron` at 00:00 SAST) |
| `alerts` | Automated SANS 241 breach and offline-sensor alerts (`parameter`, `value`, `threshold`, `resolved_at`) |
| `users` | Student/admin profiles (`email`, `campus_preference`, `push_token`, `role`, `accepted_terms`) |
| `reports` | Crowdsourced student water-issue reports (`Bad Taste`, `Strange Odour`, `Discoloured`, `Low Pressure`, `Other Issue`) |
| `public_campus_status` | Pre-authentication public view exposing latest campus water status (`UJ APK`, `UJ APB`, `UJ DFC`, `UJ SWC`) on the Sign In screen |
| `community_posts` & `post_likes` | UJ Water Quality Community Forum posts (categorised, pinnable, searchable, likeable) |
| `messages` | Student direct messaging with real-time Supabase Realtime unread badge updates |
| `check_ins` & `node_verifications` | Tap check-ins ("Check In Here") and peer verification ("Looks fine" / "Something's off") |
| `weekly_points` | Gamification points, streaks, bottles saved, and Water Guardians leaderboard rankings |

### Deno Edge Functions (`backend/supabase/functions/`)
- `evaluate-reading`: Database Webhook on `readings` `INSERT`; evaluates thresholds and logs alerts on breaches.
- `send-push-alert`: Database Webhook on `alerts` `INSERT`; fetches campus `push_token` records and dispatches Expo Push Notifications (`https://exp.host/--/api/v2/push/send`).
- `daily-aggregation`: Scheduled daily via `pg_cron` at `00:00 SAST`; computes daily node averages into `readings_daily`.

---

## 6. Mobile App Architecture (`app/` — React Native 0.81.5 + Expo SDK 54)

### Tech Stack
- **Framework:** React Native `0.81.5`, React `19.1.0`, Expo SDK `~54.0.36`, Expo Router `~6.0.24` (Vanilla JavaScript).
- **Visualisation & Maps:** Custom lightweight SVG trend charts via `react-native-svg` (`app/components/LineChart.js`) and interactive Google Maps campus views via `react-native-maps` (`app/components/NodesMap.js`).
- **Storage & Security:** `@react-native-async-storage/async-storage` for persistent sessions and campus caching; `expo-local-authentication` for optional biometric app lock (`LockScreen.js`, `biometricAuth.js`).
- **Notifications:** `expo-notifications` + `expo-device` (`app/utils/messaging.js`).

### Screen & Feature Map
- **Auth, Onboarding & Legal:**
  - `app/(auth)/login.js` — Live pre-login campus water safety selector (`APK / APB / DFC / SWC`), animated liquid Sign In / Sign Up toggle, UJ student email regex validation (`studentnumber@student.uj.ac.za`), 5-rule password strength meter, password reset, and Terms acceptance modal.
  - `app/onboarding/index.js` — First-run welcome walkthrough.
  - `app/terms/index.js` — Full Terms & Conditions and AI data-use disclosure.
- **6-Tab Main Navigation (`app/(tabs)/_layout.js`):**
  - `index.js` (**Home / Dashboard**) — Campus KPI cards (Nodes, Online, Alerts, Campuses), quick actions (`History`, `Ask AquaAI`), `ImpactCard` (Points, Day Streak, Bottles Saved), `Leaderboard` & `Report a Water Issue` shortcuts, collapsible `AI Insights` (`AlertSummary` + `DailyReport`), and filterable Monitoring Nodes list.
  - `map.js` (**Map**) — Interactive UJ campus map with `All Campuses / UJ APK / UJ APB / UJ SWC / UJ DFC` filter pills, custom droplet markers, and SANS 241:2015 colour legend.
  - `alerts.js` (**Alerts**) — Filterable (`Active / Unsafe / Caution / Resolved`) breach & offline-sensor feed with direct `View ->` navigation to node details and resolution controls.
  - `community.js` (**Community**) — UJ Water Quality Forum with search, category filters (`All`, `General`, `Water Quality`, `Alert`, `Resolved`), pinned posts, likes, post creation (`app/community/new-post.js`), post threads (`app/community/post/[id].js`), and Direct Messages (`app/community/messages.js`, `app/community/chat/[userId].js`) with live unread tab badge.
  - `history.js` (**History**) — `24h / 7d / 30d` timestamped readings log filterable by parameter (`pH`, `TDS`, `Turbidity`, `Temp`) and sensor node.
  - `settings.js` (**Settings**) — Student profile card, `My Campus` preference switcher, Notification toggles (Push Notifications, Email Digests, SMS Critical Alerts, Critical Only Mode), biometric lock toggle, and SANS 241:2015 threshold reference.
  - `report.js` *(linked from Dashboard)* — Crowdsourced Water Issue Report form (`Bad Taste`, `Strange Odour`, `Discoloured`, `Low Pressure`, `Other Issue`) with water-point selector and SANS 241 reference card.
- **Detail, Gamification & Admin Screens:**
  - `app/node/[id].js` — Node metadata, 4 live SANS 241 reading cards, status banner, `CheckInButton`, `VerifyReading` community check, `NodeAnomalyInsight`, and `LineChart` trend graph.
  - `app/leaderboard/index.js` — **Water Guardians** weekly & all-time student leaderboard.
  - `app/admin/` — Role-gated admin suite (`index.js`, `campuses.js`, `nodes.js`, `reports.js`, `users.js`) for managing campuses, sensor nodes, student reports, and user roles.

---

## 7. AI Integration Layer (Groq API — `openai/gpt-oss-120b`)

All AI features call the Groq Chat Completions endpoint (`https://api.groq.com/openai/v1/chat/completions`) using model `openai/gpt-oss-120b` grounded in live Supabase telemetry:

1. **AquaAI Assistant (`app/ai-assistant/index.js`):** Fetches live `nodes`, latest 50 `readings`, and unresolved `alerts`, providing quick-prompt chips and natural-language Q&A on campus water safety and SANS 241:2015 compliance.
2. **AquaAI Alert Summary (`app/components/AlertSummary.js`):** Condenses active `UNSAFE` and `CAUTION` alerts into an executive dashboard digest with per-campus breakdown.
3. **AquaAI Daily Report (`app/components/DailyReport.js`):** Generates a 24-hour UJ water-quality snapshot with reading/alert/campus counters.
4. **Node Anomaly Insight (`app/components/NodeAnomalyInsight.js`):** Explains 7-day parameter trends and anomalies on each node detail screen.

---

## 8. Security, Deployment & Roadmap

- **Environment Hygiene:** Required `.env` keys (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_GROQ_API_KEY`, `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`) must never be committed to version control.
- **Mobile Builds:** Configured via `eas.json` (`eas build --platform android`) under package `ac.za.uj.aquasense` across `development`, `preview`, and `production` profiles.
- **Planned Upgrades (Phases 2–4):**
  - Move Groq API calls behind an authenticated Supabase Edge Function proxy so `EXPO_PUBLIC_GROQ_API_KEY` is kept server-side.
  - Add captive-portal Wi-Fi provisioning (`WiFiManager`) and HTTPS OTA firmware updates to the ESP32 unit for zero-USB location changes.
  - Expand to 15–20 nodes across all 4 UJ campuses and add predictive ML anomaly detection on historical telemetry.
