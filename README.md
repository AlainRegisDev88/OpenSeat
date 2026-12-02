# OpenSeat

**See which rooms at Ashesi University are free right now.**

The week before exams, finding an empty study room or lab is guesswork. People walk a whole building only to find every room taken. OpenSeat shows every study space on campus, whether it's usable right now, and how long it stays free.

Built for the GDG Ashesi hackathon.

## How status is decided

Each space is checked in this order:

1. **Building hours.** For example, the Todd & Ruth Warren Library is open until **midnight on weekdays** and until **22:00 on weekends**. Academic buildings close on Sunday, and labs keep daytime hours.
2. **Lighting.** Rooms with no lights count as unusable after sunset (about 18:15 in Berekuso).
3. **Timetable.** A room shows *In class* while a class is scheduled in it.
4. **Students.** **I'm here** holds a seat for 90 minutes. **It's full** marks the room full for 30 minutes.

Free rooms show how long they stay free and why that time ends: *"Free until 13:30 (1h 30m) · then Data Structures"*.

## Features

- Covers real Ashesi buildings: Todd & Ruth Warren Library, Nutor Hall, King Engineering Building, Radichel Hall, The Garage and Norton Motulsky Hall
- Filters for **group or individual** study, **lighting** (bright, dim or no lights) and space type, plus search
- Shows opening hours for each building
- **Plan ahead:** preview any day and time
- Live updates through a Firestore database, with a local fallback

## Run it

You need Node.js 18 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # status engine tests
npm run build      # production build in dist/
```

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
  data/rooms.ts       rooms, attributes and timetable
  lib/status.ts       status engine (hours, lighting, classes, check-ins)
  store/              database: Firestore or local fallback
  main.ts             UI
```

> Building names are real. **Room labels and the timetable are demo data**, to be replaced with the Registrar's export.
