# 💧 AquaSense UJ — Know Before You Drink

[![UJ Showcase](https://img.shields.io/badge/UJ%20Integrated%20Project-3rd%20Place-gold?style=for-the-badge)](https://aquasense-web-chi.vercel.app/)
[![Standard](https://img.shields.io/badge/Benchmark-SANS%20241%3A2015-0077b6?style=for-the-badge)](#-sans-2412015-compliance-thresholds)
[![Stack](https://img.shields.io/badge/Stack-ESP32%20%7C%20Supabase%20%7C%20Expo%2054%20%7C%20Groq%20AI-2ea44f?style=for-the-badge)](#-tech-stack)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

> **Real-time IoT campus water quality monitoring for the University of Johannesburg — bringing SANS 241:2015 drinking water transparency, AI insights, and instant alerts to students.**

🌐 **Live Web Portal:** [aquasense-web-chi.vercel.app](https://aquasense-web-chi.vercel.app/)

---

## 🚨 Problem Statement

Students across the University of Johannesburg (UJ) face recurring municipal water outages and post-restoration water quality uncertainty. Without live visibility into campus taps or JoJo tanks, students have no reliable way to confirm whether water is safe before drinking.

## 💡 The Solution

**AquaSense UJ** is a low-cost, 4-layer IoT platform (~R3,275 per Phase 1 node) that continuously measures **pH**, **Total Dissolved Solids (TDS)**, **Turbidity**, and **Temperature**, evaluates readings against **SANS 241:2015** thresholds, and streams real-time status updates, AI-powered water insights, and push alerts to students' phones.

---

## ✨ Feature Highlights

- **Live Campus Dashboard & Custom SVG Charts:** Colour-coded `SAFE` / `CAUTION` / `UNSAFE` cards and trend graphs (`react-native-svg` `LineChart.js`) powered by Supabase Realtime WebSockets.
- **AI Water Quality Assistant & Anomaly Insights (Groq API):** Ask natural-language questions grounded in live Supabase sensor readings and alerts (`app/ai-assistant`), plus automated node anomaly explanations, alert summaries, and daily reports.
- **Interactive Campus Map:** Locate the nearest safe drinking water point across UJ campuses via `react-native-maps`.
- **Instant Push Alerts:** Deno Edge Functions trigger Expo Push Notifications within seconds of any SANS 241:2015 breach.
- **Biometric App Lock:** Optional local biometric authentication (`expo-local-authentication` + `LockScreen`).
- **Community, Chat & Gamification:** Student community feed, direct messaging, crowdsourced issue reporting, reading verification, check-ins, and a campus leaderboard.
- **Role-Gated Admin Suite:** Dedicated views for managing campuses, sensor nodes, student reports, and user roles.

| Sign In & Campus Status | Mobile Dashboard | Sensor Node Readings |
| :---: | :---: | :---: |
| <img src="docs/assets/login.png" alt="Sign In and Campus Status" width="240" /> | <img src="docs/assets/dashboard.png" alt="Mobile Dashboard" width="240" /> | <img src="docs/assets/node-detail.png" alt="Sensor Node Readings" width="240" /> |
| *Campus water safety check & UJ student auth* | *Live campus overview & AI insights* | *SANS 241:2015 pH, TDS, turbidity & temp* |

| AquaAI Assistant | Interactive Campus Map | Real-Time Alerts |
| :---: | :---: | :---: |
| <img src="docs/assets/ai-assistant.png" alt="AquaAI Assistant" width="240" /> | <img src="docs/assets/campus-map.png" alt="Interactive Campus Map" width="240" /> | <img src="docs/assets/alerts.png" alt="Real-Time Alerts" width="240" /> |
| *Live-data Groq AI water assistant* | *Campus tap & node status map (UJ APB)* | *Automated SANS 241 breach alerts* |

| Student Community | Report a Water Issue | Settings & Thresholds |
| :---: | :---: | :---: |
| <img src="docs/assets/community.png" alt="Student Community" width="240" /> | <img src="docs/assets/report-issue.png" alt="Report a Water Issue" width="240" /> | <img src="docs/assets/settings.png" alt="Settings and Thresholds" width="240" /> |
| *Campus water quality forum & posts* | *Crowdsourced tap issue reporting* | *Campus alerts & SANS 241 limits* |

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    subgraph L1["1. Hardware & Firmware (ESP32-WROOM-32)"]
        S["Sensors: pH (GPIO34), TDS (GPIO35), Turbidity (GPIO32), DS18B20 (GPIO4)"] --> F["30-Sample Median Filter + Temp Compensation"]
        F --> E1["Local SANS 241 Eval"]
    end

    subgraph L2["2. Cloud Backend (Supabase)"]
        API["REST API (HTTPS POST every 15 min)"] --> DB[("PostgreSQL + RLS")]
        DB -->|INSERT Webhook| EF1["Edge Function: evaluate-reading"]
        EF1 -->|Breach| AL[("alerts table")]
        AL -->|INSERT Webhook| EF2["Edge Function: send-push-alert"]
        DB -->|pg_cron 00:00 SAST| EF3["Edge Function: daily-aggregation"]
    end

    subgraph L3["3. Client Apps & AI"]
        RT["Supabase Realtime (WebSockets)"] --> APP["React Native + Expo 54 Mobile App"]
        RT --> WEB["Web Dashboard (Vercel)"]
        EF2 --> PUSH["Expo Push Notifications"] --> APP
        APP <--> GROQ["Groq AI API (Assistant, Anomalies, Summaries)"]
    end

    E1 --> API
    DB --> RT
```

For full database schemas, RLS policies, signal-processing math, and security hardening notes, see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Hardware** | ESP32-WROOM-32, pH, TDS (Keystudio V1.0), Turbidity, DS18B20 | Low-cost water sensing in IP66 enclosure (USB / 5V Solar) |
| **Firmware** | Arduino C/C++ | 30-sample median filter, TDS temp compensation, deep sleep (~10µA) |
| **Database & Auth** | Supabase (PostgreSQL + RLS + Auth) | 6-table relational schema, row-level security, role-based access |
| **Serverless & Realtime** | Supabase Edge Functions (Deno) & Realtime | Automated threshold alerts, push dispatch, WebSocket sync |
| **Mobile App** | React Native 0.81.5, Expo SDK 54, Expo Router 6 (Vanilla JS) | Cross-platform Android (`ac.za.uj.aquasense`) & iOS app |
| **AI Layer** | Groq API | Live-data AI Water Assistant, anomaly insights, daily summaries |
| **Charts, Maps & Auth** | `react-native-svg`, `react-native-maps`, `expo-local-authentication` | Custom SVG trend charts, campus map, biometric lock |
| **Web Companion** | Next.js / Vercel | Public web dashboard (`aquasense-web-chi.vercel.app`) |

---

## 📏 SANS 241:2015 Compliance Thresholds

| Parameter | SAFE | CAUTION | UNSAFE (Severe) |
| :--- | :--- | :--- | :--- |
| **pH** | `5.0 – 9.7` | `4.0 – < 5.0` or `> 9.7 – 11.0` | `< 4.0` or `> 11.0` |
| **TDS** | `≤ 1200 mg/L` | `> 1200 – 2400 mg/L` | `> 2400 mg/L` |
| **Turbidity** | `≤ 5 NTU` | `> 5 – 10 NTU` | `> 10 NTU` |
| **Temperature** | `5.0 – 25.0 °C` | `< 5.0 °C` or `> 25.0 °C` | Flagged as CAUTION |

---

## 🚀 Setup & Installation

### 1. Mobile App (React Native + Expo SDK 54)
```bash
git clone https://github.com/siba18k/aquasense_mobile.git
cd aquasense_mobile
npm install
```
Copy `.env.example` to `.env` in the project root and populate your credentials (never commit `.env`):
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
EXPO_PUBLIC_GROQ_API_KEY=your-groq-api-key
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your-google-maps-key
```
Start the development server:
```bash
npx expo start
```

### 2. Supabase Backend
```bash
cd backend
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
supabase functions deploy evaluate-reading send-push-alert daily-aggregation
```

### 3. ESP32 Firmware
1. Open `firmware/aquasense.ino` in **Arduino IDE** with the ESP32 board package installed.
2. Update `firmware/config.h` with your Wi-Fi credentials, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `NODE_ID`.
3. Flash to the ESP32-WROOM-32 via USB.

---

## 📁 Project Structure

```text
aquasense_mobile/
├── app/
│   ├── (auth)/               # Login & auth layout
│   ├── (tabs)/               # Dashboard, map, alerts, history, community, report, settings
│   ├── admin/                # Campuses, nodes, reports, and user management
│   ├── ai-assistant/         # Live-data Groq AI Water Quality Assistant
│   ├── community/            # Community feed, posts, chat, direct messages
│   ├── components/           # LineChart (SVG), NodesMap, AlertSummary, DailyReport, NodeAnomalyInsight, LockScreen
│   ├── hooks/                # useRealtimeNode, useNodes, useAuth, useCollapsibleHeader
│   ├── leaderboard/          # Student engagement leaderboard
│   ├── lib/                  # supabase.js, biometricAuth.js, campus.js, theme.js
│   ├── node/[id].js          # Node detail screen
│   └── utils/                # sans241.js, messaging.js
├── backend/
│   ├── scripts/              # deploy.sh, setup_webhooks.sql
│   └── supabase/             # 001_initial_schema.sql & 3 Deno Edge Functions
├── firmware/                 # ESP32 Arduino C/C++ (aquasense.ino, sensors, sans241, wifi_manager)
├── docs/
│   └── ARCHITECTURE.md       # Deep-dive system specification
├── app.config.js             # Expo SDK 54 config (package: ac.za.uj.aquasense)
├── eas.json                  # EAS APK build profiles
├── CONTRIBUTING.md           # Contribution guide
└── LICENSE                   # MIT License
```

---

## 🗺️ Roadmap

- [x] **Phase 1:** ESP32 + IP66 hardware prototype, Supabase backend, Expo 54 mobile app with Groq AI & community features, Next.js web portal (**3rd Place, UJ Showcase**)
- [ ] **Phase 2:** Move Groq API calls behind a Supabase Edge Function proxy + 15–20 node rollout across all 4 UJ campuses
- [ ] **Phase 3:** Predictive ML anomaly detection on historical readings to flag contamination before threshold breaches
- [ ] **Phase 4:** Open-source deployment kit for partner SA universities & schools

---

## 👥 Team Credits & Licence

| Contributor | Role | GitHub |
| :--- | :--- | :--- |
| **Sibahle Tanaka Dube** | Research, System & Frontend Architecture, UI/UX & Hardware Assembly | [@siba18k](https://github.com/siba18k) |
| **Lebohang Masalesa** | Mobile Engineering, EAS Build & Hardware Assembly | [@Lebohang01](https://github.com/Lebohang01) |

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for details.
