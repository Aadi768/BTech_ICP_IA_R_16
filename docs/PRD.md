# PRD.md — Browser Overlay Detection Dashboard (Problem Statement 16)

> **Scope note:** This document defines product requirements, user roles, workflows, UI expectations, detection/privacy rules, and acceptance criteria based on **Problem Statement 16**. Technical architecture, database schemas, REST API contracts, and WebSocket event payloads are documented in [SPEC.md](../SPEC.md).

---

## 1. Project Overview & Objectives

### Overview
The **Browser Overlay Detection Dashboard** is an exam-integrity monitoring product designed to detect browser overlay extensions (such as Sider AI, Cluely, Grammarly, and similar floating/injected panels) while a candidate takes an online exam, report those integrity signals in real time, and surface reviewable flags on a live proctor dashboard built to handle **500 concurrent candidates**.

### Objectives
- **Browser internals:** Observe DOM mutations, extension fingerprints, shadow DOM/foreign nodes, and focus/visibility changes inside the exam page.
- **Real-time systems:** Deliver live flags and session status updates to proctors via room-scoped real-time connections with batching and backpressure.
- **Scalability engineering:** Support 500 concurrent candidates using lightweight payloads, live in-memory/cache counters, pub/sub, and minimal database writes.
- **Detection design:** Combine multiple weak signals into reliable, debounced flags while minimizing false positives and honestly documenting detection limits.
- **Dashboard UX:** Provide a calm, high-trust proctor console with a virtualised session grid, live flag feed, candidate drill-down timeline, and reports.
- **Full-stack product:** Deliver role-based authentication, exam/session management, persistence, and integrity reporting.

---

## 2. Problem Definition
Online exams are increasingly undermined by **browser overlay extensions** that float a window or inject UI elements on top of the exam page. A candidate can use them to obtain AI answers or writing assistance without ever leaving the exam tab.

Traditional tab-switch detection misses these extensions entirely because the overlay renders **inside the same page**. Furthermore, a proctoring system cannot rely on a single brittle check, cannot spam the server on every DOM mutation when hundreds of candidates are active simultaneously, and must assist human proctors with clear evidence rather than making automated accusations.

---

## 3. User Roles & Permissions

| Role | Summary of Responsibilities |
|---|---|
| **Candidate** | Logs in, joins an assigned exam, sees the integrity monitoring notice, takes the monitored test, and has the detector run in-page to report integrity metadata. |
| **Proctor** | Monitors the live session grid for assigned exams, receives real-time flags, drills into a candidate's flag timeline and evidence, adds review notes, marks flags reviewed, and exports reports for own exams. |
| **Admin** | Creates and configures exams (window, sensitivity), assigns candidates and proctors, manages the fingerprint list and scoring thresholds, and views/exports integrity reports. |

### Permission Matrix
| Action | Candidate | Proctor | Admin |
|---|---|---|---|
| Take monitored exam | Allowed (assigned) | — | — |
| View live session grid | — | Allowed (assigned exams) | Allowed |
| View a candidate's flag timeline | — | Allowed (assigned exams) | Allowed |
| Mark flag reviewed / add note | — | Allowed (assigned exams) | Allowed |
| Create / configure exam | — | — | Allowed |
| Manage fingerprint list & thresholds | — | — | Allowed |
| Assign candidates / proctors | — | — | Allowed |
| Export integrity report | — | Assigned exams | Allowed |

---

## 4. Functional Requirements

*Priority legend: **P0** = Must Have · **P1** = Should Have · **P2** = Bonus.*

### Must Have (P0)
| ID | Requirement |
|---|---|
| **AUTH-1** | Authentication with roles (`Candidate`, `Proctor`, `Admin`), protected routes, and seeded admin account. |
| **EXAM-1** | Admin creates exams (title, active window, sensitivity) and assigns candidates and proctors. |
| **SESS-1** | Candidate joins an assigned exam, creating a monitored session with a live connection. |
| **DET-1** | Client detector implementing **>= 4 of the 8** layered techniques (must include `MutationObserver`, `z-index`/fixed scan, known-extension fingerprints, and focus/visibility). |
| **DET-2** | Signal batching and throttling on the client (no per-mutation emits). |
| **DET-3** | Server-side scoring of signals into flags with severity (`LOW`, `MED`, `HIGH`) and debouncing. |
| **RT-1** | Real-time push of flags and session status to proctors via WebSocket, scoped to one room per exam. |
| **DASH-1** | Proctor live dashboard: session grid with status colours, live flag feed, and flagged counters. |
| **DASH-2** | Candidate drill-down: flag timeline with evidence, proctor notes, and mark-reviewed workflow. |
| **CAND-1** | Minimal exam-taking UI (a few MCQ/text questions and timer) so the monitor has a realistic host page. |
| **PRIV-1** | Clear in-page notice that monitoring is active; collect only integrity metadata (no keystroke logging, no screen capture). |

