# Jamboree Security architecture

Status: proposed design; no application changes are implemented by this document. Reviewed against the repository on November 26, 2026.

Event: 11th National Scout Jamboree 2027, January 17–23, 2027. Approximately 300 Rover Scouts. The event timezone is proposed as `Asia/Colombo`, subject to organizer confirmation.

Read alongside [the implementation plan](implementation-plan.md), [Firebase setup](firebase-setup.md), and the [Step 2.1 resolution register](architecture-review-resolution.md). This revision resolves review findings at design level; verification and organizer approval remain separate gates.

## 1. Current baseline and design decisions

The repository contains a Vite, React, and TypeScript application under `apps/web`. The working tree includes a static checkpoint dashboard and synthetic fixtures. Firebase, an application router, a backend, shared workspace packages, and automated tests have not been introduced. Existing dashboard work is uncommitted and its feature files are untracked; preserve it when implementation begins.

The target is a modular application backed by one authoritative Firebase environment. Web users must be able to complete every essential HQ and field workflow in a browser. Expo applications are later clients of the same backend, not prerequisites for event operation.

| Decision | Reason and practical consequence |
| --- | --- |
| Keep React and Vite | The existing SPA is suitable for an internal operational application; server rendering is not a current requirement. |
| Firebase Authentication and Firestore | Managed identity and shared persistent data reduce infrastructure work before the event. |
| UI depends on feature service interfaces | Components do not import Firebase SDKs or know document paths. |
| Direct SDK access inside adapters | Authorized reads and simple writes do not need a function proxy. Security Rules remain mandatory. |
| Functions only for identified trust boundaries | Use them for privileged account operations and coordinated operational commands; avoid a generic CRUD API. |
| Share domain models and runtime validation | Web, later mobile, and backend commands use consistent contracts; backend authorization is still enforced independently. |
| One database authority per environment | Do not introduce independent mobile records, cross-cloud dual writes, or a second identity authority. |
| Separate production and non-production | Development and tests contain synthetic records only. |

## 2. Proposed structure and module boundaries

This is a target tree, not a list of files that currently exist. Add directories when their first feature needs them. Use npm workspaces when introducing `packages/domain`; no build orchestrator is required initially.

```text
apps/
  web/
    src/
      app/                         # Router, providers, session guard, composition
      components/                  # Small reusable web components
      features/
        auth/                      # Screens, hooks, AuthService interface
        dashboard/                 # Existing dashboard and coverage selectors
        checkpoints/               # Checkpoint screens and service interface
        rovers/                    # Authorized personnel screens
        shifts/                    # Shift and assignment workflows
        attendance/                # Check-in, check-out, handover
        incidents/                 # Reporting and lifecycle
        reports/                   # Scoped exports
        administration/            # Membership and event configuration
      infrastructure/
        firebase/                  # SDK initialization, converters, service adapters
        mock/                      # Synthetic service adapters
      index.css                    # Existing semantic colour tokens
      App.css                      # Gradually scope feature styles
  mobile/                          # Later: Expo and native adapters
packages/
  domain/
    src/
      models/                      # Platform-neutral entities and enums
      validation/                  # Runtime schemas and cross-field validation
      services/                    # Contracts actually shared by clients
      errors/                      # Application error codes
      selectors/                   # Pure coverage and scheduling calculations
      fixtures/                    # Synthetic factories; excluded from production imports
functions/                         # Added when first necessary command is implemented
  src/
    commands/                      # Assignment, attendance, access administration
    infrastructure/                # Admin SDK and transaction adapters
    index.ts
firebase/
  firestore.rules
  firestore.indexes.json
  fixtures/                        # Synthetic seed input
  tests/                           # Rules and command integration tests
scripts/                           # Explicit environment-aware seed/export utilities
docs/
  architecture.md
  implementation-plan.md
  firebase-setup.md
firebase.json                      # Future root CLI/emulator/Hosting configuration
.firebaserc                        # Future explicit project aliases
```

Keep feature contracts inside the web feature until another client needs them; move them into `packages/domain/services` when shared. Do not create separate domain, application, repository, and transport packages for every feature. A service interface and its concrete adapter are enough initially.

The dependency direction is `screen -> feature hook -> service interface -> Firebase or mock adapter`. The composition root selects adapters once. Only `infrastructure/firebase` imports browser Firebase SDK modules; only backend infrastructure imports the Admin SDK. Shared domain code imports neither Firebase nor browser/native APIs. React hooks own subscription cleanup, loading state, and command state; they do not contain authorization policy.

Illustrative contract, to be implemented later:

