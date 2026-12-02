# OpenSeat

**See which rooms at Ashesi University are free right now.**

The week before exams, finding an empty study room or lab is guesswork, and people walk the whole building only to find every room taken. OpenSeat shows every space on campus, its status right now, and how long it stays free.

Built for the GDG Ashesi hackathon.

## How it works

Each space's status comes from two sources:

1. **The timetable.** If a class is scheduled in a room, it shows as *In use* until the class ends. When the room is free, the app shows how long: *Free until 13:30 · Data Structures next*.
2. **Students.** Tap **I'm here** when you sit down. Your seat stays counted for 90 minutes, or until you tap **I'm leaving**. Anyone can tap **It's full**, which marks the room full for 30 minutes.

Rooms are sorted so the most useful ones come first: free, then free briefly, then full, then in use.

## Features

- Filters by building: Todd & Ruth Warren Library, Nutor Hall, King Engineering Building, Radichel Hall, The Garage and Norton Motulsky Hall
- Filters by space type (study room, lab, classroom, hall), plus search by features such as *whiteboard* or *PCs*
- **Free only** toggle
- **Plan ahead** preview: pick a day and time to see what will be free later
- Live updates across open tabs, and auto-refresh every 30 seconds
- Ashesi maroon theme, mobile-first, no frameworks

## Run it

There is no build step. It's a static site and needs any local server, because it uses ES modules:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. It deploys as-is to GitHub Pages or Firebase Hosting.

## Project structure

```
index.html        page shell
css/styles.css    Ashesi theme
js/data.js        buildings, rooms, timetable
js/app.js         status engine, filters, check-ins
```

## Notes and next steps

- Building names are real Ashesi buildings. **Room labels and timetable entries are demo data.** Replace `js/data.js` with the Registrar's timetable export.
- Check-ins are currently stored in the browser (`localStorage`). For campus-wide sync, swap `readStore` and `writeStore` in `app.js` for Firestore. That's about 20 lines.
- Possible additions: QR codes on room doors for one-tap check-in, sign-in with Ashesi Google accounts, and room booking for group study.