### Should Have (P1)
| ID | Requirement |
|---|---|
| **RT-2** | Redis pub/sub adapter so real-time push works across multiple server instances. |
| **HB-1** | Heartbeat / presence: show connected/disconnected (`ONLINE`/`OFFLINE`), tab-focus lost, and reconnection handling. |
| **CFG-1** | Admin-configurable fingerprint list and sensitivity thresholds so new tools can be added without redeploying. |
| **SCALE-1** | Documented optimization and a load test demonstrating many concurrent sessions toward **500**. |
| **REP-1** | Post-exam integrity report per candidate with export (`CSV` / `PDF`). |
| **EXT-1** | Reference test extension (or demo script/instructions) to reproduce an overlay live during the demo. |

### Optional / Bonus (P2)
| ID | Requirement |
|---|---|
| **ANALYTICS-1** | Admin analytics: flags by type, by exam, and false-positive rate tracking. |
| **REPLAY-1** | Session timeline replay (scrub through signals/flags over time). |

---

## 5. User Journeys & Workflows

### Candidate Journey
1. Candidate logs in and opens an assigned exam.
2. Exam page displays a clear **"Integrity monitoring is active"** notice before/on start.
3. Candidate starts the exam; the detector initializes in-page.
4. Candidate answers questions (MCQ/text) within the exam timer.
5. Detector batches integrity signals and sends them periodically (every 2–3s).
6. Candidate finishes and ends the session (or exam window closes); session data feeds the post-exam report.

### Proctor Journey
1. Proctor logs in and opens a live exam console.
2. Watches the virtualised session grid and live counters (`online`, `flagged`, severity breakdown).
3. Sees a candidate's tile turn amber/red and a new flag appear in the live feed within ~1–2 seconds of detection.
4. Clicks the candidate tile to open the drill-down timeline.
5. Reviews the flag evidence, adds a review note (e.g., `"Sider overlay detected 10:17"`), and marks the flag reviewed with a verdict (`SUSPICIOUS` or `CLEARED`).
6. Exports the exam integrity report when complete.

### Signal-to-Flag Pipeline
1. Client detects a suspicious signal.
2. Signal is added to the client batch buffer (not emitted per mutation).
3. Client flushes the batch every 2–3 seconds over WebSocket (or HTTP fallback if WS drops).
4. Server scores signals within a short sliding window and applies per-overlay debouncing.
5. When the score crosses the exam's sensitivity threshold, a `Flag` is raised.
6. Server persists only the raised `Flag` (with triggering signal metadata as evidence) and updates live counters.
7. Server pushes the new flag and updated session/exam status to the exam's proctor room.
8. Proctor UI updates incrementally without a full grid re-render.

### Admin Workflow
1. Admin creates an exam (title, start/end window, sensitivity level `LOW | MEDIUM | HIGH`).
2. Assigns candidates and proctors to the exam.
3. Optionally configures extension fingerprints (including marking legitimate tools like Grammarly as low-severity/allowed) and sensitivity thresholds.
4. After the exam, views and exports the integrity report (per-candidate flags, severity, timeline, summary stats).

---

## 6. UI Page Requirements

### Theme & Design Principles
- **Theme:** Calm, high-trust dark monitoring console (Slate base `#0F172A`, Surface `#1E293B`, Green `#22C55E` for clean, Amber `#F59E0B` for medium/suspicious, Red `#EF4444` for high flag, Blue `#3B82F6` for selected/neutral, Primary `#6366F1`, Text `#E2E8F0`).
- **Status at a glance:** Always pair colour with an icon/label and count (never colour alone) for accessibility.
- **Live feedback:** Subtle pulse when a new flag arrives without cluttering or distracting the console.
- **Density with clarity:** Monospaced numbers, consistent status chips, virtualised lists/grids.
- **Trust & neutrality:** Use neutral language (`"flag for review"`, never `"cheater"`) and always show supporting evidence.
- **Responsiveness & states:** Usable on mobile (`360px`), tablet, and desktop; every data-driven screen must include loading, empty, error (with retry), and success feedback.