```ts
interface CheckpointService {
  subscribe(
    eventId: string,
    onData: (value: Checkpoint[], metadata: SyncMetadata) => void,
    onError: (error: AppError) => void,
  ): () => void
  save(input: SaveCheckpointInput): Promise<MutationReceipt>
}
```

`SyncMetadata` includes source (`server` or `cache`), pending writes, and the last successful server-contact time. A cache timestamp is not a claim that data is still current. `MutationReceipt` identifies the committed request and revision. Contracts use plain values, UTC ISO timestamp strings, and opaque string IDs. Adapters map Firestore timestamps and SDK errors at the boundary.

CheckpointService owns checkpoint metadata only. A dashboard hook composes checkpoint, assignment and attendance services into `CheckpointView`; pure selectors calculate coverage. AuthService owns session operations; ProfileService owns authorized profile operations; RequestRecoveryService owns outcome lookup. Add these interfaces when needed rather than a generic service framework. Firebase and later native/AWS adapters implement the same observable contract without exporting SDK objects.

Use one runtime schema library when external input is introduced. Share field rules, length limits, enums, and command schemas. Security Rules and Functions must independently reject invalid or unauthorized operations; TypeScript alone cannot validate a network payload.

## 3. Data model

All operational records belong to `events/{eventId}`. Use an opaque stable ID and a separate editable display code such as `CP-01`. Never use an email address as a record ID. Domain timestamps are UTC ISO strings; stored queryable timestamps use Firestore Timestamp values through converters. The event defines local display and date-boundary interpretation.

Unless stated otherwise, mutable records include `schemaVersion`, `revision`, `createdAt`, `createdBy`, `updatedAt`, `updatedBy`, and `lastMutationId`. Actor IDs come from authenticated context; timestamps are server-authoritative. Revisions support stale-edit detection. Do not copy contact information or incident narrative into audit entries.

| Firestore path under the event | Main fields and purpose |
| --- | --- |
| Event document itself | `name`, `startDate: 2027-01-17`, `endDate: 2027-01-23`, `timezone`, `status: planning/active/closed`, `scheduleLocked`. Dates are inclusive local calendar dates. |
| `memberships/{authUid}` | `role`, `enabled`, optional `roverId`, `checkpointIds` for a leader, `privateContactsRead: false` by default. Server-managed access authority. |
| `rovers/{roverId}` | `displayCode`, `displayName`, `team`, `operationalStatus`, optional `accountUid`. Operational profile only. |
| `roverPrivate/{roverId}` | Only approved necessary contact fields and privacy-notice version. Separate restricted document; no national ID, medical history, birth date, or home address by default. |
| `checkpoints/{checkpointId}` | `code`, `name`, `locationLabel`, `status: active/inactive/maintenance`, `defaultRequiredRovers`, `archived`. |
| `shifts/{shiftId}` | `code`, `startsAt`, `endsAt`, `status: draft/published/closed`. Canonical non-overlapping event duty windows. |
| `staffingRequirements/{shiftId}__{checkpointId}` | `shiftId`, `checkpointId`, `requiredRovers`. Per-shift override; otherwise use checkpoint default. |
| `assignments/{shiftId}__{roverId}` | `shiftId`, `roverId`, `checkpointId`, `state: assigned/cancelled`, `assignedBy`, minimal `roverDisplay` snapshot (code, display name, team). One current assignment per Rover per shift. |
| `attendance/{assignmentId}` | `assignmentId`, `roverId`, `checkpointId`, `shiftId`, `state: not-checked-in/checked-in/checked-out`, server check-in/out times and recording actor. Created with the assignment. |
| `openAttendance/{roverId}` | Server-only write: current open `assignmentId`, checkpoint and shift IDs, opened time. One transactional attendance lock per Rover across all shifts. HQ may query all event locks; leaders only their checkpoint; Rover only own. |
| `incidents/{incidentId}` | `checkpointId` when applicable, `reporterUid`, `severity`, `category`, bounded `summary`, bounded `description`, `status: reported/acknowledged/in-progress/resolved/closed`, optional assigned responder, server report time, optional client-observed time. Restricted operational record. |
| `audit/{requestId}` | `actorUid`, `action`, `targetKind`, `targetId`, `targetRevision`, `at`, `requestId`; command-specific structured operational change and `reasonCode` for corrections. Append-only for ordinary users. |
| `commandReceipts/{requestId}` | Actor, command kind, canonical input fingerprint, target IDs and result revision. Server-only deduplication record for retried coordinated commands. |

