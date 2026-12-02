# OpenSeat

**See which rooms at Ashesi University are free right now.**

The week before exams, finding an empty study room or lab is guesswork. People walk a whole building only to find every room taken. OpenSeat shows every study space on campus, whether it's usable right now, and how long it stays free.

Built for the GDG Ashesi hackathon.

## How status is decided

Opening hours come from the **ASC Academic Committee's Revision and Final Exams Classroom Schedule** for the 2025/2026 Spring semester. That covers 25 spaces across Nutor, Apt, Jackson, Databank and Norton Motulsky Halls, plus Greene Lounge, the Fab Lab, the engineering and science labs, and Warren Library.

- **Overnight hours are handled.** For example, Nutor Hall 100 is open 7:00 AM–5:00 AM, so at 3 AM on Tuesday it still shows as open.
- Days the sheet marks **Closed** mean the room is reserved for exams. They show as **Exam venue**, never as "closed".
- **Group spaces** (Greene Lounge, Norton Motulsky 207A) and **quiet classrooms** (Apt Hall 217, Databank Hall 218) have their own filter.
- **Students:** **I'm here** holds a seat for 90 minutes. **It's full** marks a room full for 30 minutes.
- King Engineering 202 & 204 and the new Multipurpose Lecture Hall are exclusive to Mechatronics Masters classes, so they aren't listed.

## Run it

You need Node.js 18 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # status engine tests
npm run build      # production build in dist/
```

## Deploy to Firebase Hosting

```bash
npm run build
firebase login
firebase use --add            # pick your Firebase project
firebase deploy --only hosting
```

No Firebase CLI? On Windows, download the standalone binary from https://firebase.tools (no npm needed).

## Database (optional)

The app runs without configuration in **local demo mode**, where check-ins sync across tabs on one device. To share check-ins across all devices on campus:

1. Create a Firebase project and enable **Firestore**.
2. Copy `.env.example` to `.env.local` and fill in your web app config.
3. Deploy the rules in `firestore.rules`.

Live data is stored in `rooms/{roomId}` as `{ checkins: number[], fullUntil: number }`.

## Structure

```
src/
  data/buildings.ts   Ashesi buildings and opening hours
  data/rooms.ts       25 spaces with official revision-period hours
  lib/status.ts       status engine (overnight hours, exam days, check-ins)
  store/              database: Firestore or local fallback
  main.ts             UI
```

> Room names and hours follow the official revision schedule. Seat counts and lighting are estimates.
