# Service cards and conversion actions — Lavender

The service catalog remains the sole source for the 18 preview records. The five category pages share one visual card and the catalog retains its compact list variant. Card radius is 12px and dialog radius uses the existing semantic token.

- Existing seven detailed service routes retain their content and URLs.
- Eleven additional explicitly named routes share catalog_service_detail.html. They use approved catalog scope and description, not invented pricing, claims or project evidence. They remain noindex, follow and outside the sitemap pending fuller editorial approval.
- The shared service_request tag uses the managed SiteSettings WhatsApp link, retaining the configured greeting and adding the selected service title. An absent or invalid WhatsApp destination falls back to the existing preselected inquiry form with an accurate label.
- All service detail request buttons use the same tag and component; global contact and request navigation is unchanged. WhatsApp clicks remain analytics only, never an automatically created lead.
- Tests cover 18 canonical destinations, unknown-route 404, managed WhatsApp and fallback, and mobile/desktop preview interactions. Production contact settings must be verified separately.
