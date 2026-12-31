---
name: product
description: Sorts customers' requests or turns an idea into a spec ready to build.
argument-hint: "[idea or request, or nothing to prioritize]"
disable-model-invocation: true
context: fork
agent: product
---
Request: $ARGUMENTS

- **No request:** look at `python scripts/org.py list requests` and sort them by how many different customers asked and how much it helps the stage. Recommend one, or none.
- **An idea:** check in `product/`, in the requests and in the project (`company/projects.json`) whether it already exists or was ruled out. Then write the spec with the smallest option and the brief to copy. Add or update the row in the `requests` table.

If the idea does not help the current stage, say so first and clearly.