### Required Screens
| Screen | Must Contain |
|---|---|
| **Proctor Live Console** | Exam header with live counts (`online` / `flagged` / by severity); virtualised grid of candidate tiles (name, status dot + icon, flag count, pulse on new flag); live flag feed stream on the side. |
| **Candidate Drill-Down** | Candidate info, connection/focus status, severity-coloured flag timeline, evidence per flag, notes box, mark-reviewed & verdict controls. |
| **Admin Exam Setup** | Create/edit exam, assign candidates and proctors (searchable multi-select), sensitivity selector (`LOW`/`MEDIUM`/`HIGH`), fingerprint set picker. |
| **Fingerprint Manager** | Table of fingerprints (tool, matcher, weight, severity, active toggle) with add/edit controls and threshold configuration. |
| **Reports** | Per-candidate summary, flags-by-type chart, CSV/PDF export buttons. |
| **Candidate Exam Page** | Clean exam UI (MCQ/text questions, timer) and a persistent **"Integrity monitoring active"** badge. |

---

## 7. Detection Requirements

### Layered Detection Strategy
No single check is reliable on its own. The client must combine **at least 4 of the following 8 techniques** (techniques 1–4 are mandatory for P0):

1. **Mutation observation (Mandatory):** `MutationObserver` on `document.body` watching for added nodes that are `position: fixed`/`absolute`, very high `z-index`, large area, and not created by the exam app itself (exclude all app nodes tagged with `data-proctor="1"`).
2. **High `z-index` / fixed overlay scan (Mandatory):** Periodic scan for elements with `z-index > 9999` and `position: fixed` covering a large viewport area.
3. **Known-extension fingerprints (Mandatory):** Check for signature DOM nodes/IDs/classes, injected `<iframe>` sources (`chrome-extension://`), or known global variables added by tools such as Sider, Cluely, Grammarly, etc.
4. **Focus / blur & visibility (Mandatory):** Track `window.blur`, `visibilitychange`, and pointer leaving the viewport as supporting signals when a candidate interacts with an overlay.
5. **Shadow DOM / foreign roots:** Detect unexpected open shadow roots and foreign top-level nodes appended to `<html>`.
6. **DOM integrity / node count:** Baseline node count and key containers at exam start; flag large unexplained deltas.
7. **Extension-resource probing (best-effort):** Attempt to probe known `chrome-extension://<id>/...` web-accessible resources.
8. **Devtools / paste / shortcut signals:** Detect devtools open, large paste events (metadata/size only), and known hotkeys as supporting signals.

### Scoring, Debouncing & Edge Cases
- **Weighted scoring:** Each signal has a weight and severity; a flag is raised when the running score in a short sliding window crosses the exam's sensitivity threshold.
- **Severity mapping:** `HIGH` = known fingerprint or persistent large fixed overlay; `MED` = suspicious node without fingerprint; `LOW` = focus/visibility/paste signals.
- **Sensitivity:** `HIGH` sensitivity flags on lower scores; `LOW` sensitivity requires higher scores (it changes thresholds, not detectors).
- **Debouncing:** Once an overlay is flagged, do not re-flag the same persistent node on every batch — flag on appearance and on meaningful change only.
- **Self-exclusion:** Tag every UI element rendered by the app (`data-proctor="1"`) so modals and toasts never trigger false positives.
- **Window enforcement:** A session only counts signals between session `start` and `end` and within the exam's active window.
- **Legitimate tools:** Detect and flag tools like Grammarly by fingerprint, while allowing Admins to configure them as low-severity/allowed.
- **Honest limitations:** No in-page detector can catch 100% of extensions (e.g., closed Shadow DOMs, native OS-level windows outside the browser, or extensions that inject no DOM/globals). The product must document what it can and cannot detect honestly.

---

## 8. Privacy Requirements
- **Informed notice (`PRIV-1`):** Candidates must see a clear `"Integrity monitoring is active"` notice before starting and a persistent indicator during the exam.
- **Metadata only:** Collect only integrity metadata (node shapes, z-index/area percentages, fingerprint matches, focus/visibility events).
- **Strictly prohibited:** Never log keystrokes, never capture form input text, never capture screenshots, and never access webcam or screen recording.
- **Human-in-the-loop:** Flags are presented as `"flag for review"` with evidence for a human proctor — the system never auto-accuses or auto-punishes a candidate.

---

## 9. Non-Functional Requirements

