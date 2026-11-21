# LOSI Jordan 2026 — Local Online Service Index Assessment Platform
## منصة تقييم مؤشر الخدمات الإلكترونية المحلية للبلديات الأردنية 2026

An official, full-stack, secure, and user-friendly digital government assessment web platform engineered to evaluate the online presence and public electronic services of 15 Jordanian municipalities and special authorities according to the United Nations Local Online Service Index (LOSI) methodology.

---

## 🏛️ Executive Summary & Key Highlights

- **100 Validated Indicators**: Imported directly from `LOSI_Jordan_2026.xlsx` across 6 official domains:
  - **Services (38 indicators)**: E-permits, certificates, online utilities payments, e-procurement, complaint mechanisms.
  - **Content (30 indicators)**: Municipal budget transparency, open data, emergency advisories, environmental & health information.
  - **Participation (11 indicators)**: Public e-consultation, deliberative tools, citizen reporting, council meetings.
  - **E-Government Literacy (9 indicators)**: Portal search tools, AI chat support, digital ID authentication, FAQs and citizen tutorials.
  - **Technical (7 indicators)**: Multi-browser compatibility, search engine visibility, responsive mobile design, sitemaps.
  - **Institutional Framework (5 indicators)**: Organizational charts, leadership directory, open data policies, access to information rights.
- **Preserved Original Coding**: Original indicator numbers (`#201`, `#202`, `#225a`, `#269b`, `#408`) are preserved exactly.
- **15 Jordanian Municipalities & Authorities**: Imported from `List Of Jordanian Cities (Municipalities) Websites_3.docx` with distinct tracking for the 2022 cohort (11 entities) vs. new 2026 entities (Muwaqqar, Dhiban, Petra Authority, and ASEZA Aqaba).
- **12 Accredited Evaluators**: Imported from `List of Accessors_contact details.docx`. Arabic names preserved; missing email addresses (4 assessors) are highlighted for administrative review.
- **Binary Scoring Model**: Standard binary logic ($Yes = 1, No = 0$). Unanswered questions are treated as explicit `null` and do not skew provisional results.
- **Multi-Evaluator Conflict Reconciliation**: Side-by-side comparison of independent evaluator submissions with mandatory justification for administrative consensus overrides.
- **Comprehensive Excel & PDF Reporting**: Generates all 5 required SheetJS Excel formats and printable PDF municipal reports.
- **Bilingual Interface**: Full English (LTR) and Arabic (RTL) support with instant locale switching.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js** v20+ or v24+
- **npm** v10+

### 2. Installation
```bash
# Navigate to project directory
cd /Users/ibrahimaljarah/.gemini/antigravity/scratch/losi-jordan-2026

# Dependencies are already installed! If needed:
npm install
```

### 3. Database Seeding & Verification
```bash
# Initialize persistent SQLite database and seed initial registry:
npm run seed

# Run automated 8-point verification test suite:
node tests/verify_platform.js
```

### 4. Running the Application

#### Option A: Production Mode (Single Server on Port 4000)
```bash
# Build frontend assets:
npm run build

# Start the server (serves API and React frontend on port 4000):
npm start
```
Access the application at: **`http://localhost:4000`**

#### Option B: Development Mode (Vite Dev Server on Port 3000)
```bash
# In terminal 1 (API server):
npm run server

# In terminal 2 (Vite dev server with hot reload):
npm run dev
```
Access the application at: **`http://localhost:3000`**

---

## 🔑 Authentication & Demo Accounts

The platform includes a **Fast Role Switcher** dropdown in the top header, allowing instant role switching between administrator and evaluators. You may also log in using standard credentials:

| Role | Account / Email | Password | Assigned Municipality |
|---|---|---|---|
| **Lead Administrator** | `admin@losijordan.gov.jo` | `Admin@2026` | *Full System Governance* |
| **Evaluator** | `i.aljarah@ju.edu.jo` | `Evaluator@2026` | Irbid Municipality |
| **Evaluator** | `m_hadidi99@yahoo.com` | `Evaluator@2026` | As-Salt Municipality |
| **Evaluator** | `dr.falhammad@bau.edu.jo` | `Evaluator@2026` | As-Salt Municipality (Conflict Case) |
| **Evaluator** | `o.hujran@uaeu.ac.ae` | `Evaluator@2026` | Greater Amman Municipality |
| **Evaluator** | `shrouq.farajat@gmail.com` | `Evaluator@2026` | Petra Authority |

