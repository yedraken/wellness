# Audit of the Wellness specification (v2)

Audited 23 December 2026. **Only sections 1 and 2 were available** (confirmed decisions, and the feature tiers). The repository was empty, so the full looped-band table, progression rules and interface sections that v2 mentions have not been audited. If they turn up, compare them with [SPECIFICATION-v3.md](SPECIFICATION-v3.md).

**Verdict:** the idea is sound. Equipment-aware plans, band swaps and a lazy mode reinforce each other. It wasn't ready to build: reminders were missing, sync could have exposed health data, and band progression wasn't defined.

## Had to be fixed first

| # | Finding | Why it matters | What was done |
| --- | --- | --- | --- |
| 1 | No notifications section, and "PWA" can't deliver them | A web page with no server can't reliably show a reminder once it's closed | Same code packaged as an Android app, which uses the phone's own alarms. In a browser, reminders work while the app is open, plus a calendar file |
| 2 | Sync to a GitHub file, but the project repo is public | Weight, food and training would be readable by anyone | The app checks the repo is private before every upload and refuses if not |
| 3 | No limits on reminders | A flood gets muted, and then none of them work | Quiet hours, a daily cap, a switch for each type, and reminders that stop once you've done the thing |
| 4 | "Optimal progression" assumes a known weight | Band tension changes with stretch and brand, so kilos are misleading | A ladder: more reps, then a slow lower, then the next band |
| 5 | "Record-level smart merge" never defined | One device could wipe out another's entries, or bring back deleted ones | Each entry merges alone, newest edit wins, deletions are entries too, clashes are retried |

## Contradictions

| # | Finding | What was done |
| --- | --- | --- |
| 6 | Progression depends on the weights your gym has, but plate maths was in V2.0 | Moved to V1: suggestions only use weights you can load |
| 7 | "Zero-anchor" bands for every muscle, including lats | There's no true pulldown without an anchor. The nearest option is offered, and the app says so |
| 8 | "10-second check-in" plus mood, cooldown, food mirror and hydration around each workout | Everything is optional and none of it blocks starting |
| 9 | Food was an original request, then became a mirror because you have a food app | Day total by default, with a switch to log each food |
| 10 | Muscle volume was in V1.1, but swaps already need the same data | Included in V1 |

## Gaps

| # | Finding | What was done |
| --- | --- | --- |
| 11 | Nothing on pain | "It hurts" offers gentler options, leaves the exercise out for two weeks and says when to get it seen |
| 12 | Nothing on time off, missed reps or stalls | Rules for each, listed in the v3 spec |
| 13 | Android can delay alarms, and some phones close apps to save battery | Exact alarms requested; "Send a test" button; troubleshooting in the README |
| 14 | Browsers can clear stored data | Asks for permanent storage, and reminds you to back up after two weeks without one |
| 15 | A new APK signed with a different key can't update the old one | One fixed key, so updates keep your data |
| 16 | Breath holds had no safety note | Added, along with a general fitness disclaimer |
| 17 | "Probability" tiers mix priority with likelihood, and nothing says when a feature is done | v3 has "in", "next" and "not planned", with checks |

## Assumptions to confirm

1. Your loops are the long 41-inch type. You said "looped", and v2 filled in the size.
2. Your gym has most common equipment. Change it in Settings > My gym.
3. GitHub and a PC folder are the first sync options. v2 asked and there was no answer.
