# Firebase setup and operating guide

Status: future setup instructions, prepared November 26, 2026. No Firebase projects, credentials, SDK modules, Rules, Functions, or deployment configuration were created as part of this documentation task. Commands and configuration below are examples for a later implementation task; they have not been executed.

Read [architecture](architecture.md) for data paths, request recovery and write ownership, [implementation plan](implementation-plan.md) for sequencing and release gates, and the [review resolution register](architecture-review-resolution.md) for verification status.

## 1. Environment and account ownership

Use an organizer-controlled Google/Firebase account structure with named administrators, recovery access, multifactor protection for cloud operators, and least-privilege project IAM. Do not make a volunteer's personal account the only owner.

| Environment | Project selection | Data and purpose |
| --- | --- | --- |
| Local development/test | `demo-jamboree-security` emulator-only project ID | Synthetic users and records; no real project required for emulated features |
| Optional shared development | Dedicated real development project | Synthetic collaboration only; never a fallback for local mode |
| Staging | Dedicated real staging project | Synthetic deployment and acceptance testing |
| Production | Separate organizer-owned real project | Only approved event accounts and records after launch readiness |

Real project IDs must be chosen and recorded during setup; names in this guide are not resources that already exist. Within each environment, web and later mobile use the same Firebase project and operational data. Project aliases are convenience labels, not security boundaries. Use an explicit project selection in every seed, test, or deployment command.

Start locally with Auth and Firestore emulators. Real projects may use Spark for supported early features, but deployed Cloud Functions require a billing-enabled Blaze project. Review current service quotas and regional pricing when setting up staging and production. Do not depend on an assumed free tier for the event. [Firebase pricing plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)

## 2. Preparation during implementation