---

## 📊 Database Architecture & Supabase Deployment

The platform is designed with a dual-database architecture:
1. **Local Persistent Mode**: Node.js native `node:sqlite` database (`server/losi.db`) with WAL mode, foreign key enforcement, and disk persistence.
2. **Supabase / PostgreSQL Cloud Deployment**: Production SQL migration script located at `supabase/migrations/20260101000000_losi_schema.sql` featuring:
   - UUID primary keys
   - Strict check constraints for binary scoring (`score IN (0, 1)`)
   - Unique assignment constraints
   - Row Level Security (RLS) policies protecting evaluator contact records and locking submitted evaluations.

---

## 📥 Standardized Excel Export Formats

The platform provides 1-click downloads for all 5 required formats under **Reports & Export**:
1. **Complete Assessment Dataset**: `LOSI_Jordan_2026_Complete_Dataset.xlsx` (1,500 rows, each indicator evaluated with evidence URL and comments).
2. **Municipality Summary**: `LOSI_Jordan_2026_Municipality_Summary.xlsx` (Rankings, 6 domain percentages, and overall scores).
3. **Evaluator Progress**: `LOSI_Jordan_2026_Evaluator_Progress.xlsx` (Assessor completion rates and submission dates).
4. **Indicator Analysis**: `LOSI_Jordan_2026_Indicator_Analysis.xlsx` (National compliance percentage for each of the 100 indicators).
5. **Full System Backup**: `LOSI_Jordan_2026_Backup.json` (Complete database snapshot).

---

## 👨‍💻 Project Structure

```
losi-jordan-2026/
├── data/                       # Extracted source JSON data
│   ├── questions.json          # 100 indicators with scoring guides
│   ├── municipalities.json     # 15 entities with websites and 2022 cohort
│   └── assessors.json          # 12 evaluators with review status flags
├── server/                     # Backend API & Database
│   ├── db.js                   # Node 24 native SQLite persistent layer
│   ├── index.js                # Express REST API & static server
│   ├── scoring.js              # LOSI binary scoring engine
│   ├── export.js               # SheetJS Excel & JSON export generators
│   └── seed.js                 # Database initializer & demo case seeder
├── src/                        # Modern React 19 Frontend
│   ├── components/layout/      # Top Navbar & Deep Navy Sidebar
│   ├── context/                # AuthContext & LanguageContext (Bilingual RTL/LTR)
│   ├── pages/                  # All 11 dedicated platform views
│   │   ├── Dashboard.tsx       # Executive KPIs & Category charts
│   │   ├── Municipalities.tsx  # 15 entities management & assignments
│   │   ├── Questions.tsx       # 100 questions management & freeze badge
│   │   ├── Evaluators.tsx      # 12 assessors & missing email review flags
│   │   ├── Assignments.tsx     # Workload matrix & evaluator assignment
│   │   ├── EvaluatorPortal.tsx # "My Assigned Municipalities" workspace
│   │   ├── AssessmentForm.tsx  # Core Assessment UX with autosave & URLs
│   │   ├── Reviews.tsx         # Multi-evaluator consensus & conflict review
│   │   ├── Results.tsx         # National rankings & 6 domain analysis
│   │   ├── MunicipalityReport.tsx # Dedicated printable/PDF report page
│   │   ├── ReportsExport.tsx   # All 5 Excel export formats
│   │   └── Settings.tsx        # Cycle settings, audit trail & data reset
│   ├── types/                  # TypeScript interface definitions
│   └── index.css               # Tailwind CSS & print styles
├── supabase/                   # Supabase PostgreSQL schema & RLS policies
│   └── migrations/20260101000000_losi_schema.sql
└── tests/                      # Automated verification test suite
    └── verify_platform.js      # 8-point end-to-end verification
```
