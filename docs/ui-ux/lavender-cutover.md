# Lavender public cutover

## Active ownership
The 26 historical canonical public templates plus the noindex request form are mapped to the 27 Lavender page templates. The public route manifest is the inventory. The active renderer must never silently fall back to the previous design.

## Legacy dependencies and deletion gate
The old templates remain temporarily available for rollback and existing legacy regression checks. Do not delete the old tree until the active release gate passes and screenshots have been inspected. Preserve permanent .html redirects independently of the old presentation.
The following are shared functional dependencies, not an instruction to retain the old visual shell: inquiry submission runtime (assets/js/app.js), analytics module, favicon, SEO and runtime configuration partials, and service illustration assets. Audit transitive references from Wagtail content, portal, control, tests and deployment before moving or deleting them. Do not delete customer data or database models.

## Release gates
- Hosted active Django tests: route coverage, single Lavender shell, canonical metadata, service selection and 404.
- Axe audits on all 27 public routes, desktop/mobile.
- Active visual captures with runtime, missing asset, shell and overflow checks.
- Existing Lighthouse thresholds, unchanged.
- Production deployment checks confirm the Lavender marker instead of HTTP status alone.
- Review screenshots and reconcile overlapping PR #90 before merge. No production deployment is authorized by a passing source check alone.

## Remaining
Review service and article CMS ownership (PR #88) separately. Policy content requires approved actual business terms. Final legacy deletion requires a passing active gate and an explicit migration of legacy-only test/deploy contracts. The production runner status and deployed revision must be verified.

## Functional asset isolation
The active public contact/request pages now use Lavender's dedicated inquiry module, preserving the existing Django endpoint, CSRF form data, validation, duplicate-submission protection and success reference without legacy mock local storage or visual code. The active analytics module, favicon and reused service illustrations are under public_preview/shared. Assets copied by existing Git blob SHA retain byte identity; legacy locations remain temporarily for rollback and legacy-only tests. The legacy code is not loaded by the active pages. Final deletion still requires a passing release gate and removal of the old contracts.

## Final cutover candidate
This stacked branch removes the 26 retired page templates, former base/families, visual-only components, legacy CSS/JS directories and legacy-only transformation/test contracts. The active 27 public pages are unconditional, and the old environment flag cannot restore the previous presentation. The original code remains in Git history for rollback. Non-presentation content assets are retained pending a separate reference audit; no CRM, admin, portal or content models are deleted.

Old cinematic and source-structure QA is replaced with active shell ownership, asset resolution, named URL/redirect, accessibility, visual and browser interaction checks. The prior #91 branch retains the old regression suite and must be validated before this stacked removal is merged. No production deployment until the active branch is green, reviewed and the parent PR reconciled.
