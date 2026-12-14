# Contributing to AquaSense UJ

Welcome to the **AquaSense UJ** contributor guide. AquaSense UJ is a student-built IoT smart campus water quality monitoring platform for the University of Johannesburg (UJ), benchmarked against South Africa's mandatory **SANS 241:2015** drinking water standard.

- **Mobile & Firmware Repository:** https://github.com/siba18k/Aquasense_Mobile
- **Live Web Companion:** https://aquasense-web-chi.vercel.app/
- **Target Standard:** SANS 241:2015 Drinking Water Specifications

---

## 1. Code of Conduct

- **Respect & Collaboration:** Keep issues, pull requests, and reviews constructive and inclusive.
- **Academic & Engineering Integrity:** Ensure sensor calibration equations, SANS 241:2015 evaluation thresholds, and test results are accurate and verifiable.
- **Safety & Privacy:** Never commit live credentials, API keys, Wi-Fi passwords, or personal student data.

---

## 2. Ways to Contribute

- **Mobile App (`app/`):** React Native `0.81.5` + Expo SDK `54` + Expo Router `6` (Vanilla JS) — Dashboard, Interactive Campus Map, Alerts, Community Forum & Direct Messages, History, Settings, Report Issue, Water Guardians Leaderboard, Biometric Lock, and Role-Gated Admin Suite.
- **AI Layer (`app/ai-assistant/`, `app/components/`):** Groq API (`openai/gpt-oss-120b`) prompt quality, Markdown rendering polish, and migrating client-side Groq calls behind a Supabase Edge Function proxy.
- **Cloud Backend (`backend/supabase/`):** PostgreSQL schema migrations, Row-Level Security (RLS) policies, `pg_cron` jobs, and Deno Edge Functions (`evaluate-reading`, `send-push-alert`, `daily-aggregation`).
- **Embedded Firmware (`firmware/`):** ESP32-WROOM-32 Arduino C/C++ sensor sampling, 30-sample median filtering, calibration, captive-portal Wi-Fi provisioning, and power optimisation.
- **Documentation & QA:** Hardware wiring diagrams, calibration guides, and automated tests.

---

## 3. Local Development Setup

### Prerequisites
- **Node.js** (LTS v18/v20+) and npm
- **Git**
- **Expo CLI** (`npx expo`)
- **Supabase CLI** (for database migrations and Deno Edge Functions)
- **Arduino IDE 2.x** with the **ESP32 by Espressif Systems** board package (for firmware changes)

### Environment Configuration
Copy `.env.example` to `.env` in the project root and populate your credentials:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
EXPO_PUBLIC_GROQ_API_KEY=your-groq-api-key
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your-google-maps-key
```

**Security Warning:** Never commit `.env`, `google-services.json`, Supabase `service_role` keys, or Wi-Fi passwords in `firmware/config.h`.

### Running the Mobile App

```bash
git clone https://github.com/siba18k/Aquasense_Mobile.git
cd Aquasense_Mobile
npm install
npx expo start
```

Press `a` to launch on an Android emulator, scan the QR code with Expo Go, or run `npm run build:android` for an EAS standalone APK build (`ac.za.uj.aquasense`).

### Deploying Supabase Backend

```bash
cd backend
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
supabase functions deploy evaluate-reading send-push-alert daily-aggregation
```

### Flashing ESP32 Firmware (`firmware/`)
1. Open `firmware/aquasense.ino` in **Arduino IDE**.
2. Select **Tools > Board > esp32 > ESP32 Dev Module** (upload speed `115200`).
3. Install required libraries via Library Manager: **OneWire** (Paul Stoffregen) and **DallasTemperature** (Miles Burton).
4. Configure local Wi-Fi (2.4 GHz), Supabase URL/anon key, and `NODE_ID` in `firmware/config.h` (do not commit credentials).
5. Connect via a data-capable USB cable, select the COM port, upload, and verify `[WiFi] Connected` and HTTP `201` in Serial Monitor (`115200` baud).

---

## 4. Git Workflow & Commit Conventions

Branch off `main` using descriptive prefixes (`feat/<name>`, `fix/<name>`, `docs/<name>`) and follow **Conventional Commits**:

| Prefix | Usage |
| :--- | :--- |
| `feat:` | New user-facing, AI, backend, or firmware capability |
| `fix:` | Bug fixes, UI polish, or calibration corrections |
| `docs:` | Documentation and screenshot updates |
| `refactor:` | Code restructuring without functional change |
| `test:` | Adding or improving test coverage |

---

## 5. Coding Standards

- **Mobile App:** Vanilla JavaScript (ES6+), Expo Router file-based routing under `app/`, shared logic in `app/hooks/`, `app/lib/`, and `app/utils/`, and shared tokens in `app/lib/theme.js`. Keep `app/utils/sans241.js` thresholds aligned with `firmware/sans241.h`.
- **Supabase Backend:** Enable `ALTER TABLE <name> ENABLE ROW LEVEL SECURITY;` on every new table with explicit student vs. admin policies. Keep Edge Functions stateless for Deno.
- **ESP32 Firmware:** Wire analog sensors exclusively to `ADC1` pins (`GPIO32`, `GPIO34`, `GPIO35`), preserve the 30-sample median filter and DS18B20 TDS temperature compensation, and document pin changes in `docs/ARCHITECTURE.md`.

---

## 6. Pull Request Checklist

- [ ] App tested cleanly on Android emulator / device without console errors.
- [ ] Firmware verified on ESP32 hardware over Serial Monitor (`115200` baud) when touching `firmware/`.
- [ ] No `.env` files, API secrets, or real Wi-Fi credentials staged or committed.
- [ ] `docs/ARCHITECTURE.md` and `README.md` updated if screens, tables, Edge Functions, or GPIO pins changed.
- [ ] Clean Conventional Commit messages and concise PR summary.
