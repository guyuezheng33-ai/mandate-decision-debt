items = {
 'name': ('Mandate — Authority Audit for Jira', 60),
 'tagline': ('Who approved this — and is that approval still valid?', 130),
 'summary': ('Mandate audits the authority behind each Jira work item: who authorised it, in which record, when, and if it still holds. A deterministic 0–100 debt receipt; missing, stale, unscorable evidence stay separate. Read-only, no model in scoring.', 250),
 'h1-title': ('One receipt: who, when, which record, still valid', 50),
 'h1-sum': ('Every issue opens with an authority receipt instead of a dashboard: authorised by, approved on, recorded in, and whether the approval still holds. Stale authority prints the days unconfirmed.', 220),
 'h2-title': ('Unknown is not clean — evidence stays separate', 50),
 'h2-sum': ('No record at all is reported as NO RECORD; unreachable evidence returns NO SCORE and names the missing scope. The app never paints a project green for data it could not see.', 220),
 'h3-title': ('Six checks you can take apart and re-add up', 50),
 'h3-sum': ('Expand the receipt to six criteria, each marked counted, clear, or not judged with its weight. The weights that counted must sum to the score on screen, so the number can be audited rather than trusted.', 220),
}
for k, (v, lim) in items.items():
    n = len(v)
    print(f'{k:10} {n:3}/{lim} {"OK" if n <= lim else "OVER"}')
