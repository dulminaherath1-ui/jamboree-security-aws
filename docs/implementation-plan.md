# Phased implementation plan

Status: proposed delivery plan, prepared November 26, 2026. This document does not implement features, install dependencies, provision services, or authorize deployment.

Event: January 17–23, 2027; approximately 300 Rover Scouts. See [architecture](architecture.md) for the proposed models and permissions, [Firebase setup](firebase-setup.md) for environment preparation/cost scenarios/recovery, and the [resolution register](architecture-review-resolution.md) for review status.

## 1. Delivery objective and scope

Deliver a browser-based system that HQ and Rover Scouts can operate without Android or iOS apps. Complete one working path through authentication, assignment, attendance, and HQ coverage before adding breadth. Use the existing dashboard, feature layout, accessibility foundations, and World Scout colour tokens.

The operational MVP includes controlled accounts, scoped roles, checkpoints, a fixed shift schedule, staffing assignments, check-in/out, basic incident reporting and triage, audit history, bounded exports, and support/recovery procedures. Mobile apps, push notifications, maps, attachments, arbitrary overlapping schedules, automated rostering, and AWS migration are later work.

Use synthetic people, checkpoint locations, incident descriptions, and credentials throughout development, tests, previews, and staging. A production-data copy with names removed is not an approved fixture. The existing fictional checkpoint fixture is a starting point, not an operational site map.

Dates below are planning targets, not a promise of delivery. Engineering-hour ranges below are preliminary estimates, not approved staffing or commitments. Team capacity and organizer review may change scope. Acceptance criteria, especially access control and staffing correctness, take precedence over calendar targets.

## 2. Milestone sequence

| Milestone | Target window | Depends on | Reviewable outcome |
| --- | --- | --- | --- |
| M0: agree the operational contract | Nov 26–29 | Existing assessment | Recorded decisions/approval owners, feasibility assessment and synthetic scenarios |
| M1: establish web and Firebase foundations | Nov 30–Dec 3 | M0 technical assumptions; organizer approvals may remain pending for synthetic work | Authenticated, emulator-backed web shell with service boundaries |
| M2: manage checkpoint data | Dec 4–8 | M1 | Persistent, authorized checkpoint management and dashboard states |
| M3: prove staffing and attendance | Dec 9–17 | M2 | End-to-end assignment, duty view, check-in/out, and HQ coverage |
| M4: complete operational workflows | Dec 18–27 | M3 | Incident triage, audit viewing, and scoped exports |
| M5: rehearse release and failures | Dec 28–Jan 8 | M4; early venue results | Staging acceptance, recovery and cost evidence; readiness candidate by Jan 8 |
| M6: prepare event operation | Jan 9–16 | M5; Jan 10 go/no-go | Training, controlled production rollout, verified production readiness by Jan 14 |
| M7: operate and close out | Jan 17 onward | M6 | Supported event operation followed by access and retention closeout |
| M8: optional mobile and AWS work | After stable web delivery | Proven contracts | Additional clients or integrations without splitting backend authority |

### Feasibility, effort and decision gates

Estimates include feature validation and focused tests, documentation and review; shared test work is counted in its milestone rather than added twice. M1 includes the 8–12 hour audit proof. They exclude organizer waiting time, venue travel, event-day shifts, optional work and large requirement changes. No dependencies are installed or cloud services created by this plan.

| Work package | Engineering hours | Dependency / exit evidence |
| --- | --- | --- |
| M0 decisions and early venue assessment | 12–20 | Organizer access, role/shift/fallback decisions; actual network observations |
| M1 local foundations and audit feasibility | 28–44 | Synthetic contract assumptions; deny tests and isolated emulators |
| M2 checkpoints, revisions, outcomes | 24–36 | M1 service/Rules pattern; reload recovery demonstrated |
| M3 profiles, identity, assignment, attendance | 48–72 | M2; fixed schedule and correction protocol; concurrency tests |
| M4 incident lifecycle and bounded reports | 32–48 | M3 patterns; privacy scope; unknown-outcome and export tests |
| M5 deployment, security, load and restore rehearsal | 40–64 | M1–M4; staging owners and backup access |
| M6 training, production readiness and fallback drill | 16–24 | M5 evidence; Jan 10 decision and real-data approvals |
| Mandatory implementation subtotal | 200–308 | Sequential dependencies constrain calendar compression |
| Proposed 25% uncertainty reserve | 50–77 | Reconnect, Rules, deployment and acceptance fixes |
| Planning capacity required | 250–385 | Must be reconciled with named people's actual available hours |

