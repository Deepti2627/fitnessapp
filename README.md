# FitTrack

A fitness web app for workouts, nutrition, progress tracking and challenges. It runs entirely in the browser: no backend, no accounts, no API keys and no external AI services. All data is stored in the browser's `localStorage`.

## Features

- **Dashboard**: activity rings (move, exercise, steps), steps / calories / workout time / water, weekly activity chart, streak, daily goals, today's recommended workout, recent workouts and challenge progress.
- **Workouts**: curated library with search and filters, workout details, a standalone rest timer, and a guided **workout player** with start/pause, set logging (reps and weight), automatic rest timers, previous/next navigation, progress tracking and early completion.
- **Smart generator**: a rule-based engine that builds weekly plans or a one-off workout from goal, level, equipment, duration, training days and target muscles.
- **Exercise library**: 63 exercises across chest, back, shoulders, biceps, triceps, legs, abs, full body and cardio, with instructions, tips, sets/reps and calorie estimates.
- **Nutrition**: food diary by meal with a local food database (Indian staples included), editable quantities, macro tracking, a macro breakdown chart, a 7-day intake chart and a water tracker.
- **Progress**: weight log and trend, BMI calculator, body measurements, calories burned, workout frequency, active minutes, steps, workout history and personal records, over 7D / 30D / 90D / 1Y or a custom date range.
- **Challenges**: daily and weekly challenges, XP, levels, streaks and achievement badges.
- **Coach**: a keyword-matching fitness assistant backed by a local knowledge base. It is clearly labelled as rule-based and not medical advice.
- **Phone app and step counter**: installable on Android (home-screen icon, full screen, works offline) and counts steps with the phone's motion sensor while the app is open.
- **Profile and settings**: onboarding flow, editable profile, adjustable daily goals, timer sounds, reduced motion, JSON backup export/import, reset to demo data, and delete all data.

## Getting started

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # start the dev server
npm test           # run unit tests
npm run build      # type-check and build for production
npm run preview    # serve the production build
```

On first launch, choose **Get started** to create a profile, or **Explore with demo data** to load 90 days of sample history.

## Install on an Android phone

The app is deployed to GitHub Pages by the workflow in `.github/workflows/deploy.yml` on every push to `main`. One-time setup: in the GitHub repository open **Settings → Pages** and set **Source** to **GitHub Actions**.

Then open `https://<user>.github.io/<repo>/` in Chrome on the phone and tap **Install** (or Chrome menu → **Install app**). Installing and step counting need https, so use the Pages link rather than a local network address.

To count steps, open **Log steps** on the dashboard or **Settings → Phone app & steps** and tap **Start**. Android pauses the motion sensor when the screen is off or another app is in front, so steps are counted only while FitTrack is open; turn on **Keep screen on while counting** for walks. Steps taken with the app closed can still be added by hand.

## Tech stack

React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, React Router, Zustand (persisted to localStorage), Recharts and Lucide icons.

## Project structure

```
src/
  components/   shared UI (buttons, cards, modals, rings, layout, charts)
  data/         local JSON databases (exercises, foods), workout library, coach knowledge base
  features/     page-specific components and logic (player, nutrition, progress, workouts, profile)
  hooks/        custom hooks (derived stats, timers, sound, today's date)
  lib/          business logic: generator, coach engine, gamification, stats, fitness maths, demo data
  pages/        route components
  store/        Zustand store with persistence
  types/        shared TypeScript types
```

Business logic in `src/lib` and `src/features/player` is framework-free and covered by unit tests (`*.test.ts`).

## Notes

- Nutritional values and calorie estimates are approximate.
- Web apps cannot read the phone's built-in step history (Health Connect), so the counter only sees steps taken while FitTrack is open.
- Exercise tiles are rendered locally with icons; no third-party images are bundled.
- FitTrack provides general fitness information and is not a substitute for professional medical advice.