1. Keep Node 24 for the repository and confirm the chosen Firebase CLI version supports it. A Functions runtime is configured separately; select a currently supported runtime when Functions are introduced.
2. Install the browser Firebase SDK only into the web application when M1 begins. Add a root development-only Firebase CLI and test dependencies when workspace setup is introduced; pin versions through the lockfile.
3. Check the current emulator Java requirements before installing a JDK. Use a maintained compatible JDK and document its version in developer setup. [Emulator installation](https://firebase.google.com/docs/emulator-suite/install_and_configure)
4. Initialize Auth/Firestore/Hosting emulator configuration from the repository root. Choose reviewed Rules and index files under `firebase/`; never accept permissive test rules for a real environment.
5. Add `functions/` and its emulator only when a command in the write-ownership table needs trusted server execution. Do not initialize unused Firebase products, Extensions, Storage, Analytics, or background jobs.
6. Introduce `packages/domain` for the first shared schemas. Ensure later Functions builds include its compiled code/package dependencies in the deployable artifact; a local workspace symlink alone is not a cloud deployment strategy.

The intended initial root configuration is illustrated below. Adapt it during implementation; it is not currently present in the repository.

```json
{
  "firestore": {
    "rules": "firebase/firestore.rules",
    "indexes": "firebase/firestore.indexes.json"
  },
  "hosting": {
    "public": "apps/web/dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [{ "source": "**", "destination": "/index.html" }]
  },
  "emulators": {
    "auth": { "host": "127.0.0.1", "port": 9099 },
    "firestore": { "host": "127.0.0.1", "port": 8080 },
    "hosting": { "host": "127.0.0.1", "port": 5000 },
    "ui": { "enabled": true, "host": "127.0.0.1", "port": 4000 },
    "singleProjectMode": true
  }
}
```

When needed, add `functions.source: "functions"` and the Functions emulator on loopback port `5001`. Do not reference a Functions source directory before its package, build, runtime, and tests exist. Emulator ports are proposed local defaults, not deployed endpoints.

After configuration and dependency installation in a future task, the local startup command would be:

```sh
firebase emulators:start --project demo-jamboree-security --only auth,firestore,hosting
```

Add `functions` to `--only` when command tests need it. The Hosting emulator serves the built web bundle, so create a local build first; during normal development Vite may run separately against the same backend emulators. CLI command examples assume the pinned CLI is on the task's PATH.

Bind emulators to loopback initially. Testing on a physical phone requires an explicitly configured reachable development host and deliberate network exposure; `localhost` on a phone refers to the phone. Do not expose emulator ports to public networks.

## 3. Browser configuration and emulator isolation

Proposed local variables for the future `apps/web/.env.local`:

```dotenv
VITE_APP_ENV=local
VITE_BACKEND_MODE=emulator
VITE_FIREBASE_PROJECT_ID=demo-jamboree-security
VITE_FIREBASE_DATABASE_ID=(default)
VITE_FIREBASE_API_KEY=demo-local-key
VITE_FIREBASE_AUTH_DOMAIN=demo-jamboree-security.firebaseapp.com
VITE_FIREBASE_APP_ID=demo-local-app
VITE_FIREBASE_FUNCTIONS_REGION=CONFIGURE_WHEN_FUNCTIONS_ARE_ADDED
VITE_AUTH_EMULATOR_URL=http://127.0.0.1:9099
VITE_FIRESTORE_EMULATOR_HOST=127.0.0.1
VITE_FIRESTORE_EMULATOR_PORT=8080
VITE_FUNCTIONS_EMULATOR_HOST=127.0.0.1
VITE_FUNCTIONS_EMULATOR_PORT=5001
VITE_ACTIVE_EVENT_ID=jamboree-2027-demo
```

These names are a proposed contract, not variables already read by the application. Match the Functions region to its later local/cloud configuration; it is not needed before Functions exist. Supply hosted values per environment and commit a placeholder-only `.env.example` during implementation. The current root ignore file already excludes environment files while permitting `.env.example`.

The Firebase composition module must:

- Validate environment values and enum modes at startup; fail on missing or contradictory values.
- Require a `demo-` project ID in emulator mode. Reject production IDs, unexpected hosts, and unconfigured service emulators; never silently switch to cloud endpoints.
- Connect Auth and Firestore emulators before any service call, and Functions before any command call. Guard initialization against duplicate hot-reload connections.
- Use explicit live configuration only for hosted staging/production. A local web build must not become a production client merely because an emulator flag was omitted.
- Configure session-scoped Auth persistence and memory-only Firestore caching before use. Do not enable persistent database caching globally.
- Display the environment and synthetic-data badge on local/staging screens. Keep Auth emulator warnings visible.

A demo project ID and complete emulator wiring reduce the risk of accessing real resources. Seed tools must additionally verify their project ID and `FIRESTORE_EMULATOR_HOST` / `FIREBASE_AUTH_EMULATOR_HOST` before initializing Admin SDK access. Test with an emulator stopped: requests should fail locally, not reach a real project. [Emulator project selection](https://firebase.google.com/docs/emulator-suite/connect_and_prototype)

Firebase web configuration identifies the project and is visible to users; it is not an authorization secret. Restrict keys appropriately and enforce Rules, membership, and service protections. Never put service-account keys, Admin SDK credentials, AWS keys, or private server secrets into a `VITE_*` variable. Prefer managed credentials for deployments and server runtimes. [Firebase API keys](https://firebase.google.com/docs/projects/api-keys)

## 4. Real project setup

Perform this only during the relevant implementation milestone, after owners and environment names are agreed.

1. Create the separate staging and production projects; register the web app in each. Record IDs, owners, recovery access, billing contacts, and project aliases in the operating record.
2. Choose Firestore database location before creating data. Confirm latency from the venue, data-handling requirements, service availability, and costs. Co-locate Functions appropriately; do not assume Auth, Hosting and Firestore all have identical region controls.
3. Select Firestore Standard edition/native document operations for this design, subject to checking current Firebase terminology and availability. Start with production/deny rules and deploy reviewed event-scoped Rules; do not use open test mode.
4. Enable only the required Authentication provider. Begin with organizer-provisioned email/password accounts and password-reset delivery; no public event membership enrollment and no phone/SMS flow by default. Hiding signup UI does not disable Firebase account creation APIs. Enforce denied operational access for every account lacking an enabled trusted membership. If organizers require account creation itself to be restricted, choose and verify supported provider/project controls before launch; do not assume that restriction exists. No public signup ever grants a role or Rover link.
5. Configure authorized domains, reset/verification action URLs, email templates, and support identity for each environment. Confirm ownership of recovery addresses before account distribution. Do not send real emails from automated fixture tests.
6. Create the initial administrator through a controlled one-time Admin SDK utility, with an explicit project allowlist and recorded operator. An Authentication account alone must not grant membership. Do not allow the first public signup to become administrator.
7. Apply Firestore Rules and indexes. Test them in emulators first, and verify real indexes reach ready state in staging before releasing dependent clients.
8. Add billing, budget controls, alerts, monitoring, and backups as required. Introduce Functions only at their first milestone and verify build artifacts, runtime IAM, region, authentication and input checks.
9. Configure Hosting domains and SPA fallback. Add tested security headers, a compatible Content Security Policy, short/revalidated HTML caching, and long immutable caching for content-hashed assets. Verify Auth and Firebase network connections still work with those headers.
10. Evaluate App Check in staging as an additional abuse control. Observe legitimate traffic and account for browsers/native clients before enforcement; it does not replace user authorization.

Firebase Auth user administration is privileged work. Account creation, disablement, password recovery, and application membership must be coordinated; membership disablement should immediately deny new operational backend access even while a token is still valid. [Admin user management](https://firebase.google.com/docs/auth/admin/manage-users)

## 5. Rules, commands, and synthetic fixtures

Rules start by denying everything. Add explicit event-level membership and resource checks using the architecture's role matrix. Client-side schemas improve feedback but never replace Rules validation. Reject unknown fields, invalid types/ranges, changed ownership, forged actors, incorrect timestamps and revision jumps.

Use separate Rules paths for operational Rover fields and private contact data. Queries must be authorized by their possible results, not filtered after download. Deny all client writes to memberships, profiles, identity links, assignments, attendance, open-attendance locks, receipts, and published schedule fields. Profile administration initially uses trusted utilities, then narrow commands if needed. Coordinated commands use the Admin SDK and repeat authorization and validation because client Rules do not protect privileged SDK writes. Private-contact reads require enabled membership and own linked record or the explicit administrator/HQ `privateContactsRead` grant; role alone is insufficient.

For checkpoints, staffing requirements, and allowed incident changes, validate the target and its new append-only audit record together. Include tests for missing audit, standalone/forged audit, replay, actor mismatch, immutable field change, stale revision and cross-event writes. Stay within Rules document-access limits for each operation; avoid large multi-record batches. Never solve a failed legitimate query by broadening access to the collection.

First time-box a checkpoint/audit proof to 8–12 hours. If the rules are not clear and complete in that budget, use a narrow audited command for the affected operations. Keep direct authorized reads. This fallback changes transport, not permissions or audit guarantees. Add own-minimal-audit outcome reads with actor/time/limit constraints for direct-write recovery; do not grant all members event-wide history access. Server-only receipts remain accessible solely through authorized own-outcome recovery commands.

Create fixtures with deterministic IDs and a repeatable generator seed. Include approximately 300 fictional Rover records, each role, disabled/missing memberships, 16 fictional checkpoints as a starter scenario, non-overlapping shifts, staffing shortages, overnight windows, incidents and correction history. Use reserved synthetic addresses such as `rover001@example.test`; passwords are test-only and must never be reused for real accounts.

Local seeding defaults to the demo emulator and refuses any real project. A separate explicitly targeted staging-seed mode may allow only the agreed staging ID after inspection. Production provisioning is a different utility/workflow; fixture scripts must reject the production ID. Emulator exports can aid repeatability but are not a Firestore production backup format. Keep generated exports, emulator state and debug logs out of Git; version only intentional synthetic fixture inputs.

Before writing tests or scripts, define the maximum supported command-retry interval. Proposed initial value: 24 hours. Retain request receipts longer, and reject older requests at the trusted command boundary; a deleted receipt must not allow an old mutation to execute again. Validate request time plausibility and deduplicate by actor, command and input fingerprint as described in architecture.

## 6. Cost controls

| Area | Initial control |
| --- | --- |
| Reads/listeners | Current shift only; subscribe only while the screen is active; share a subscription within the screen; clean up on navigation, sign-out and scope change. |
| Rover screens | Query own bounded duties, not the event roster. |
| Incident history | Paginate with cursors; no always-on entire-history listener. |
| Writes | No polling writes, frequent heartbeat records, or global counters on every view. Include audit/receipt overhead in estimates. |
| Indexes | Add only measured query requirements; exempt unused large text fields from indexing where appropriate. |
| Functions | Start with zero minimum instances, bounded maximum instances, short timeouts, and tested concurrency. Raise limits from evidence; caps must still accommodate event peaks. |
| Hosting | Optimize asset size and cache content-hashed assets; avoid large unused media. |
| Logs | Structured codes/request IDs, sampling for routine traffic, bounded retention; no sensitive payloads. |
| Exports/backups/deletion | Budget storage, operations, retention and restore exercises explicitly. |
| Abuse | Membership checks, input/result limits, appropriate key restrictions, App Check where suitable, and practical per-actor controls on privileged commands. |

Realtime listeners and reconnects can incur additional billed reads; dependent Rules checks, index reads, writes, storage, functions and data transfer also matter. Estimate from measured staging behavior and current regional prices rather than user count alone. [Firestore billing](https://firebase.google.com/docs/firestore/pricing)

Set an organizer-approved monthly/event budget with notifications at 50%, 80%, and 100%, sent to named people who can respond. Alerts-only budgets do not cap charges. Current Firebase guidance also describes service-specific spend caps for certain services, including Cloud Functions; check availability and consequences during setup. Such a cap can pause a critical service and does not provide a global Firestore/Hosting spending ceiling. Agree an operational response before enabling automatic cutoffs; do not automatically disable event-wide billing at an arbitrary threshold. [Budget alerts and spend caps](https://firebase.google.com/docs/projects/billing/avoid-surprise-bills)

Review usage daily during rehearsals and the event, plus after releases or unusual reconnect bursts. The response to an anomaly should identify the responsible query/command first, then disable or limit nonessential activity without silently stopping core staffing operations.

### Cost scenarios for approximately 300 users

These are synthetic seven-day workload assumptions, not approved requirements, measured forecasts or confirmed prices. All three include 300 accounts; concurrency and usage differ. Quantities are gross before free quotas, which must be modeled per billing day and eligible database. Region, currency, service rates and approved budget remain pending. Do not call the resulting operation subtotal a whole-project estimate.

| Assumption / event quantity | Low | Expected planning case | High / reconnect stress |
| --- | --- | --- | --- |
| HQ/leader sessions observing coverage | 5 | 20 | 40 |
| Shift loads per day | 1 | 3 | 3 |
| Initial-query/reconnect multiplier | 1 | 2 | 6 |
| Base coverage reads: sessions × 600 assignment/attendance documents × loads × 7 × multiplier | 21,000 | 504,000 | 3,024,000 |
| Total read-operation allowance, including updates, Rover views, recovery, audit, transaction and Rules lookups | 200,000 | 1,000,000 | 5,000,000 |
| Writes including assignments, attendance, locks, audit and receipts | 40,000 | 120,000 | 400,000 |
| Deletes including lock clearing and planned cleanup allowance | 5,000 | 15,000 | 50,000 |
| Callable invocations, including recovery and retries | 10,000 | 30,000 | 100,000 |
| Hosting transfer allowance | 1 GiB | 5 GiB | 20 GiB |
| Database plus index size allowance | 0.1 GiB | 0.5 GiB | 1 GiB |
| Log ingestion allowance | 0.1 GiB | 0.5 GiB | 2 GiB |

The base assumes 300 assignment and 300 attendance documents even for scoped leaders, deliberately overestimating their initial view. Total allowances are planning headroom, not derived measurements. Measure and replace them in staging. Backup accumulation spans the 30-day retention tail; seven days of event traffic does not bound the whole bill. Add pre-event staging, rehearsal and post-event retention separately.

Populate a dated rate worksheet after choosing region/currency: `R`, `W`, `D` are prices per 100,000 billable reads/writes/deletes; `F` is invocation price per 100,000; `H` is Hosting transfer per GiB. Gross operation/Hosting components are:

| Scenario | Parameterized cost component, before quotas |
| --- | --- |
| Low | `2R + 0.4W + 0.05D + 0.1F + 1H` |
| Expected | `10R + 1.2W + 0.15D + 0.3F + 5H` |
| High | `50R + 4W + 0.5D + 1F + 20H` |

For every scenario add Functions CPU/memory/runtime and build/artifact storage, Firestore/index storage and index-read charges, database egress, Hosting stored assets, log storage/ingestion, daily backups and one restore exercise, Auth charges if applicable, tax/currency conversion and a separately approved contingency. Backup cost uses retained GiB-days, not just the live database size. Invocation count alone does not price compute. Use current official [Firestore billing](https://firebase.google.com/docs/firestore/pricing) and [Firebase pricing](https://firebase.google.com/pricing), recording rate date, location, quotas and assumptions. No monetary total is confirmed until those inputs and measured operation mixes are available; selecting a budget is an organizer dependency, not a blocker to emulator-only development.

## 7. Testing, deployment, and rollback

Local tests use the demo project ID and emulator endpoints. Add future scripts for domain tests, Rules tests, command integration and browser workflows; do not document them as existing npm commands until implemented. CI must fail if an emulator-required test lacks an emulator connection.

During implementation, `npm --prefix apps/web run lint` and `npm --prefix apps/web run build` remain available scripts. A build writes output and is appropriate for implementation/CI, but was not run for this documentation task. Add the shared package/Functions build order to CI when introduced.

Staging deployments require reviewed source, passing checks, compiled shared/backend artifacts, a staging-specific web build, and an explicit staging project ID. Preview Hosting URLs must use staging Firebase configuration; a preview URL alone does not isolate its backend.

Production release steps:

1. Confirm organizer approval, privacy prerequisites, current backup and release owner. Record the exact reviewed source revision and build configuration.
2. Verify target project ID, Firebase aliases, region, domain, and configuration. The CLI selection does not rewrite a web bundle's embedded Firebase project values.
3. Deploy compatible Rules/indexes and required Functions, then wait for index readiness and verify permissions before enabling clients that depend on them. Keep data migrations explicit and reversible where practical.
4. Deploy the matching Hosting artifact, smoke-test authorized and denied operations, and watch errors, usage and command acknowledgements.
5. Record versions of Hosting, Rules, indexes, Functions and schema changes together. Roll back only to a combination compatible with current records and supported mobile clients.

Do not include unconditional production deploys in generic local scripts. A Hosting rollback does not undo database writes, Rules, Functions, memberships or Auth changes. Stale tabs and installed mobile versions must be considered during contract changes; preserve backward compatibility or explicitly block unsupported mutations with a tested upgrade path.

## 8. Connectivity and support configuration

Session-scoped Auth and memory-only Firestore cache are the default. Show cached/stale data, pending writes, unknown outcomes, and confirmed saves distinctly. Monitor actual backend contact rather than treating `navigator.onLine` as an availability guarantee.

MVP has no durable offline write queue or guaranteed offline cold start. Maintain an unsent in-memory incident draft and warn of tab-close loss. Assignments, attendance, and role changes need backend confirmation. Do not describe an unacknowledged incident as delivered; users must use radio/paper fallback for urgent communication during an outage.

Implement the exact recovery protocol in architecture section 10: a 24-hour sessionStorage reference contains only random request ID, kind, time and opaque environment/event/account scope. No command payloads or private values. Same-intention retries retain IDs; direct creates use stable IDs. Callable receipt recovery rechecks the original actor's current authorization. Lost references lead to bounded own-outcome lookup and explicit review, never automatic recreation. A server-confirmed missing result can still race with an in-flight attempt. Test commit/lost response/reload, tab closure, two tabs, expiry, clock skew, later target edits and permission revocation.

Listen to metadata changes; do not treat a cache snapshot or silent connection as fresh confirmation. Show connecting, last server-confirmed snapshot time, cached/freshness unknown, pending/unknown save and confirmed save separately. Optimistic attendance must not enter confirmed coverage counts. On logout, account change or membership rejection, immediately clear protected rendering, drafts, recovery references and application caches; unsubscribe and reject late callbacks by session generation. Notify other tabs without sending record payloads and reset their state independently. Destroy/recreate the data client where needed; a sign-out call alone does not prove data cleanup or cancel an already accepted write. See architecture section 10 for shared-device acceptance rules.

If persistent caching or a PWA is later approved, test device trust, logout and cache removal, session expiry, reconnects, pending write rejection, app-shell updates, and record retention on shared devices. Persistent database caching can survive a sign-out; UI hiding alone does not remove stored records. [Firestore offline persistence](https://firebase.google.com/docs/firestore/manage-data/enable-offline)

Support logs contain environment, build identifier, error code, request ID and non-sensitive target IDs. Exclude passwords, tokens, private contact fields and incident text. Give users a readable recovery action and support reference. Operational staff need a documented process for revoking membership, disabling a lost account, reconciling unknown requests and entering fallback records with provenance.

## 9. Backup, deletion, and privacy checks

Approve region, necessary fields, privacy notice, retention and incident holds before provisioning real people. Retention defaults are in [architecture](architecture.md); they are proposed requirements rather than legal conclusions.

Proposed backup baseline, requiring organizer approval and a timed staging rehearsal: daily managed Firestore backups with rolling 30-day retention, alerting when the most recent successful recovery point exceeds 24 hours. The daily schedule alone is not a guarantee of a 24-hour RPO. For the proposed project-loss recovery scope, also perform a daily managed export, plus an export before destructive migrations, to a restricted same-region recovery bucket in a separately controlled recovery project with 30-day lifecycle expiry. This is an operational backup exception to deferring application file storage, not a user-upload feature. Verify cross-project export/import IAM, record exports' read/storage/transfer costs separately, and test imports into the recovery project. Same-project backups alone do not establish project-loss protection. If organizers defer this additional recovery location/cost, narrow the accepted recovery scope explicitly and do not claim a project-loss target. PITR is optional if organizers require a smaller loss window and accept its cost. Record success/failure and oldest/newest usable points; a configured schedule without a successful backup/export is not protection.

Auth recovery: preserve UIDs via restricted encrypted daily user exports plus an export after bulk provisioning/replacement; keep any required password-hash configuration in a separately protected secret location, never Git or logs. Confirm the chosen export/import method with the supported Auth tooling in staging. If credentials cannot be restored safely, disable restored accounts and use verified reset/reprovisioning before access. Exported credential material has a named cloud operator custodian, 30-day expiry, and no application-user access. Do not export passwords in plaintext. [Firebase Auth import guidance](https://firebase.google.com/docs/auth/admin/import-users)

Keep Auth exports, recovery configuration manifests and necessary recovery secrets in the separately controlled recovery location as well; copies available only inside a lost project do not support project-loss recovery. Confirm the recovery operators can access them without the failed project's credentials. Managed exports require an explicitly configured destination and permissions; validate the chosen cross-project procedure against [Firestore export/import guidance](https://firebase.google.com/docs/firestore/manage-data/export-import).

For every release, retain the reviewed source revision, web/Functions artifacts, runtime versions, Rules/indexes, database ID, region, Hosting and Auth domain/provider configuration, IAM grants and secret references in a restricted configuration manifest. Keep actual secret values in the managed secret store. Record membership/account revocations, identity replacements, deletions and holds immediately in a protected append-only register outside the database being restored; archive it daily to a separate restricted recovery location and verify availability with the backup. Organizer/operator ownership and access to this register must be established. No revoked account may be re-enabled from an older snapshot.

Provisional targets remain RPO ≤24 hours and RTO ≤60 minutes from incident declaration to verified authorized web service, including validation. They are planning targets, not achieved service levels. A project-wide loss and a database-only failure have different recovery scope; measure both and revise targets with organizers if either cannot meet them. Losing up to a day's incidents/attendance is acceptable only with explicit approval and a tested manual reconciliation process.

Restore runbook:

1. Declare incident, name recovery lead, switch operations to the manual fallback, and fence cloud writes from all web/native versions. Preserve available evidence and establish the last known good recovery point.
2. For database loss, restore the managed backup to a new database ID; it does not overwrite the existing one. For project loss, use the verified daily export/import path into the approved recovery project/database instead of assuming an unavailable same-project backup can be restored. Default deny access to the recovery destination. Verify IAM, deploy/test Rules and indexes, reapply retention/TTL policies, and confirm the runtime can target that database. [Firestore backup/restore behavior](https://firebase.google.com/docs/firestore/backups)
3. Where the original project/Auth survives, retain the identity authority. For project loss, provision the approved recovery project/configuration and restore Auth UIDs with the verified import/reset procedure. Do not link recovered people by names alone.
4. Reapply the latest external revocation/deletion/hold and identity-replacement register before enabling access. Validate reciprocal links, lock/attendance invariants, receipts/audit, record counts and key queries. Resolve dangling locks and stale mappings through audited corrections, not bulk unexplained overwrites.
5. Reconcile post-backup manual forms and any trustworthy surviving server outcomes by their source IDs, original observed times and actual recording times. Reuse original request IDs where available, account for missing receipts, and review unknown duplicates before accepting a new write. Never pretend restoration alone recovers later activity.
6. Deploy Functions configured for the recovered database and rebuild web configuration using an explicit `VITE_FIREBASE_DATABASE_ID`; native adapters use the equivalent setting. Test Auth, Rules, commands, queries, recovery and denied users. Fence the old database/commands and require stale clients to refresh; changing Hosting does not redirect old tabs. Keep one authority accepting writes.
7. Obtain operational/data-owner sign-off, reopen gradually, monitor, record actual RPO/RTO and dispose of recovery copies under policy. If reopening fails after new writes, freeze and reconcile them before returning to the previous authority.

The future composition contract must include database ID (initially `(default)`) in addition to project ID. Backups can restore into a named database, so testing only default-database code is insufficient. Validate named-database client/Functions support and any relevant billing implications during M5. A Hosting rollback is a code rollback; a database restore is a separate controlled recovery operation.

Exercise restore into an isolated non-production destination using an authorized process. If a real-data restore test is ever necessary, treat it as a controlled exception with approved access and disposal; routine development and staging remain synthetic. Validate IDs, references, coverage queries, memberships and audit consistency before reopening access. Reapply the deletion/hold register after a restore.

Account deletion is not operational record deletion, and deleting an event document is not recursive deletion of its subcollections. Use a trusted, paginated deletion process covering private records, event records, Auth accounts when appropriate, receipts, exports and backup expiry. TTL can assist routine expiry after holds are considered, but it is asynchronous and does not remove subcollections. Enforce access expiry independently and monitor incomplete cleanup. [Firestore TTL behavior](https://firebase.google.com/docs/firestore/ttl)

Ordinary clients cannot alter audit history; a narrowly authorized retention/redaction process may remove or anonymize records when approved. Record completion without retaining the sensitive content that was removed.

## 10. Future mobile and AWS checkpoints

Register future native applications under the same per-environment backend and test the architecture's role, command and receipt contracts unchanged. Choose the Firebase integration after an Expo proof of concept; do not copy browser persistence assumptions or force native UI into web components.

For AWS integration, keep credentials and privileged calls server-side. For full migration, inventory Firestore-specific behavior and replace it deliberately; changing a project ID or SDK adapter does not migrate authorization, realtime listeners or identities. Rehearse export/import, preserve IDs and retention state, fence old clients, and accept authoritative writes on only one backend. The detailed cutover and rollback plan is in [architecture](architecture.md).
