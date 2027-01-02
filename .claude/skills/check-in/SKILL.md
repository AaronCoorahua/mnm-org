---
name: check-in
description: Each morning Coordination checks whether the team is moving towards the goal, unblocks what is stuck and gives work to whoever has none.
disable-model-invocation: true
---
!`python scripts/org.py status`

The plan, with what each one achieved (`result`):
!`python scripts/org.py list tasks`

Read `company/goals.md` and the most recent `plan.md` in `weeks/`, if there is one. Do not launch agents or search the web.

1. **What is holding back the stage's number today?** Just one thing. If what was done this week is not moving it, say so.
2. **Are we on pace?** “Pace” says what is missing this week and in the calendar. If something is missing that an agent can do, look for the cause before asking for more: what was sent or published and got no answer, or was never sent? Then it is your first new task: `/calendar` for growth, `/outreach` for sales, if it has not run already. If introductions are short, they go before more cold emails: who already knows us and has not been asked?
3. **Unblock:** look at “What happened lately” before touching anything. A task that is overdue, waits for another that is no longer needed or repeats something already done: change it. What an agent said was missing and nobody picked up, turn it into a task. For an experiment due to be measured, a customer without a next step or a bill due without a task, create the one for whoever it belongs to.
4. **Give work:** three new tasks for today at most, only if they bring the number closer and an agent can do them without the owner. With `--requester coordinator`, the command that fits in `--brief` and the information it needs. If we are on pace and nothing is worth it, none.
5. Do not create tasks for the owner to approve drafts or for a customer's next step: both are already in “The owner's list”. What you need from them today is number 1 there. If something else unblocks more, make the list say so before telling them: change the date of that task, or the `priority` or `next_date` of that customer.

Answer in under 80 words: what is holding us back, what I set in motion and who does it, and the only thing I need from the owner today. No task numbers or table names.
