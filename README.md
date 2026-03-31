# AI-Powered Autonomous Queue Management System

A state-of-the-art major project focusing on real-time crowd density analysis, autonomous batch ticketing using Delta Tracking algorithms, and intelligent load-balanced routing across multiple service counters.

## 🚀 Key Features
- **Autonomous Delta Tracking**: Automatically detects new entries and generates tickets without manual button presses.
- **Intelligent Load Balancing**: Dynamically assigns tickets to counters with the shortest physical queue length.
- **Physical Database Partitioning**: Every counter has its own dedicated database table for extreme data isolation (`Counter1Ticket`, `Counter2Ticket`, `Counter3Ticket`).
- **Real-Time Dashboards**: Monitors live crowd density (Easy, Medium, Hard, Critical) and provides algorithmic decision logic transparency.
- **Voice Announcements & QR Codes**: Native browser speech synthesis for calling numbers and QR codes for digital ticket saving.

## 🛠 Tech Stack
- **Frontend**: React.js + Vite + Tailwind CSS v4
- **Backend**: Django 5.2+ + Django REST Framework
- **AI Engine**: `face-api.js` (TensorFlow.js)
- **Database**: Partitioned SQLite3

---

## 📋 Prerequisites
- **Python** 3.10+
- **Node.js** 18+
- **Git**

---

## ⚡ Quick Start

### 1. Clone the repository
```bash
git clone https://github.com/zubairking178/queue-management.git
cd queue-management
```

### 2. Backend Setup
```bash
cd backend

# Create and activate virtual environment
python -m venv venv

# On Windows:
venv\Scripts\activate

# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Apply database migrations
python manage.py makemigrations api
python manage.py migrate

# Create default superuser (admin / admin123)
python create_superuser.py

# Start the backend server
python manage.py runserver
```

> **Backend runs at:** `http://localhost:8000`

### 3. Frontend Setup
Open a **new terminal** and run:
```bash
cd frontend
npm install
npm run dev
```

> **Frontend runs at:** `http://localhost:5173` or `http://localhost:5174`

### 4. Configure Environment Variables
```bash
# From the project root, copy the example file
cp .env.example .env   # macOS/Linux
copy .env.example .env  # Windows
```
Then edit `.env` with your email/SMS credentials (optional — app works without them for local use).

---

## 🌐 Application URLs

| Node | URL |
|------|-----|
| 🖥️ Kiosk Terminal | `http://localhost:5174/kiosk` |
| 👨‍💼 Staff Counter 1 | `http://localhost:5174/counter/1` |
| 👨‍💼 Staff Counter 2 | `http://localhost:5174/counter/2` |
| 👨‍💼 Staff Counter 3 | `http://localhost:5174/counter/3` |
| 📺 Public Display | `http://localhost:5174/display` |
| 📊 Admin Analytics | `http://localhost:5174/admin-dashboard` |
| 🔧 Django Admin | `http://localhost:8000/admin` |

> Default admin credentials: **username:** `admin` / **password:** `admin123`

---

## 📝 Notes
- The `yolov8n.pt` model file is **not included** in the repository due to its size (~6.5 MB). You can download it from [Ultralytics](https://github.com/ultralytics/assets/releases) and place it in the `backend/` folder if you need YOLO-based detection features.
- The `.env` file is **not committed** for security. Use `.env.example` as a template.
- SQLite database files (`*.sqlite3`) are excluded from git. Migrations will recreate the schema on first run.

---

*Developed for Major Project submission.*