At M0, compare these ranges against named engineer availability through January 8, reviewer availability and organizer lead times. For illustration, one engineer at 25 productive hours/week has only about 160 hours through January 10, below even the mandatory lower estimate. Two contributors can overlap independent work but cannot remove the authentication→Rules→assignment dependency chain. Do not assume overtime or unnamed volunteers close the gap. Record scope/resourcing decision by December 3 and reforecast weekly. Missing venue access means connectivity feasibility remains unresolved, not assumed successful.

Mandatory: standalone HQ/Rover browser workflows; authentication and authorization; identity/privacy controls; fixed shifts; correct assignment/attendance and handover; basic incident reporting/triage; minimal atomic audit and recovery; bounded roster/operational export; tests/CI; deletion/backup/restore procedures; training and manual fallback. Trusted administration utilities are acceptable instead of full administrative UI. Optional before event: interactive audit browser, sophisticated administrative/reporting screens, polished filters, PWA, durable offline drafts, notifications, maps, native apps and AWS work. Optional work has no committed estimate and must not consume the reserve without a scope decision.

January 8, 2027: freeze the release candidate and collect staging evidence. January 10, 2027: organizer, engineering lead and operational/data owners make an explicit go/no-go decision using release gates, venue results, measured recovery, approved privacy/cost assumptions, training and fallback readiness. No-go means manual operations (or an explicitly accepted narrower tool with all remaining security gates met), not release with unresolved staffing or access defects. January 14: verify production readiness and access distribution after a go decision. January 15–16: final rehearsal/fixes only. January 17: event operation begins. Any missed readiness date triggers reassessment rather than treating event opening as a testing window.

### M0: agree the operational contract

Work:

- Confirm the event timezone and inclusive dates; identify an organizer who owns operational requirements and another accountable for personal data.
- Agree the role matrix, incident confidentiality, necessary contact fields, account recovery, and access revocation procedure.
- Confirm fixed non-overlapping published shifts. Define check-in timing, late arrivals, handover, cancellation, absence, and HQ correction rules.
- Approve retention periods, incident holds, export handling, hosting region, and access after event end. Proposed defaults remain provisional until approved.
- Define venue connectivity expectations and radio/paper fallback. Establish a measurable support target and an owner for escalation.
- Test actual venue gates/HQ and representative Rover paths during M0 or, if access is delayed, no later than the M1 feasibility gate. Record carrier/Wi-Fi availability, dead zones, shared-network congestion, page reachability, round-trip behavior and time of observation with synthetic probes; plan a later busy-condition repeat. Identify an independent fallback channel and power/charging needs. A home broadband test does not validate the venue.
- Capture the existing Git state. When coding begins, include untracked feature files in any reviewed baseline change; do not overwrite existing dashboard work.

Acceptance: stakeholders can walk through one normal shift, an understaffed checkpoint, a reassignment, a lost connection, a revoked account, and an incident. Each case has an agreed actor, allowed action, data visibility, and fallback.

### M1: establish web and Firebase foundations

Work:

- Introduce npm workspaces only as needed for `packages/domain`; keep the existing `apps/web` app and Node 24 baseline.
- Add the router, app composition root, a small AuthService, and Firebase/mock adapters. UI and hooks must not import Firebase SDKs.
- Add shared models, runtime schemas, and normalized application errors. Avoid a generic CRUD/repository framework.
- Set up Auth and Firestore emulators, explicit synthetic fixtures, deny-by-default Rules, and a fail-closed emulator mode.
- Implement sign-in, password reset, sign-out, membership loading, enabled/disabled membership behavior, route guards, access-denied and not-found screens.
- Use session-scoped authentication and memory-only database caching by default. Do not persist credentials or private records in custom browser storage.
- Add focused test tooling and CI for type checks, lint, Rules tests, and later command integration tests. Do not install tools without an implementation task.
- Prove a single target/audit Rules pair within 8–12 hours; choose the documented narrow callable fallback if it is not clear and testable. Start the staffing-lock transaction proof early using synthetic data so M3 does not hide the first concurrency discovery.

Acceptance:

- Four synthetic role accounts can sign in and reach only their permitted route shells.
- An authenticated account without event membership cannot access operational records.
- Role checks do not rely on hidden navigation. Direct SDK/API access is denied by the backend.
- Emulator mode cannot reach real Firebase resources when an emulator is stopped or misconfigured.
- Browser refresh on a nested route works in the Hosting emulator.

### M2: manage checkpoint data

Work:

- Replace the direct fixture import at application composition with a CheckpointService. Keep deterministic synthetic adapters for component development.
- Add checkpoint create/edit/archive, status changes, bounded field validation, revision checks, and an atomic audit entry for each accepted mutation.
- Seed a synthetic event and published schedule through a trusted local utility. Build administrative schedule UI only if needed.
- Preserve demo labeling in non-production. Keep the existing status labels, keyboard support, and semantic colour palette.
- Add loading, empty, failed, permission-denied, stale/cache, and pending-save states. Do not show zero as the fallback for an unavailable query.
- Implement opaque recovery references and own-outcome reconciliation before expanding forms. CheckpointService returns checkpoint metadata; dashboard composition calculates views.

Acceptance:

- Authorized edits persist between sessions and appear in another authorized browser.
- Rover and leader attempts to edit checkpoint configuration are denied, including direct writes.
- A write without its valid audit partner, an altered actor, invalid revision, or an unrelated audit document is rejected.
- Two stale editors cannot silently overwrite each other.
- Existing synthetic dashboard totals remain explainable; summary figures are derived, not editable independent data.

### M3: prove staffing and attendance

Work:

- Add operational Rover profiles and restricted private documents. Link accounts to Rover IDs through trusted administration.
- Implement `setAssignment` and `recordAttendance` as necessary operational Functions; a narrow audited-write function may already exist from the M1 proof. Add administrative callable access management only when its web workflow is required.
- Use deterministic Rover/shift assignment IDs, transactional validation, expected revisions, request IDs, receipts, and minimal audit records.
- Add `/my-duties`, scoped leader coverage, HQ assignment management, and current-shift dashboard queries.
- Support HQ corrections with reasons; preserve history and update attendance scope atomically on valid reassignment.
- Add staffing requirements and separate scheduled, checked-in, unique-personnel, and shortage metrics. Do not treat an active checkpoint as fully staffed.
- Enforce the single open-attendance lock across shifts, show overdue previous-shift attendance, and implement authorized missed-checkout correction. Apply explicit contact grants and reciprocal identity mapping; rehearse verified account replacement with disabled intermediate states.

Acceptance:

- HQ assigns a Rover; the Rover sees the duty in a mobile browser; check-in/out updates HQ and leader coverage.
- Simultaneous conflicting assignment requests produce one accepted result and one conflict.
- A lost response followed by the same request ID does not duplicate state changes or audit entries. Reusing the ID with different input fails.
- A Rover cannot check in for another person; a leader cannot act on another checkpoint.
- A checked-in assignment cannot be silently moved or cancelled. An explicit HQ correction leaves an attributable record.
- Shift boundaries, overnight duties, event timezone, inactive checkpoints, disabled members, and missing records have defined outcomes.

### M4: complete operational workflows

Work:

- Add bounded incident submission, own-report views, HQ triage, allowed status transitions, and audit records using Rules-validated writes.
- Keep original report ownership and narrative immutable to normal clients. Provide a trusted redaction procedure for accidental private content.
- Add a function only if a specific incident workflow later needs privileged or coordinated server work; do not add notifications or background processors by default.
- Add scoped audit browsing and paginated operational CSV export. Escape CSV fields that spreadsheet software could interpret as formulas.
- Add basic membership administration and closeout-role preparation. Provide password-reset and lost-device support procedures.

Acceptance:

- Reporters see only their own reports; HQ/admin can triage. Leadership status alone does not expose other reports.
- Invalid transitions and unauthorized direct writes are rejected.
- Export fields and date ranges match the requesting role. Exports include generation time, timezone, scope, and a privacy-handling notice.
- Operational totals reconcile against the underlying assignments and attendance.

### M5: rehearse release and failures

Work:

