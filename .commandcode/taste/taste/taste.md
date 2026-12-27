# Taste
- In date/deadline calculations, prefers plain calendar days ("días calendario"/corridos) over business-day logic that skips weekends and holidays. Confidence: 0.75
- In payment-term calculations, treats each 30-day block as one calendar month so the day-of-month is preserved (19-dic + 30/60/90 → 19-ene/19-feb/19-mar), with leftover days added separately. Confidence: 0.7
- Date baselines ("today", signed-at) must be resolved in Colombian local time (America/Bogota), not server/UTC date. Confidence: 0.7
- Prefers reusing existing shared components/helpers from elsewhere in the app (e.g., use the proposal's signature component in the design-approval screen) instead of writing a new, simplified duplicate implementation. Confidence: 0.75
- In item-selection forms, wants the selected item's detail/edit form to expand inline inside that same item row rather than being rendered as a separate section at the bottom of the form. Confidence: 0.65
- Prefers lists not to render every item: show at most ~5 rows, and when searching show only the first 5 matches. Confidence: 0.6
- When a create form is opened from an existing item (e.g. "register expense" on a budget line with no expenses yet), wants that item's data (product/concept, unit, quantity, unit price) pre-filled directly in the form so the user only adjusts the actual values instead of retyping them. Confidence: 0.6
- Domain model for costing: the signed budget is the target/baseline ("meta") and the cost/expense section holds the real ("real"); price differences (cheaper, equal, or pricier for the same product) are captured in actual spend and variance, not by editing or deleting the budget base line. Confidence: 0.7