Collection documents carry IDs needed by their access-controlled queries, even when derivable from references. Those denormalized values are immutable or updated together by the authoritative command. No growing assignment, attendance, or incident arrays on the event document.

### Scheduling and coverage invariants

- MVP scheduling uses one published sequence of non-overlapping windows across the event. Intervals are half-open: `[startsAt, endsAt)`. Adjacent shifts may meet at a boundary; no negative or zero durations. Overnight shifts are allowed.
- A trusted provisioning operation validates the whole schedule and locks its times before assignments begin. Routine clients cannot edit published windows. A later change requires a controlled revision of affected assignments; free-form overlapping shifts are outside MVP scope.
- Derive assignment IDs from validated delimiter-safe opaque IDs, not display names. A transaction reads and writes the deterministic Rover/shift document, so concurrent attempts cannot assign the same Rover twice in a window.
- Assignment commands verify active event membership, eligible Rover, published shift, usable checkpoint, expected revision, and any staffing limit approved by organizers. Allow understaffing to be visible; do not silently fabricate coverage.
- Cancellation or reassignment after check-in requires an explicit HQ correction with a reason. Reassignment updates assignment and attendance scope fields atomically; a leader must never keep access through stale duplicated fields.
- Attendance means actual recorded presence. Scheduled count, checked-in count, and unique personnel count are separate metrics. `active` checkpoint status does not prove adequate coverage.
- Attendance transitions are server-controlled. An HQ correction records the prior and resulting state/times and an approved reason code in restricted audit history instead of overwriting unexplained timestamps. Assignment corrections similarly record prior/resulting checkpoint IDs and state. Do not include personnel names or free-form incident narrative in these changes. Define the permitted early/late check-in window with organizers before release.

Start by calculating coverage from the bounded current-shift assignments and attendance. `CheckpointView.assignedRovers` replaces the current fixture count as a derived display field. Add a server-maintained summary only after measured read volume justifies its consistency and repair burden.

### Initial query shapes

| Screen | Query scope |
| --- | --- |
| HQ dashboard | Event checkpoints plus current-shift assignments/attendance and all open-attendance locks, including overdue previous shifts |
| My duties | Auth-linked `roverId`, published/current and upcoming shift IDs; bounded results |
| Leader coverage | One authorized checkpoint and selected shift per query |
| Incident desk | Status/severity and bounded time range, cursor pagination |
| My reports | `reporterUid == current uid`, newest first, bounded results |
| Reports | Explicit date/shift range; paginated authorized reads |

