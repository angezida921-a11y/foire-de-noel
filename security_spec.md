# Security Specification & Invariants — CodexLibre

## 1. Data Invariants
1. A `Program` document in `/programs/{programId}` must always bind `authorId == request.auth.uid` on creation, start with `likesCount == 0` and `runsCount == 0`, and use `request.time` for `createdAt` and `updatedAt`.
2. `authorId`, `authorName`, and `createdAt` are strictly immutable after creation.
3. No user PII (such as email addresses) is ever stored in public `/programs/{programId}` documents.
4. Only the verified owner can edit or delete their own program, and only strictly allowlisted fields can change per action branch.
5. `likesCount` can only change by `+1` or `-1` atomically alongside creating or deleting `/programs/{programId}/likes/{request.auth.uid}` via `existsAfter` / `getAfter`.
6. Private `/programs/{programId}` drafts (`isPublic == false`) can only be read or listed by `authorId == request.auth.uid`.
7. `/users/{userId}` documents are strictly owner-only (`get`, `create`, `update`, `delete`) with `allow list: if false`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Create**: Creating `/programs/p1` with `authorId: "victim-uid"` when signed in as `"attacker-uid"`. Must be `PERMISSION_DENIED`.
2. **Counter Tampering on Create**: Creating `/programs/p1` with `likesCount: 9999` or `runsCount: 500`. Must be `PERMISSION_DENIED`.
3. **Ghost Field Injection (Shadow Update)**: Updating `/programs/p1` with an extra key `isAdmin: true` or `verified: true`. Must be `PERMISSION_DENIED`.
4. **Unverified Email Write**: Creating or updating a program when `request.auth.token.email_verified == false`. Must be `PERMISSION_DENIED`.
5. **Immutable Field Hijack**: Updating `authorId` or `createdAt` on an existing program. Must be `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: Creating a program with a past/future `createdAt` not equal to `request.time`. Must be `PERMISSION_DENIED`.
7. **Unauthorized Edit / Delete**: Updating or deleting another user's program (`authorId != request.auth.uid`). Must be `PERMISSION_DENIED`.
8. **Orphaned Like Counter Bump**: Incrementing `likesCount` on `/programs/p1` without atomically creating `/programs/p1/likes/{uid}` in the same batch. Must be `PERMISSION_DENIED`.
9. **Double-Like / Negative Like**: Decrementing `likesCount` below 0 or incrementing by +10. Must be `PERMISSION_DENIED`.
10. **Oversized Payload / ID Poisoning**: Creating `/programs/<200-char-id>` or `code` exceeding 50,000 chars or `title` < 3 chars. Must be `PERMISSION_DENIED`.
11. **Private Draft Scraping**: Listing or reading `/programs/{id}` where `isPublic == false` as a different user or anonymous visitor. Must be `PERMISSION_DENIED`.
12. **User Profile PII/Listing Attack**: Attempting `list` on `/users` or `get` on `/users/otherUserId`. Must be `PERMISSION_DENIED`.
