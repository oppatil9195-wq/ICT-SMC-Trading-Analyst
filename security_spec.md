# SMC Journal Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` and its subcollections (`propAccounts`, `trades`, `tradeScreenshots`) is strictly private to the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. **PII Isolation**: `UserProfile` contains `email` and `displayName` and cannot be read or listed by any user other than the owner (`allow list: if false;` on `/users`).
3. **Master Gate Parent Existence**: Subcollection documents (`propAccounts`, `trades`, `tradeScreenshots`) require the parent `/users/{userId}` document to exist.
4. **Immutable Ownership & Timestamps**: `userId`, `id`, and `createdAt` are immutable once created. `createdAt` and `updatedAt` must equal `request.time`.
5. **Strict Schema & Bounds**: No unknown/shadow fields allowed (`keys().hasOnly(...)`). All strings enforce `.size()` bounds; all arrays enforce `.size()` bounds and first-element type verification.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Cross-User Profile Read**: User B attempts `get(/users/userA)`.
2. **User Directory Scraping**: Signed-in user attempts `list(/users)`.
3. **Shadow Field Injection on Trade Create**: User A includes `{ isAdmin: true }` in a new trade document.
4. **Identity Spoofing on Prop Account Create**: User A sets `userId: "userB"` inside `/users/userA/propAccounts/acc1`.
5. **Path ID Poisoning**: User A writes to `/users/userA/trades/../../evil_id` or a 2KB document ID string.
6. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create a trade.
7. **Timestamp Forgery**: User A attempts to set `createdAt` to a past timestamp instead of `request.time`.
8. **Immutable Field Tampering**: User A attempts to update `createdAt` or `userId` on an existing trade.
9. **Oversized Screenshot Payload**: User A tries to store a 900KB `dataUrl` exceeding the 450,000-character limit.
10. **Array Bombing**: User A submits 50 items inside `customPairs` or `screenshotIds`.
11. **Invalid Enum Injection**: User A submits `direction: "LongShort"` or `result: "Hacked"` on a trade.
12. **Subcollection Enumeration Cross-Account**: User B attempts `list(/users/userA/trades)`.
