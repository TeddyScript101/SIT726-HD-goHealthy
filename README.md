# GoHealthy — SIT726 Task 8.2HD High-Fidelity Prototype

GoHealthy is a comprehensive, full-stack health and wellness mobile application designed to provide users with a "High-Fidelity" ecosystem for tracking their physical and mental wellbeing. Built with a modern tech stack (MERN), it features real-time data synchronization, IoT device simulations, and intelligent health coaching.

## 📱 Project Structure

```
GoHealthy/
├── backend/          Node.js + Express + MongoDB (REST API)
└── frontend/         React Native (Expo) mobile app
```

---

## ✨ Core Features

### 🏡 Intelligent Dashboard (Home)
- **Daily Progress Glance**: Unified view of calories, water, steps, and mood.
- **Weekly Summary**: Dynamic visualization of health trends using **SVG-based Line Charts** for weight tracking.
- **Smart Insights**: AI-generated health tips and motivational quotes tailored to your daily activity.
- **Health Detail**: Dive deep into historical body metrics with an interactive **Calendar View**.

### 🍏 Nutrition & Macros
- **Smart Logging**: Track Breakfast, Lunch, Dinner, and Snacks with a searchable food database.
- **Dynamic Goals**: Calorie targets automatically recalculate using the **Mifflin-St Jeor formula** whenever your weight changes.
- **Macro Breakdown**: Real-time tracking of Carbs, Protein, and Fat.

### ⚖️ Smart Weight & Body Metrics (New!)
- **Device Integration**: Simulated Bluetooth connection to "Smart Scale X1".
- **Advanced Metrics**: Automatically records Weight, BMI, Muscle Mass, Body Fat, Body Water, Bone Mass, Visceral Fat, and Metabolic Age.
- **Automated Profile Sync**: Changes in weight immediately update your user profile and nutritional targets.

### 💧 Hydration Hub
- **Animated Bottle View**: A high-fidelity SVG water bottle that fills in real-time as you log intake.
- **Smart Bottle Simulation**: Connected Bluetooth bottle sends automatic "sip" events every 20 seconds.
- **Quick Logging**: Pre-set amounts and custom modal for precise hydration tracking.

### 🏋️ Interactive Workouts
- **Guided Sessions**: Start workouts with a focus-mode timer and real-time exercise queue.
- **Category Customization**: Choose from Cardio, Arm, Leg, Chest, Back, or Core to build your preferred routine.
- **Session History**: "Today's Record" automatically clears and updates as you finish sets.

### 🧘 Wellness & Mindfulness
- **Mood Tracking**: Log your daily emotional state with color-coded emojis and diary journaling.
- **Guided Mindfulness**: Interactive timers for techniques like the "4-7-8 Breathing" and "Body Scan".
- **Daily Reflection**: Private diary entries to track mental health progress alongside physical stats.

---

## 🛠 Tech Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React Native, Expo, React Navigation, react-native-svg, Axios |
| **Backend** | Node.js, Express.js, JWT Authentication |
| **Database** | MongoDB, Mongoose ODM |
| **Styling** | Modern UI/UX with custom themes and glassmorphism elements |

---

## 🚀 Getting Started

### 1. Backend Setup
```bash
cd backend
npm install
# Ensure MongoDB is running locally
npm run dev
```
*Runs on: `http://localhost:5000`*

### 2. Frontend Setup
```bash
cd frontend
npm install
npx expo start --clear --localhost --ios
# or --android / --web
```
*Note: Update `src/utils/api.js` `BASE_URL` to your machine's local IP (e.g. `http://192.168.1.x:5000/api`) when testing on a physical mobile device.*

---

## 🛣 API Reference (Key Endpoints)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/auth/register` | User onboarding & JWT issuance |
| `GET` | `/api/auth/profile` | Real-time profile state sync |
| `POST` | `/api/body-metrics/log` | Log Smart Scale data & trigger goal recalculation |
| `GET` | `/api/summary` | Aggregated health data for dashboard charts |
| `DELETE` | `/api/data/clear-all` | Full system reset (Logs + Profile Metrics) |
| `POST` | `/api/workout/save` | Finalize workout session and save exercises |

---

## 🏆 Development Highlights
- **IoT Simulation**: Realistic Bluetooth handshake and data stream simulation for Smart Bottles and Scales.
- **Data Persistence**: Robust MongoDB schemas with relational links between Users and health logs.
- **Responsive Design**: Tailored for iOS and Android with safe-area handling and premium animations.

---
© 2026 GoHealthy Team | SIT726 Task 8.2HD