- Use a separate synthetic staging Firebase project. Test real Hosting, authentication, Rules, indexes, Functions region, and allowed domains.
- Test actual phones and HQ browsers, keyboard navigation, screen readers, contrast, touch targets, error recovery, and direct links.
- Rehearse approximately 300 accounts with organizer-agreed peak simultaneous usage, bounded listeners, and a reconnect burst. Use both realistic data volume and event-day activity.
- Measure representative operations. Proposed initial staging targets: p95 dashboard ready within 3 seconds after session resolution, p95 command acknowledgement within 3 seconds on a documented stable connection. Record cold-start and venue-network behavior separately; revise targets transparently rather than claim universal guarantees.
- Rehearse database backup and restore, account revocation, missing indexes, function timeout, repeated submissions, dependency/service failure, and stale clients.
- Set budgets, investigate measured read/write volume, and confirm named cost and on-call owners.
- Rehearse the Firebase guide's daily database backup, Auth/configuration recovery and external revocation/deletion register procedure. RTO ≤60 minutes and RPO ≤24 hours are provisional until measured and accepted by organizers. Test new-database client/Functions configuration, stale-client fencing and post-backup reconciliation. A database backup does not restore Auth users or Hosting configuration.

Acceptance: documented staging results cover every release gate below. Failed safety-critical workflows block release; feature additions do not outrank them.

### M6: prepare event operation

Work:

- Freeze nonessential features. Fix issues identified during staging and train HQ, leaders, Rovers, and support staff using synthetic scenarios.
- Provision only the approved real accounts and operational records into production after privacy and access decisions are recorded.
- Deploy explicit reviewed Rules/indexes, Functions when needed, and the matching web build. Rehearse rollback compatibility; do not assume a Hosting rollback rolls back the database or Functions.
- Test a controlled production smoke workflow with organizer-authorized accounts and minimal data. Do not use production for load testing.
- Distribute browser access instructions, password recovery guidance, fallback communications, support hours, and ownership of all cloud accounts.

Acceptance: organizers can run a shift without native apps. Named people own access support, operational decisions, cloud incidents, costs, privacy requests, and release rollback.

### M7: operate and close out

During January 17–23, monitor errors, denied operations, latency, usage, and data freshness without logging sensitive payloads. Make targeted fixes through the same checks. Reconcile any paper/radio fallback records with their original observed time and actual entry time.

On January 24, disable ordinary event access and retain only approved closeout membership. Review exports, outstanding incidents, account ownership, backups, and deletion/hold registers. Apply the retention schedule in [architecture](architecture.md); do not delete incident evidence subject to an approved hold or retain everything indefinitely by default.

### M8: optional mobile and AWS work

Start Expo only after web workflows and service contracts are stable. Share the domain package, point native adapters at the same environment, and rerun contract and permission tests. Test session persistence and offline behavior on each platform. Native releases must not change backend meanings or make the web incomplete.

Introduce AWS only for a demonstrated integration or migration need. Follow the staged export, authorization equivalence, client-write fencing, single-authority cutover, and rollback procedure in [architecture](architecture.md). Do not attempt a backend migration during the event delivery window.

## 3. Cost-control acceptance

Use the detailed controls in [Firebase setup](firebase-setup.md). Each feature review records its query shape, maximum result size, listener lifetime, index requirements, and expected read/write frequency.

Start with small current-shift queries and cursor pagination. Unsubscribe when screens or scopes change. Keep incident history and exports out of always-on listeners. Do not attach 300 users to all operational collections.

Use the low/expected/high seven-day scenarios in Firebase setup as the single quantitative model: read allowances 0.2/1/5 million, writes 40,000/120,000/400,000 and callable invocations 10,000/30,000/100,000, plus the documented storage, transfer, logs, backups, compute and retention tail. These are synthetic assumptions, not confirmed demand or money. Populate region/currency/date-specific prices and free-quota timing, add rehearsal and closeout costs, and obtain organizer budget approval by the January 10 gate. No currency total is confirmed before those inputs and staging evidence exist.

