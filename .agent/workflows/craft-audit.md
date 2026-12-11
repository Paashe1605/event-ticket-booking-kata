---
description: Adversarial Senior Craftsperson audit before submission
---

Audit the entire repository against `.agent/rules/craftsperson.md` and the Event Ticket Booking System kata requirements:

1. **Architecture & Anti-Bloat Check**: Verify `backend/app/domain/` has zero framework/DB imports. Flag any function > 25 lines, file > 150 lines, dead code, or redundant comments.
2. **Business Rule Verification**: Verify automated tests cover all 5 mandatory rules (unique event code on create/update, ticket count >= 1 and <= seats with no mutation on failure, no past-event booking, price snapshot on booking, owner-only pre-start single cancellation restoring seats) plus concurrent booking race safety.
3. **Compliance Check**: Confirm `prompts/` exists, `README.md` has "My AI Usage" and test report, and git log shows clean Red-Green-Refactor commits with `Co-authored-by` trailers.
4. **Live Interview Prep**: Output the top 5 tough architectural questions a Senior Craftsperson will ask about this exact codebase, with concise answers.