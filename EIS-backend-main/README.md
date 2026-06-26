# EIS Backend API

Emergency Intelligence System — Backend Service with **Express.js**, **SQL Server 2022**, and local file storage.

---

## 🗄️ SQL Server Setup (Run First)

### 1. Open SQL Server Management Studio (SSMS)

### 2. Create the database
```sql
CREATE DATABASE EIS_DB;
```

### 3. Enable TCP/IP (if needed)
- Open **SQL Server Configuration Manager**
- Go to: **SQL Server Network Configuration → Protocols for MSSQLSERVER**
- Enable **TCP/IP**
- Set port to **1433** (under IP All → TCP Port)
- Restart the SQL Server service

### 4. Enable SQL Authentication (for `sa` account)
- In SSMS → Right-click server → **Properties → Security**
- Set **SQL Server and Windows Authentication mode**
- Right-click `sa` → **Properties** → Enable login, set password
- Restart SQL Server service

### 5. Configure `.env`
```env
PORT=4000

DB_AUTH_TYPE=sql
DB_SERVER=localhost
DB_PORT=1433
DB_NAME=EIS_DB
DB_USER=sa
DB_PASSWORD=YOUR_STRONG_PASSWORD_HERE

DB_ENCRYPT=false
DB_TRUST_SERVER_CERTIFICATE=true

JWT_SECRET=your-very-strong-random-secret-key-change-this
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
UPLOAD_DIR=uploads
```

### 6. Install and migrate
```bash
npm install
npm run migrate:sqlserver
```

Expected output:
```
✅ Connected to SQL Server
✅ Applied: 001_create_tables.sql
✅ Done — 1 migration(s) applied.
```

### 7. Start the server
```bash
npm run dev
```

### 8. Health check
```
GET http://localhost:4000/health
→ { "status": "ok", "timestamp": "..." }
```

---

## Windows Authentication (Alternative)

If you prefer Windows Authentication instead of SQL credentials:
```env
DB_AUTH_TYPE=windows
# DB_USER and DB_PASSWORD are not needed
```

---

## 🚀 Quick Start (Summary)

```bash
npm install
npm run migrate:sqlserver
npm run dev
```

---

## API Endpoints

### Authentication
- `POST /auth/register` — Register web admin/dispatcher
- `POST /auth/login` — Login with phone + password
- `POST /password/forgot` — Request password reset
- `POST /password/reset` — Reset password with token

### Mobile App — Registration (4-Step Flow)
- `POST /mobile/register/step1` — Basic info (name, phone, password)
- `POST /mobile/register/step2` — Upload selfie (multipart)
- `POST /mobile/register/step3` — Medical info (dob, gender, emergency contact, vehicle)
- `POST /mobile/register/step4` — Enable GPS sharing
- `GET  /mobile/register/status` — Check registration status

### Mobile App — Reports & Help
- `POST /mobile/report/incident` — Report accident/incident
- `POST /mobile/report/help` — Request emergency assistance
- `GET  /mobile/report/my-reports` — Get user's reports

### Emergency Alerts
- `POST /api/emergency-alerts` — Create emergency alert (Android app)
- `GET  /api/emergency-alerts` — List alerts (Web Dashboard)
- `PUT  /api/emergency-alerts/:id/status` — Update alert status
- `POST /api/ai/driver-identification` — Identify registered driver from in-car face image
- `POST /api/ai/accident-detections` — Ingest AI accident video and link matched driver when possible

### User Profile
- `GET  /users/me` — Get profile
- `PUT  /users/me` — Update profile

### Admin
- `GET  /admin/reports` — List pending reports
- `GET  /admin/reports/:reportId` — Report detail
- `POST /admin/dispatch` — Dispatch to agencies
- `POST /admin/reports/approve` — Approve report
- `POST /admin/reports/reject` — Reject report

---

## Database Schema

| Table | Purpose |
|---|---|
| `users` | User profiles with medical, vehicle, registration data |
| `reports` | Incident reports from mobile app or AI |
| `dispatches` | Agency dispatch records |
| `known_persons` | Face recognition database |
| `emergency_alerts` | Real-time emergency alerts from Android app |
| `driver_face_profiles` | Registered driver face embeddings linked to users |
| `driver_sessions` | Latest active identified driver sessions by camera/vehicle |
| `driver_identification_events` | Audit trail for matched, low confidence, and unknown face events |

## Driver Face Identification

1. Install the face module dependencies:

```powershell
cd C:\Users\HP\Desktop\Face_Matching_AI_Module-main\Face_Matching_AI_Module-main
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python scripts\check_environment.py
```

