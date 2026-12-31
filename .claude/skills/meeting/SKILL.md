---
name: meeting
description: Before a meeting, prepares a sheet with what to ask. Afterwards, turns your notes into agreements, funnel updates and requests.
argument-hint: "[company] [before, or paste your notes]"
disable-model-invocation: true
---
Meeting: $ARGUMENTS

Read `company/business.md`, `company/goals.md`, the customer's row (`python scripts/org.py list customers --find name`) and their profile.

**If it is before**, write in the profile and show a one-page sheet:
- what we want to happen by the end (one thing);
- five questions about what they already do today, not about what they would do: the last time the problem happened to them, how long it took, who takes care of it, how often it happens, what it cost them;
- what to show in five minutes, with a made-up example;
- the most likely objection and what to answer, without promising what `business.md` says is not verified.

**If it is after** (there are notes or a transcript):
- write down in `activity` the most important thing they said, in their words (`--type meeting`);
- save the notes as they are in the profile, with the date, and below them the agreements: who does what and by when;
- update the stage, `last_contact`, `next_step` and `next_date`;
- write each request in the `requests` table with their literal words;
- keep apart what they said they do from what they said they would do: the second is not evidence;
- leave the follow-up email in `drafts/` and run the check on it.

If it is not clear whether it is before or after, ask.
