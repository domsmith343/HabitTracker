# GridStreak v2: Hardcore Habit Tracker

**GridStreak v2** is a hyper-minimalist, GitHub-style habit tracker built to forge raw discipline. There are no streak freezes, no free passes, and no hand-holding. If you fail, you are forced to own it via the mandatory excuse log.

![GridStreak App Layout](src/assets/hero.png)

## ⚡ Core Features

- **GitHub-Style Heatmap**: A 371-day (53 weeks) grid serving as the dashboard. Cells scale in brightness and opacity based on your daily completion ratio. Reaching 100% triggers a celebration burst and a glowing intensity cell.
- **Hardcore Mode (Reality Check)**: Any closed days (passing the 3:00 AM local time boundary) with 0 completions lock the app. You must document excuses for each missed block before continuing. Gaps longer than 7 days collapse into single ranges to keep accountability simple.
- **Frozen History**: Past days are read-only to prevent retrospective editing of your record.
- **Multi-Habit Management**: Create daily habits, drag/order them, and rename labels without corrupting completion logs. Archiving habits halts future tracking while preserving frozen historic logs.
- **Responsive Layout**: Renders a wide grid on desktop and splits the year into three scroll-snap panels on mobile.
- **Data Durability**: Requests persistent storage permission (`navigator.storage.persist()`) on first habit creation. Export and import local JSON backups at any time.

---

## 🛠️ Technology Stack

- **Framework**: [React 19](https://react.dev/) + [Vite 8](https://vite.dev/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) (using Vite plugin `@tailwindcss/vite`)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Animations**: [Canvas Confetti](https://github.com/catdad/canvas-confetti) for completion bursts + custom CSS keyframe transitions.

---

## 🚀 Getting Started

### 1. Installation
Clone the repository and install the dependencies:
```bash
npm install
```

### 2. Run the Development Server
Launch the local server:
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 3. Build for Production
Bundle the optimized assets for production:
```bash
npm run build
```

### 4. Running Unit Tests
Execute the unit test suite covering date offsets, activity logic, and excuse grouping/collapsing:
```bash
npm test
```
*(Runs the native Node.js test runner against `src/utils/storage.test.js`)*

---

## 💾 Data Schema (v1)

All data is saved locally in the browser under a single `localStorage` key using the following structure:

```json
{
  "schemaVersion": 1,
  "settings": {
    "brandColor": "#14b8a6",
    "lastBackupAt": "2026-06-10"
  },
  "habits": [
    {
      "id": "hab_x7f2",
      "name": "Workout",
      "createdAt": "2026-06-10",
      "archivedAt": null,
      "sortOrder": 0
    }
  ],
  "dayLogs": {
    "2026-06-10": {
      "completedHabitIds": ["hab_x7f2"]
    }
  },
  "excuses": [
    {
      "dateStart": "2026-06-07",
      "dateEnd": "2026-06-07",
      "reason": "Travel",
      "note": "Vegas trip",
      "loggedAt": "2026-06-08"
    }
  ]
}
```

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).
