# Taste

- In date/deadline calculations, prefers plain calendar days ("días calendario"/corridos) over business-day logic that skips weekends and holidays. Confidence: 0.75
- In payment-term calculations, treats each 30-day block as one calendar month so the day-of-month is preserved (19-dic + 30/60/90 → 19-ene/19-feb/19-mar), with leftover days added separately. Confidence: 0.7
- Date baselines ("today", signed-at) must be resolved in Colombian local time (America/Bogota), not server/UTC date. Confidence: 0.7
- Prefers reusing existing shared components/helpers from elsewhere in the app (e.g., use the proposal's signature component in the design-approval screen) instead of writing a new, simplified duplicate implementation. Confidence: 0.75
