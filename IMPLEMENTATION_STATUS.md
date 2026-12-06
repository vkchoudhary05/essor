# ESSOR implementation status

This checklist records the repository audit performed on 2026-12-06 and is deliberately conservative: an item is marked verified only when it has an automated or local execution result.

## Architecture map

| Module | Existing functionality | Frontend | API / backend | Storage | Status / required work |
|---|---|---|---|---|---|
| Public site | Marketing, standards directory, service/course catalogue, contact and enquiry forms | `pages/*`, home/common components | services, courses, CMS and enquiries routes | Catalogue/CMS/enquiry were JSON; MySQL repository now used by converted services | Import seed data before production; remove UI demo reads |
| Authentication | Password login and signed bearer token code | `LoginPage` | `auth.service`, `auth.middleware` | MySQL credentials and user records | Needs bootstrap/provisioning and automated tests |
| Organizations/sites | Create/list organization and add site | `AdminOrganizations`, client portal | `organization.*` | JSON aggregate | Converted to MySQL aggregate; tenant filtering added |
| Visits | Schedule, checklist/report, technical review | `AdminVisits`, consultant portal | `visit.*` | MySQL aggregate | Converted; portal still needs direct API integration |
| CAPA | Create, evidence metadata, review/close | `AdminCAPA`, client portal | `capa.*` | MySQL aggregate | Converted; evidence is metadata only, no binary file upload |
| Training | Courses, sessions, enrollment, attendance, assessment, certificate issuance | admin/trainer/participant portals | `training.*`, `catalog.*` | MySQL aggregate | Converted; issuance saves session and certificate in one transaction; portal integration remains |
| Certificates | List, public verify, revoke, PDF client generation | `AdminCertificates`, verify page | `certificate.*` | JSON | Converted to MySQL aggregate; organization field needs normalized ID for strict client filtering |
| Enquiries | Public submission, status, note, assign, CSV export | Contact, modal, admin | `enquiry.*` | JSON | Converted to MySQL aggregate; add tests and spam protection/CAPTCHA at edge |
| CMS | Global copy and contact/legal content | `AdminContent` | `cms.*` | JSON | Converted to MySQL record; import required |
| Audit logs | Read trail | `AdminAuditLogs` | `auditLog.*` | Split JSON/MySQL | New converted operations log to MySQL; remaining JSON services do not |
| Dashboard/reporting | Counts, CSV/PDF browser exports | admin and portals | `stats.*` | MySQL aggregate queries | Backend stats converted; PDFs remain client-generated, not stored |
| AI chat | Gemini plus hard-coded knowledge fallback and conversation history | `FoodSafetyAiAdvisor` | `ai.*`, `chat.service` | MySQL or JSON fallback | Must remove JSON fallback and add abuse controls/consent/retention policy |
| DB administration | Status/test/sync/schema download | admin API docs | `db.routes`, two incompatible DB managers | mixed | Credentials test endpoint must never be exposed except super-admin; duplicate manager must be consolidated |

## Priority dependency order

1. Back up legacy `.data`, run additive MySQL migration, then run a dry legacy import and reconcile counts/IDs.
2. Provision users/password hashes through a one-time bootstrap process; do not retain seeded/demo credentials.
3. Convert visits, CAPA, sessions, certificates issuance, stats, documents and notifications to MySQL; use transactions for multi-record transitions.
4. Replace every `StorageService` operational read/write in pages and portals with `BackendApiService`, then remove production fallback paths.
5. Add real file object storage with malware/type/size checks and signed download authorization.
6. Add route/API/integration tests against disposable MySQL, then deployment hardening and load/security testing.

## Verified during this pass

- Backend TypeScript compilation: passed after the initial MySQL/RBAC changes.
- Frontend production build: blocked in the current restricted environment because Vite/esbuild cannot read its configuration directory; it has not been represented as a product failure.

## Current blockers

- No MySQL credentials or disposable MySQL instance are available in this workspace, so migration/import and API persistence cannot be executed safely.
- No object storage, mail, CAPTCHA, or Gemini production credentials are available.
