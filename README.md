# Düldül | Walkway Violation Logs

**Progressive web application for industrial walkway non-compliance reporting**  
METU Electrical and Electronics Engineering — Senior Design Project, 2024–2025

<table><tr><td><img src="media/original-layout-mobile.png" width="310" alt="Mobile Home view"></td><td><img src="media/original-layout-history.png" width="310" alt="Date-grouped violation history"></td></tr><tr><td align="center">Home — recent violation cards</td><td align="center">History — records grouped by date</td></tr></table>

The mobile-first interface displays violation cards in a scrollable feed, with a purple toolbar, side navigation and a fixed footer. The screenshots show the running application with its four included sample records.

## The purpose of the application

A safety-monitoring system becomes more useful when its detection results can be accessed without watching the raw camera stream. For the Düldül project, the web application was designed to give staff a compact view of recorded walkway violations: when a violation occurred, how long it lasted, and whether it was a recent event or part of the longer-term history.

A browser-based progressive web application (PWA) provides a common interface across mobile and desktop platforms. The application uses HTML, CSS and JavaScript with Firebase Realtime Database for live event updates. A self-contained sample-data mode makes the interface available without cloud credentials or a build step.

## Application behavior

### Home

Home displays the time, date and duration of each violation, ordered newest first. In live mode, events remain in the recent view for two hours and are retained in History. In sample-data mode, the four included records remain in Home for two hours after opening the application, allowing the interface to be explored independently of event dates.

### History of Logs

The navigation menu opens a second page that groups entries by date. Within each date, the most recent entries appear first, and historical records do not expire simply because they have disappeared from Home. This separation is important: an operator monitoring current conditions should not be overwhelmed by old events, while a later investigation still needs access to previous reports.

### About Us

The About Us page introduces the project and the Düldül team. The footer provides access to project and support information.

## Architecture

```mermaid
flowchart LR
    A[Monitoring event producer] --> B[Firebase Realtime Database]
    B --> C[Database value listener]
    D[Included sample logs] --> E[Event normalization and ordering]
    C --> E
    E --> F[Home]
    E --> G[History of Logs]
    H[Web App Manifest] --> I[Standalone PWA shell]
    J[Service Worker] --> I
    I --> F
    I --> G
```

The event-source layer delivers structured violation records. The presentation layer normalizes timestamps and durations, sorts entries and renders event cards. Both the local sample source and the Firebase data source feed the same rendering logic, keeping the interface independent of the hosting configuration.

The Firebase interface reads the `violations` node of Realtime Database. Records contain a temporary track identifier (`person_id`), a numeric `violation_duration`, an ISO-formatted `timestamp` and an optional image reference. The frontend displays the timestamp and duration.

An illustrative database record is:

```json
{
  "violations": {
    "event_001": {
      "person_id": 4,
      "violation_duration": 7.78,
      "timestamp": "2025-05-08T12:15:00Z"
    }
  }
}
```

A configured deployment uses one Realtime Database `value` listener and rerenders the current log view when records change. Navigation does not register duplicate listeners. Invalid timestamps are ignored and missing durations are displayed as unavailable. Text nodes render database values without injecting untrusted HTML. Event updates are database-driven while the application is open.

## Responsive layout and PWA shell

The layout uses ordinary CSS rather than a frontend framework. The fixed toolbar and footer stay in place while the main log list scrolls. A sliding sidebar switches between views without loading a new HTML page. The small set of UI elements makes the application suitable for a mobile screen where the user primarily needs to inspect events rather than manage a complex dashboard.

The manifest specifies the application name, theme color, standalone display mode, start URL and icons. The app icons are derived from the logo in the project report. A service worker is designed to cache the static application shell using scope-relative paths, so the same files can be served at a Firebase Hosting domain or a GitHub Pages repository path. Dynamic database responses are not cached by this service worker. HTTPS or localhost is required for service worker use; directly opening a file is sufficient for viewing the log interface but does not install a PWA.

## Run the application

No Firebase credentials, Node.js or build step are needed to view the sample records. Open `docs/index.html` in a browser and use the menu to switch between views.

To serve it locally, run from the repository directory:

```bash
python -m http.server 8000 --directory docs
```

Visit `http://localhost:8000`. For GitHub Pages, choose the main branch and `/docs` as the publication directory. The published page can use the included sample records without an active Firebase account.

## Configure a new Firebase deployment (optional)

The local sample source is selected by default (`window.DULDUL_FIREBASE_CONFIG = null` in `docs/firebase-config.js`). To enable live records, configure a Firebase project with a Web App SDK configuration, Realtime Database and email/password authentication. Replace the null value with the public Web SDK config (not a service-account key). Configure authorized domains and create an authorized viewer account. The separate `login.html` is used in Firebase mode.

The included example database rules deny public reads and client writes, and require a `viewer` custom claim for reads of `violations`. Assign that claim to authorized users with a trusted Admin SDK environment. The backend producer should write events using an appropriately authorized service account. Never place service account keys, camera credentials or personal incident images in this repository. A new Firebase deployment must be configured and tested in its own account before operational use.

## Repository map

| File | Purpose |
| --- | --- |
| `docs/index.html` | Page structure and visual design |
| `docs/app.js` | Navigation, log formatting, history, recent-event logic and optional RTDB listener |
| `docs/firebase-config.js` | Public SDK configuration switch; defaults to sample records |
| `docs/login.html` | Optional authentication page for a newly configured deployment |
| `docs/manifest.json`, `icon-*.png` | PWA metadata and project icons |
| `docs/service-worker.js` | Scope-relative application-shell caching |
| `firebase.json`, `database.rules.json` | Hosting configuration and restricted database rules example |
| `media/` | Application screenshots |
| `tests/test_browser.py` | Browser regression checks of the real markup and scripts |

## Verification

The Chromium browser regression test checks all four sample cards, newest-first order, Home/History/About navigation, date grouping, mobile and desktop layouts, and normalization of Firebase-format records, including zero durations and invalid timestamps. The screenshots show the interface rendered in Chromium. The browser test covers the frontend with local data; live deployment requires the Firebase configuration above, and PWA installation requires an HTTPS or localhost origin.

To reproduce the browser check with Python and Playwright:

```bash
python -m pip install playwright
python -m playwright install chromium
python tests/test_browser.py
```

## Project context

Düldül was a METU Electrical and Electronics Engineering senior design team project (2024–2025). This repository presents the mobile-first event-log application, its database interface and PWA components.