Version the composite indexes these queries require. Permission-aware queries must match Security Rules; retrieving the full collection and filtering in React is not an access strategy. [Firestore query authorization](https://firebase.google.com/docs/firestore/security/rules-query)

## 4. Roles and access

Authentication identifies the caller. An enabled event membership authorizes operations. Creating an Authentication account does not grant event access. Default deny applies to unauthenticated callers, disabled members, unknown roles, and other events. Firebase console/IAM operators are separate from application roles.

| Capability | Administrator | HQ operator | Checkpoint leader | Rover |
| --- | --- | --- | --- | --- |
| Manage memberships and event configuration | Yes, audited | No | No | No |
| Manage checkpoints and staffing requirements | Yes | Yes | Read own scope | Read operational checkpoint metadata |
| Read personnel operational directory | All event | All event | Minimum assigned-personnel projection | Own record |
| Read approved private contact fields | Only with explicit `privateContactsRead` grant | Only with explicit `privateContactsRead` grant | No | Own record |
| Create/edit operational profiles | Yes, audited | Yes, audited; cannot change identity links | No | Request correction only |
| Create/edit private contact fields | Yes, audited through trusted administration | No | No | Request correction only |
| Link, replace or disable accounts; grant private access | Yes, audited through trusted administration | No | No | No |
| Assign/cancel/reassign duties | Yes | Yes | No | No |
| Read assignments and attendance | All event | All event | Authorized checkpoint | Own duties |
| Record attendance | All event | All event | Authorized checkpoint | Own assignment |
| Create incident | Yes | Yes | Yes | Yes |
| Read incident details | All event | All event | Own reports only initially | Own reports only |
| Transition incident or allocate responder | Yes | Yes | No initially | No |
| Read audit and export event reports | Yes | Yes, operational scope | No bulk export | Own duties view only |

The assignment's server-supplied `roverDisplay` snapshot is the leader's minimum personnel projection; no collection-wide Rover reads or contact details are needed. The snapshot describes the accepted assignment, not an independently editable profile. Private contact changes must not propagate into it. Do not implement shared incident visibility for leaders until its scope, privacy, and query rules are approved. HQ coordinates response in MVP.

Memberships are the event-level authority rather than a second role copy in custom claims. Functions re-read membership inside coordinated transactions. Client writes validate membership in Security Rules. Long-lived Firebase tokens alone must not preserve access after membership removal. Already viewed/cached data cannot be remotely recalled; that limitation informs device and caching policy.

`privateContactsRead` is an explicit event-membership permission granted only by an administrator after the organizer authorizes named recipients. Neither role alone nor UI visibility grants access. Own-record reads require the trusted identity mapping and enabled membership. Deny leader grants even if a malformed membership carries the flag. Private-contact bulk export is outside MVP; ordinary reports exclude contacts. Admin changes to this permission and private fields are audited without copying contact values into history.

Identity links are reciprocal and unique within an event: one membership UID maps to at most one Rover; one Rover maps to at most one UID. Trusted administration transactionally checks both membership and Rover documents, rejects conflicting existing links, and updates both plus audit. No direct client identity-link writes. Operational profile edits cannot modify `accountUid`; profile removal cannot orphan an active link or attendance lock. Read access to one's own minimal membership is explicitly permitted for session resolution, without allowing membership listing or self-editing.

Password reset retains the existing UID and Rover link. For account replacement, an administrator verifies identity through an organizer-approved channel, disables old membership first, disables/revokes old Auth credentials, then transactionally clears the old link and binds the new verified UID to the same Rover ID. Keep the replacement account denied until linking succeeds. Auth and Firestore cannot be one transaction: use a resumable administrative procedure with safe disabled intermediate states and an audited operation ID. Existing assignments remain tied to Rover ID; historical actor UIDs remain restricted history. Never automatically merge accounts by matching email or name. Lost/shared device recovery uses the same revocation procedure; organizers must approve identity verification and recovery contacts before launch.

Firestore reads are document-level: private fields cannot be hidden by a React component or selectively removed by read rules. Keep private personnel data in separate documents. [Firestore field access](https://firebase.google.com/docs/firestore/security/rules-fields)

## 5. Write ownership and when Functions are necessary

| Operation | Initial mechanism | Reason |
| --- | --- | --- |
| Sign-in, sign-out, password reset | Auth adapter using client SDK | No privileged application server required. |
| Authorized reads/subscriptions | Firestore adapter plus Security Rules | Retain native querying and realtime behavior. |
| Checkpoint and staffing requirement create/update | Small atomic write plus matching audit document, validated by Rules | Bounded schema, fixed role check, and simple revision change. No function proxy. |
| Initial incident submission | Immutable client-created report plus matching audit, validated by Rules | Caller can submit only as self; initial status and field limits are fixed. |
| Assignment and attendance commands | Callable Functions and Firestore transaction | Shared multi-record invariants, authoritative transitions, deduplication, and audit. |
| Account provisioning, membership changes, schedule publication | Trusted admin utility initially; callable administrative command when UI is needed | Client must never self-grant access or hold Admin SDK credentials. |
| Operational/private profiles and identity linking | Audited trusted admin utility initially; narrow callable command when UI is needed | Profile permissions and reciprocal identity consistency need explicit validation. No generic personnel CRUD API. |
| Incident lifecycle update | Rules-validated revision and audit batch initially | Add a function only if later workflow needs privileged notifications, confidential-field handling, or multi-record coordination. |
| Bounded authorized CSV export | Client service with pagination | No background export service unless measured size requires it. |

For direct audited writes, the target records the new revision and `lastMutationId`. Rules require the matching newly created `audit/{requestId}` in the same atomic operation, with authenticated actor, `request.time`, approved action, target ID and revision. Audit-create rules in turn require the matching target change, disallow unrelated/standalone audit entries, and prohibit client audit updates/deletes. Only known client-write target types are accepted. Test both directions with `getAfter`, including Rules document-access limits. If a particular operation cannot be expressed safely and clearly, move that operation to a function rather than weaken the audit requirement. [Atomic validation](https://firebase.google.com/docs/firestore/manage-data/transactions)

Time-box the first checkpoint/audit Rules proof to 8–12 engineering hours in M1. Adopt the direct-write pattern only if its rules and adversarial tests remain small and explainable. Otherwise use one narrow audited checkpoint command, reusing existing request/receipt handling; apply that decision to comparable writes. Do not add a trigger, event bus, or generic audit engine. The mechanism choice is conditional; atomic audit and authorization requirements are unchanged.

Coordinated commands accept a client-generated request ID and `requestedAt`, both retained across uncertain retries. Proposed retry support is 24 hours; the server rejects stale or implausibly future requests using server time. Request time is a replay-window hint, never an authoritative operational timestamp. Within the transaction, an existing receipt is returned only when actor, command, and input fingerprint (including `requestedAt`) match; otherwise reject reuse. Write state, minimal audit, and receipt atomically. A changed user intention gets a new request ID. Caller-supplied actors, operational timestamps, and success flags are never trusted. Avoid trigger-based critical counters or audit as the only history: it would introduce a gap between the state write and its record.

Admin SDK access bypasses client Security Rules. Every function validates authentication, active event membership, scope, input, and expected revision itself. Use least-privilege runtime IAM and test unauthorized direct invocation. [Firebase Rules conditions](https://firebase.google.com/docs/firestore/security/rules-conditions)

## 6. Web routes and presentation

Use a lightweight router when navigation is introduced. Routes use a configured active event; adding a multi-event selector is deferred. Service calls always receive the event ID explicitly.

| Route | Access and purpose |
| --- | --- |
| `/login`, `/reset-password` | Public authentication screens |
| `/` | Administrator/HQ → `/dashboard`; leader → `/coverage`; Rover with linked identity → `/my-duties`; unresolved/disabled/missing required identity → access guidance |
| `/dashboard` | Administrator/HQ operations view |
| `/my-duties`, `/my-duties/:assignmentId` | Member with linked Rover identity; own attendance actions |
| `/checkpoints`, `/checkpoints/:checkpointId` | Member-readable operational metadata; edit controls for HQ/admin |
| `/rovers`, `/rovers/:roverId` | HQ/admin directory; scoped leader lookup or own-record detail only |
| `/shifts`, `/shifts/:shiftId` | HQ/admin scheduling |
| `/coverage` | Leader scoped coverage; HQ/admin can choose checkpoint |
| `/incidents/new` | Enabled members |
| `/incidents` | HQ/admin desk; other members see own reports |
| `/incidents/:incidentId` | HQ/admin or original reporter |
| `/reports` | HQ/admin scoped exports |
| `/admin/access`, `/admin/event` | Administrator only |
| `/access-denied`, unmatched route | Clear access-denied and not-found states |

Route guards wait for both session and membership resolution and avoid flashing protected content. Backend enforcement applies even when routes are bypassed. Direct links and browser refreshes must work through Hosting's SPA fallback. No action may require a native app, push notification, QR scanner, or app-store installation.

Retain existing World Scout colour tokens in `apps/web/src/index.css`: Scouting Purple `#622599`, Midnight Purple `#4d006e`, Canvas White `#ffffff`, Ocean Blue `#0094b4`, and Forest Green `#248737`. Continue using the existing semantic surface, text, focus, and status tokens. Keep status text and icons alongside colour; test contrast, touch targets, keyboard navigation, and narrow-screen forms. Extract native theme values only when mobile needs them. Keep synthetic/demo badges on non-production screens.

## 7. Error and connectivity contract

Adapters normalize errors to `unauthenticated`, `permission-denied`, `validation`, `not-found`, `conflict`, `unavailable`, `rate-limited`, or `unexpected`. Preserve a safe correlation/request ID for support. Never expose tokens, contact data, raw incident content, or SDK stack traces in user messages/logs.

Queries distinguish loading, confirmed empty, permission denied, failed, and cached results. Writes distinguish editing, submitting, confirmed saved, and outcome unknown. Show success only after backend acknowledgement. A timeout may follow a committed transaction: reconcile the receipt/record and retry with the same request ID. Stale revisions require reload and user review, not silent overwrite. Retry transient failures with bounded backoff and jitter; do not retry authorization or validation failures indefinitely.

MVP requires connectivity for sign-in and authoritative mutations. Existing in-memory views may remain visible during a temporary outage with an explicit stale/cache warning and last server-contact time. Disable new mutations while known offline, but also handle disconnections during requests. A browser online flag is a hint, not proof of backend reachability.

Use memory-only Firestore caching and session-scoped authentication by default, especially on shared HQ devices. A queued SDK write can survive a brief disconnect in memory; it must remain visibly pending and must never be described as centrally saved. Incident text can remain an unsent in-memory draft; reload/closing the tab may lose it. Display that limitation. No persistent sensitive offline queue in MVP.

Cold-start offline access, durable offline incident drafts, and PWA installation are later enhancements with separate privacy and synchronization acceptance tests. Firestore caching does not cache the application shell, provide emergency communications, or guarantee offline conflict prevention. Functions and client transactions require a connection. If venue tests show essential offline mutation is required, revise scope before release or use the documented radio/paper fallback. [Firestore offline behavior](https://firebase.google.com/docs/firestore/manage-data/enable-offline)

## 8. Privacy and retention

These are proposed operational defaults, not statements of legal compliance. Before collecting real records, the organizing body must identify the data owner, approve purpose/notice, access, retention, hosting region and cross-border handling, and confirm applicable obligations. Do not assume every participant is an adult. Until approval, use only synthetic data.

| Data class | Proposed retention and disposal |
| --- | --- |
| Synthetic fixtures | Reset on demand; never derived from production exports. |
| Access and private contact records | Disable ordinary event access on January 24, 2027; allow explicitly authorized closeout roles. Remove unnecessary private contact data within 30 days after event end. Delete event-only Auth accounts after closeout and confirm other-event use before deleting shared accounts. |
| Operational Rover profiles and reciprocal identity links | Retain identifiable profiles/links no longer than 90 days after event end unless a specific approved hold requires them. Earlier deletion requests follow the approved procedure below. |
| Assignments and attendance | Retain identifiable records up to 90 days after event end for reconciliation, then delete or irreversibly aggregate. |
| Assignment display-name/team snapshots and open-attendance locks | Snapshots follow the 90-day assignment limit and earlier approved subject deletion; remove closed locks immediately and remove remaining locks during approved event closeout. |
| Incident records | Restricted review within 30 days after event end; propose a 180-day maximum absent approved safeguarding, investigation, or other hold. Organizer must set a justified duration before launch. |
| Audit and command receipts | Propose 180 days, with pseudonymous actor IDs and minimal metadata. Receipt retention must exceed the supported retry window; reject expired commands instead of replaying them. |
| Diagnostic logs | Propose 30 days; no record bodies, credentials, or incident narrative. |
| Downloaded exports | Named custodian and deletion within 7 days or after approved task, whichever comes first. |
| Backups | Proposed rolling 30-day expiry; document that deletion from the live database does not erase older backups immediately. |
| Browser recovery references | Opaque request metadata only; expire within 24 hours, clear on sign-out/account change, and never retain incident/contact payloads. |
| Deletion, hold and revocation registers | Minimal protected identifiers and effective dates; retain through expiry of all affected recoverable backups, then review/delete unless an approved hold applies. Never retain deleted record bodies. |

Store approved `retentionUntil` values and legal/operational holds through trusted administration. Disable access immediately when appropriate; deletion schedules are a separate mechanism. Include related documents, Auth accounts, copies, exports, and backup expiry in deletion procedures. Restores must reapply a separate deletion/hold register before reopening access.

Personal-data inventory includes Auth email/UID/provider metadata, membership role/scopes/permissions, Rover code/name/team, private contacts, reciprocal UID links, assignment display snapshots, attendance and lock records, incident narrative/reporter/responder references, actor/reason metadata in audit, receipt actor/target IDs and fingerprints, diagnostic identifiers, browser references, exports and every backup copy. Non-personal checkpoint/shift configuration can also contain creator/editor UIDs; remove those identifiers under the audit policy. No unclassified collection may be added without a retention owner and purpose. All periods above require organizer approval; none are represented as legally approved.

Trusted deletion procedure: verify the request and authority; enumerate subject records and copies; record any specifically authorized hold; disable access and unlink identity where required; remove private/profile values and assignment display snapshots; delete expired operational records or replace them with non-identifying aggregate counts. For retained incidents/audit, remove unnecessary names and unlink actor references when permitted, retaining only the approved evidential minimum. A stable hashed ID with an available mapping is pseudonymous, not anonymous. Delete mapping keys when irreversible anonymization is approved; suppress small groups or identifiable narrative in aggregate exports. Retain a minimal protected deletion marker so restored backups cannot resurrect data. Record job counts/errors without payloads, retry incomplete pages, verify results, notify export custodians, and track backup expiry. Holds must have an owner and review date, not an indefinite default. This utility remains privileged; ordinary users cannot erase history.

Do not collect attachments, continuous location, biometrics, national identifiers, medical details, or attendee identity records in MVP. Avoid names or private data in URLs and log labels. For accidental sensitive incident content, allow only a designated trusted redaction procedure with a minimal audit record. Ordinary append-only history is not a reason to retain sensitive data forever.

## 9. Mobile and AWS evolution

Expo later consumes the same event memberships, service contracts, command receipts, and database authority. Share domain models, runtime validation, and pure calculations. Keep DOM/CSS, navigation, session persistence, device APIs, and network adapters platform-specific. A separate mobile Firebase app registration does not mean a separate backend.

Choose Firebase JS SDK versus React Native Firebase after testing the needed persistence, authentication, and native integrations. Expo documents both options; React Native Firebase needs a development build rather than Expo Go. Do not assume browser cache behavior carries over to mobile. [Expo Firebase integration](https://docs.expo.dev/guides/using-firebase/)

AWS introduction is optional and should follow a demonstrated requirement. Initially an AWS integration may consume an approved export or perform an isolated task while Firebase remains the authority. Never put AWS credentials in clients. Version integration payloads and define ownership of any derived data.

If migration is justified after the event:

1. Inventory query/index patterns, authorization, identities, realtime listeners, functions, audit and retention behavior. Choose an AWS data store based on those needs, not the repository name.
2. Implement the same service contracts behind an AWS API. Port domain validation and authoritative commands; replace Security Rules with equivalent server authorization and test the same denied operations. Realtime subscriptions need an explicit replacement.
3. Retain Firebase Authentication initially if useful: a trusted API can validate Firebase ID tokens, with signature, issuer, audience, expiry, and revocation requirements tested. Moving identity to Cognito is a separate project with ID mapping and a verified sign-in/password migration plan. [Firebase token validation](https://firebase.google.com/docs/auth/admin/verify-id-tokens)
4. Rehearse a versioned export/import into isolated AWS staging. Preserve stable IDs, timestamps, relationships, audit metadata, deletion/hold state, and record counts; validate representative queries and privacy rules.
5. Use a scheduled write freeze for final export, validation, and cutover of both web and mobile. Fence old client writes with source rules/command checks and minimum supported client configuration. One system accepts authoritative writes at a time.
6. Before accepting AWS writes, rollback can restore Firebase service. After AWS accepts writes, freeze again and reconcile/export new writes before any rollback. Keep the old database read-only until validation and retention decisions permit retirement.

This design reduces migration reach into UI code. It does not make identity, query, authorization, or data migration an adapter-only change. Avoid building an unused AWS adapter, event bus, generic repository framework, or dual-write pipeline before a real need exists.

## 10. Request recovery, freshness and shared devices

Before submitting a mutation, allocate one random request ID for that user intention and freeze its in-memory payload. Disable repeat submission while pending; transient retries reuse the ID and payload. A create operation such as an incident uses that ID as its stable document ID. Updates carry expected revision and `lastMutationId`. Coordinated commands atomically write the receipt with state and audit; receipt fingerprints must not contain plaintext private fields. Server-only receipts are exposed only through an authenticated recovery command, not direct client reads.

Store at most an opaque request ID, operation kind, creation time, and opaque environment/event/account scope in sessionStorage for 24 hours. This is a narrow exception for recovery metadata, not a persistent offline queue. Never store names, contacts, incident text, credentials, command arguments or full response records. Treat even these references as private metadata; scope them to the current authenticated identity, validate them as untrusted input, and clear them on sign-out/account change. sessionStorage normally survives reload but not closing the tab; losing it must not cause automatic resubmission.

Recovery protocol:

1. After reload, sign-in or interruption, resolve session/membership, then look up the saved ID. `RequestRecoveryService` returns only `committed` with minimal target/revision reference, `not-found-at-server`, or `unavailable`; never infer success from a local snapshot. Revoked users receive no operational result.
2. Callable commands use a narrow `recoverOwnRequest` operation; list only the caller's last 24 hours of minimal outcomes when references were lost, with a small limit and cursor. All state/receipt writes remain transactional; result access rechecks current target scope. Existing audit visibility does not grant access to other users' receipts.
3. Direct Firestore operations reconcile against the server audit ID and target revision. Rules permit enabled actors to get their own minimal audit outcome and query own recent outcomes (`actorUid`, time bound, maximum 20 per page); ordinary users still cannot browse event-wide audit. Known incident IDs can also be read through own-report permissions. If the selected audit pattern cannot support this cleanly, use the narrow callable alternative from section 5.
4. An absent receipt/audit at a moment in time is not proof that an in-flight write cannot finish. Keep the outcome unknown until the original attempt is reconciled. A retry with the same ID must return the original result or fail safely on the existing audit/expected revision, then reconcile. Never regenerate a request ID in an automatic retry path.
5. If tab references or the payload are lost, recover recent outcomes and show authoritative current records before permitting a newly confirmed intention. Do not reconstruct and send a private payload from browser storage. After the supported 24-hour retry interval, require review; do not automatically replay an expired command. Clock-skew errors prompt correction/review, not silent ID replacement.

This prevents duplicate execution of the same request, not every semantically similar report deliberately submitted under different IDs. A fresh incident submission after an unknown result requires checking own recent reports and explicit confirmation. No content-based deduplication service is needed for MVP. Cross-tab or mobile concurrent edits remain protected by server revisions and natural assignment/attendance constraints.

| Indicator | Meaning and implementation requirement |
| --- | --- |
| Connecting | No server-confirmed result yet; do not display a confirmed zero. |
| Server-confirmed snapshot | Last observed server-origin snapshot for this query, with observation time; does not promise continued connectivity. |
| Cached / freshness unknown | Cached snapshot, listener failure, or uncertain backend contact; display the last confirmed observation separately from record `updatedAt`. |
| Offline suspected | Browser signal or failed request suggests lost connectivity; do not equate it with verified service outage. |
| Pending save / outcome unknown | Optimistic local data or lost acknowledgement; excluded from confirmed coverage totals and never labeled delivered. |
| Confirmed saved | Write acknowledgement or authoritative request outcome confirms the request. |

Adapters subscribe to metadata changes and distinguish `fromCache`/pending writes from server confirmation. A silent listener is not a heartbeat. No periodic database writes are added to prove freshness. After reconnect, obtain server confirmation for relevant queries before clearing warnings; compose dashboard freshness from all required inputs. If a provisional freshness age threshold is used, organizers must approve it against venue tests rather than assume every quiet query is disconnected.

On sign-out/account change, block protected rendering immediately, unsubscribe all listeners, cancel/discard in-flight UI callbacks with a session-generation guard, clear React/query caches and drafts, remove scoped recovery references, and sign out Auth. Tear down/recreate the Firebase data client as needed so prior in-memory records cannot appear in another session. Other open tabs must independently clear their application state through a payload-free sign-out notification; session-scoped Auth alone is not an all-tab logout mechanism. Pending writes may already have committed and cannot be represented as cancelled: warn before leaving, preserve authoritative server outcomes, and reconcile only after the original identity returns. Do not cache API/record responses in a service worker. Test browser back navigation, tab duplication, account switching and listener callbacks after sign-out. Downloaded files remain the custodian's responsibility. Immediate remote access revocation requires the trusted membership/account procedure, not local logout alone.

## 11. Attendance and handover protocol

At most one attendance record per Rover may be open across the whole event, even across adjacent shifts. `recordAttendance` reads/writes `openAttendance/{roverId}` and the attendance record in the same transaction. Check-in fails with a resolvable conflict if a different open record exists. Checkout clears only a matching lock. A repeated command is reconciled through its receipt; arbitrary client writes to locks are denied. Read the relevant membership, assignment and revisions in the transaction so simultaneous check-ins cannot both succeed.

Shift end does not fabricate a checkout. An open record whose shift has ended is shown as overdue in HQ coverage and the authorized leader view, alongside current-shift shortages. It is not counted as confirmed staffing for a new shift. The outgoing Rover can record actual checkout; their leader can record it within checkpoint scope; HQ/admin can correct an unresolved record. A missed checkout blocks new check-in until the previous duty is closed or an authorized correction atomically closes the old record and opens the new one. No exception permits two open records.

For late relief, HQ contacts the checkpoint by the manual fallback channel, confirms who is actually present, and explicitly records continued presence, closure or reassignment. A handover is verified outgoing checkout plus incoming check-in, not a timer. Do not claim continuous coverage from a planned handover. Organizer approval is required for early/late check-in windows and the escalation threshold; use synthetic configurable values in development.

Corrections require HQ/admin authority, current revisions, an approved reason code, the observed effective time if known, server recording time, original and corrected states/times, and minimal actor history. Reject impossible chronology and unexplained overlap. Unknown effective times are explicitly marked unknown; do not invent shift-end timestamps. A leader may perform ordinary scoped checkout but cannot backdate or erase history. An HQ correction command updates old/new attendance and lock atomically and returns a recoverable receipt. Manual-source references use non-sensitive form/sequence IDs.

## 12. Approval and readiness boundary

Proposed engineering policies above permit synthetic local development; they are not approvals of organizer operations. Before real-data staging/production, organizers must approve contact grants, profile/recovery ownership, schedule and attendance windows, retention/holds, region, cost budget, manual fallback and tested recovery objectives. The release go/no-go is January 10, 2027; the implementation plan owns estimates and the Firebase guide owns cost scenarios and recovery runbooks. Future native and AWS adapters must preserve these outcomes, identity and attendance invariants, revocations, privacy controls and cleanup semantics.