2. Configure backend `.env`:

```env
AI_INGEST_API_KEY=change-this-secret-key
FACE_MATCH_THRESHOLD=0.60
PYTHON_BIN=C:\Users\HP\Desktop\Face_Matching_AI_Module-main\Face_Matching_AI_Module-main\venv\Scripts\python.exe
FACE_MODULE_PATH=C:\Users\HP\Desktop\Face_Matching_AI_Module-main\Face_Matching_AI_Module-main
PUBLIC_BACKEND_URL=http://YOUR_BACKEND_IP:4000
```

3. Apply database migrations:

```powershell
cd C:\Users\HP\Desktop\HAK2\EIS-backend-main
npm run migrate:sqlserver
```

4. Start backend:

```powershell
npm start
```

### Register a Driver Face

Use the Android registration flow. After account creation, the app sends the face
photo to:

```text
POST /mobile/register/face-photo
```

The backend validates one clear face, generates an InsightFace embedding, stores
it in `driver_face_profiles`, and marks the user as `face_verified`.

### Identify Driver From AI Laptop

Use a backend URL reachable from the AI laptop. Do not use `localhost` unless the
AI model runs on the same machine.

```powershell
cd C:\Users\HP\Desktop\HAK2\ai-client
python send_driver_identification.py `
  --image driver_face.jpg `
  --api-url http://YOUR_BACKEND_IP:4000/api/ai/driver-identification `
  --api-key change-this-secret-key `
  --camera-id CAR-CAM-001 `
  --vehicle-plate 12-34567
```

If matched, the backend creates an `ACTIVE` row in `driver_sessions`.
If unknown or low confidence, it logs an event but does not expose medical data.

### Send Accident Detection And Link Driver

```powershell
cd C:\Users\HP\Desktop\HAK2\ai-client
python send_detection_example.py `
  --video dummy.mp4 `
  --api-url http://YOUR_BACKEND_IP:4000/api/ai/accident-detections `
  --api-key change-this-secret-key `
  --camera-id CAR-CAM-001 `
  --location "Amman road camera" `
  --severity HIGH `
  --confidence 0.91 `
  --vehicle-plate 12-34567
```

Driver linking priority:

1. Match by plate number.
2. Match latest `ACTIVE` driver session by `cameraId`.
3. Match latest `ACTIVE` driver session by vehicle plate.

When matched, the report stores `matched_driver_id`, `driver_session_id`,
`driver_identified_by`, `driver_match_confidence`, and `requester_snapshot`.
Medical data is included only when consent is accepted.

### Network Checklist

- Find backend IP on Windows: `ipconfig` then use the IPv4 address.
- Test from AI laptop: `http://YOUR_BACKEND_IP:4000/health`.
- Allow Node.js through Windows Firewall if the AI laptop cannot connect.
- If not on the same network, run `ngrok http 4000` and use the ngrok HTTPS URL.

---

## Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Server port (default 4000) |
| `DB_AUTH_TYPE` | `sql` or `windows` |
| `DB_SERVER` | SQL Server hostname |
| `DB_PORT` | SQL Server port (default 1433) |
| `DB_NAME` | Database name |
| `DB_USER` | SQL Server username |
| `DB_PASSWORD` | SQL Server password |
| `DB_ENCRYPT` | `true` for Azure SQL, `false` for local |
| `DB_TRUST_SERVER_CERTIFICATE` | `true` for local dev |
| `JWT_SECRET` | JWT signing secret |
| `CORS_ORIGINS` | Comma-separated allowed origins |
| `UPLOAD_DIR` | Directory for uploaded files (default: `uploads/`) |

---

## Authentication

All protected endpoints require:
```
Authorization: Bearer <JWT_TOKEN>
```

---

## File Storage

Uploaded files are stored locally in the `uploads/` directory and served at `/uploads/<path>`.

---

## Testing the Full Flow

1. Run migration: `npm run migrate:sqlserver`
2. Start server: `npm run dev`
3. Register from Android app → `POST /mobile/register/step1`
4. Verify row in SSMS: `SELECT * FROM EIS_DB.dbo.users`
5. Press emergency button → `POST /api/emergency-alerts`
6. Verify row: `SELECT * FROM EIS_DB.dbo.emergency_alerts`
7. Open Web Dashboard → alerts should appear in real time

---

## API Documentation

Swagger UI available at: `http://localhost:4000/api-docs`

## Development

```bash
npm run dev          # Start with nodemon (auto-reload)
npm run start        # Start without nodemon
npm run migrate:sqlserver  # Run SQL Server migrations
```