Set budget notifications at proposed 50%, 80%, and 100% of the approved amount. A budget notification is not a hard spending cap. Avoid claiming the application will be free because it has only 300 users. [Firebase budget guidance](https://firebase.google.com/docs/projects/billing/avoid-surprise-bills)

## 4. Test strategy and release gates

| Test layer | Focus |
| --- | --- |
| Shared domain tests | Schema boundaries, half-open shifts, overnight times, coverage and shortage calculations |
| Service contract tests | Matching mock/Firebase semantics, normalized errors, unsubscribe behavior, metadata, request IDs |
| Firestore Rules tests | Every allowed and denied role/resource combination, unauthenticated users, other events, disabled membership, immutable fields, audit pairing, bounded queries |
| Function integration tests | Authentication, membership rechecks, simultaneous assignments, attendance corrections, transaction retries, uncertain outcomes, receipt input matching |
| React interaction tests | Important user actions, form errors, stale edits, failure states; avoid duplicating every implementation detail in snapshots |
| Browser end-to-end tests | HQ-to-Rover-to-leader workflow, incident lifecycle, access revocation, nested routes, phone layouts |
| Staging acceptance | Real service behavior, venue connectivity, cold starts, realistic concurrency, export/restore, accessibility |

Explicit automated regression scenarios: committed write with lost response then reload/tab closure; lost opaque pointer and own-outcome lookup; same ID/different input and expired retry; simultaneous cross-shift check-ins; missed checkout/late handover/correction chronology; reciprocal identity collision and interrupted replacement; private-contact grant denial; own audit query constraints; membership revocation while connected; session switch with late callbacks and multiple tabs; metadata-only pending→confirmed changes; missing emulator/forbidden outbound access; removal of names from snapshots and expired data. Use synthetic data. Scheduled staging drills additionally prove restored revocations/deletions, database-ID switch, stale-client fencing and measured RPO/RTO; they are not replaced by unit tests.

Use the Emulator Suite for automated backend tests and synthetic staging for deployment fidelity. Emulator results do not prove production latency or quotas. Keep test runs isolated with repeatable seeds; no accidental real email/SMS or production access.

Release requires:

- Passing type checks, lint, production build, relevant domain/Rules/command tests, and core browser workflows.
- No unresolved unauthorized access, cross-event leakage, duplicate staffing, unexplained attendance mutation, or false save confirmation.
- Explicit verification of denied direct calls, not just route navigation.
- Demonstrated request reconciliation after a lost response and a documented offline fallback.
- Approved privacy/retention choices, testable deletion procedures, and a restored backup in an isolated environment.
- Verified production project selection, domains, index readiness, supported client version, deployment provenance, and rollback compatibility.
- Named operational and cost owners, training completed, and web-only event readiness.

## 5. Scope control and decisions still required

If delivery slips, defer native apps, visual maps, notifications, file uploads, free-form shift editing, durable offline queues, custom report builders, and AWS work. Prefer a fixed approved shift schedule and simpler incident lifecycle. Do not cut backend authorization, assignment correctness, honest save/error states, basic audit, or fallback procedures.

Organizer decisions required before real-data use are: timezone, canonical shift timetable, check-in windows, role scopes, contact fields, incident handling and holds, retention approval, cloud region, recovery objectives, forecast concurrency, cost budget, training owners, and event-day support arrangements. These are planning dependencies; documentation and synthetic implementation can proceed without pretending they are already approved.

## 6. Manual operational fallback

Proposed procedure, requiring organizer assignment of people, radio channels and custody rules during M0:

1. HQ declares a fallback period with a unique period/sequence code and tells checkpoint leaders by the approved radio/phone channel. Stop making competing digital changes; mark the web view stale. Urgent incidents go directly through the agreed emergency channel, not an unsent form.
2. Use the latest authorized printed shift roster with generation time, minimum Rover display codes and checkpoint duties. HQ keeps the master change log; leaders use numbered paper attendance/handover forms. Do not distribute private contact lists or incident narratives with general rosters. If printing is unavailable, HQ issues a verified minimum roster by the approved channel and records acknowledgements.
3. Record form ID, checkpoint, Rover display code, observed arrival/departure time (or explicitly unknown), recorder and relief confirmation. HQ authorizes reassignments centrally, records the change and obtains outgoing/incoming leader acknowledgements. Never interpret silence as coverage. Escalate missing relief by the organizer-approved threshold.
4. Incident forms receive unique local IDs and minimum necessary detail. Send urgent information by the approved channel; keep sensitive paper under named custody, outside public view. Maintain an access/revocation and identity-replacement log as needed during cloud loss.
5. After service restoration, HQ freezes one source for reconciliation, checks recovered digital outcomes and imports/enters each manual source ID once through authorized correction workflows. Preserve observed versus recorded times, reasons, scope and audit. Review duplicate/unknown reports with the recorder; do not bulk overwrite restored state. Publish the reconciled roster and explicitly announce return to digital authority.
6. Account for all forms, restrict reconciliation access, and destroy or securely archive them under the approved retention/hold policy. Drill this procedure with synthetic forms before January 10. An unavailable fallback channel or untrained custodians is a release dependency.