### Scalability & Performance (500 Concurrent Candidates)
- **Client batching & throttling:** Buffer signals on the client and flush every 2–3 seconds (or on a strong signal); never emit a network event on every DOM mutation.
- **Low candidate CPU:** Debounce detectors, use a single interval/rAF loop, and disconnect observers when the session ends or is idle.
- **Lightweight payloads:** Send tiny signal codes and metadata only — never HTML or DOM snapshots.
- **Room-scoped real-time & horizontal scaling:** Scope live streams to one WebSocket room per exam and use a pub/sub adapter so multiple server instances share the live feed.
- **Lean persistence:** Keep live counters and short signal windows in fast cache memory; persist **only raised flags** (not every raw signal) to the database.
- **Proctor UI efficiency:** Subscribe to exam summaries and stream deltas only; virtualise/paginate the session grid so opening an exam with 300–500 tiles does not trigger full re-renders per flag.
- **Resilience & reconnection:** If WebSocket drops, buffer signals on the client and resend on reconnect or via HTTP fallback; mark session `OFFLINE` after missed heartbeats and resume the same `sessionId` if within the exam window.
- **Load-test proof:** Include a repeatable load-test script and report real results (connections, event rate, latency, CPU/memory) toward 500 concurrent sessions.

### Security, Reliability & Quality
- **Auth & authorization:** Hashed passwords, token-based auth, and server-side role/ownership enforcement on every protected endpoint.
- **Validation & error handling:** Client and server input validation, centralized error handling with consistent JSON responses, no raw stack traces exposed.
- **HTTP security:** Configured CORS, security headers, rate limiting on auth routes, and no secrets committed to the repository.

---

## 10. Acceptance Criteria

| Feature Area | Acceptance Criteria |
|---|---|
| **Authentication (`AUTH-1`)** | Users can register/log in/log out; protected routes redirect unauthenticated users; `Candidate`, `Proctor`, and `Admin` permissions are enforced on both UI and server APIs; seeded accounts exist for testing. |
| **Exam & Assignment (`EXAM-1`)** | Admin can create an exam with title, time window, and sensitivity, and assign candidates and proctors; unassigned candidates/proctors cannot access the exam. |
| **Monitored Exam Session (`SESS-1`, `CAND-1`, `PRIV-1`)** | Candidate sees the `"Integrity monitoring is active"` notice, starts the exam, answers MCQ/text questions with a timer, and maintains a live session without keystroke or screen capture. Reconnecting within the exam window resumes the same session. |
| **Layered Detector (`DET-1`, `DET-2`)** | >= 4 detection techniques run with low CPU; app UI elements (`data-proctor="1"`) are excluded; signals are batched every 2–3s (never per mutation) and fall back to HTTP if WebSocket drops. |
| **Scoring & Debouncing (`DET-3`)** | Server weights signals in a sliding window against the exam's sensitivity threshold, raises `LOW`/`MED`/`HIGH` flags with evidence, and debounces persistent overlays so one overlay does not spam repeated flags. |
| **Real-Time Proctor Console (`RT-1`, `DASH-1`) [P0]** | New flags and status changes appear on the proctor dashboard within ~1–2 seconds; candidate tile updates colour + icon + count; virtualised grid handles hundreds of tiles without full re-renders; only assigned proctors (and explicitly authorized admins) can subscribe to an exam room. |
| **Multi-Instance Pub/Sub (`RT-2`) [P1]** | Redis pub/sub adapter synchronizes `flag:new`, `session:status`, and `exam:summary` across multiple backend server instances. |
| **Drill-Down & Review (`DASH-2`) [P0]** | Assigned proctors (and admins) can open a candidate's timeline, inspect evidence per flag, add notes, and mark flags reviewed with `SUSPICIOUS` or `CLEARED` verdict; unassigned proctors are denied (`403`). |
| **Heartbeat & Presence (`HB-1`)** | Candidate heartbeats keep session `ONLINE`; missed heartbeats mark the session `OFFLINE`; tab-focus loss is surfaced; reconnection restores `ONLINE` status. |
| **Admin Config & Reports (`CFG-1`, `REP-1`)** | Admin can add/edit fingerprints and thresholds without redeploying; Admin (and Proctor for own exams) can view per-candidate integrity summaries and export `CSV`/`PDF`. |
| **Scale Proof & Demo (`SCALE-1`, `EXT-1`)** | Load test demonstrates concurrent connections toward 500 with recorded latency/CPU/memory in `docs/LOAD_TEST_REPORT.md`; demo overlay extension/script reproduces a live detection end-to-end. |
