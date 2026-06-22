# CPU Scheduling Simulator (React Native)

This project is a React Native CPU scheduling simulator with the following algorithms:

- First Come First Serve (FCFS)
- Shortest Job First (SJF)
- Priority Scheduling
- Round Robin (RR)

## Files

- `App.js` — main React Native app and scheduling logic
- `package.json` — dependencies and startup scripts
- `babel.config.js` — Expo Babel preset configuration
- `app.json` — Expo app configuration
- `.gitignore` — ignored files for node and Expo

## Setup

1. Open the project folder `CPU` in your editor.
2. Install dependencies:

```bash
npm install
```

If you do not have Expo CLI installed globally, you can use `npx`.

## Running the App

### Start Expo:

```bash
npm start
```

This opens the Expo developer tools.

### Run on Android:

```bash
npm run android
```

### Run on iOS:

```bash
npm run ios
```

### Run on Web:

```bash
npm run web
```

## How to Use

1. Add or remove processes.
2. Enter process ID, arrival time, burst time, and priority.
3. Choose an algorithm.
4. For Round Robin, set the time quantum.
5. Tap `Simulate`.

The app shows:

- Completion time
- Turnaround time
- Waiting time
- Average turnaround time
- Average waiting time
- A Gantt chart timeline
