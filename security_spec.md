# Security Specification & Payload-First TDD (`firestore.rules`)

## 1. Data Invariants
1. **Creator Ownership Invariant**: A `UserProfile` document at `/users/{userId}` can only be read, created, or updated by the authenticated, email-verified user whose `request.auth.uid == userId` and `incoming().uid == request.auth.uid`.
2. **Project Ownership Invariant**: A `StudioProject` document at `/projects/{projectId}` MUST have `ownerId == request.auth.uid` on creation, and `ownerId` is immutable forever after creation.
3. **No Blanket Reads or Client-Only Filtering**: Every `allow list` rule MUST evaluate `resource.data.ownerId == request.auth.uid`. Unscoped queries or reads across other users' profiles or projects are denied.
4. **Strict Key & Size Bounds**: Every write validates both `keys().hasAll(...)` and `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update, and `.size()` limits on every string field to block shadow fields and oversized payload attacks.
5. **Server Timestamp Integrity**: `createdAt == request.time` on create (and `incoming().createdAt == existing().createdAt` on update), while `updatedAt == request.time` on both create and update.
6. **ID Poisoning Guard**: Document IDs (`userId`, `projectId`) must match `^[a-zA-Z0-9_\\-]+$` and stay `<= 128` characters.

## 2. "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write**: `request.auth == null` reading `/projects/{id}` or writing `/users/{id}`.
2. **Unverified email write**: `request.auth.token.email_verified == false` attempting to create `/projects/p1`.
3. **Cross-user profile read (PII/User isolation)**: User B (`uidB`) attempting `get(/users/uidA)`.
4. **Cross-user project spoof on create**: User A (`uidA`) creating `/projects/p1` with `ownerId: "uidB"`.
5. **Cross-user project update/delete**: User B (`uidB`) attempting to update or delete User A's project.
6. **Shadow / Ghost field injection**: User A adding `"isAdmin": true` or `"role": "admin"` in `create` or `update` payload.
7. **Owner reassignment on update**: User A updating `ownerId` from `"uidA"` to `"uidB"`.
8. **Immutable `createdAt` tampering**: User A modifying `createdAt` during an `update`.
9. **Client-spoofed `updatedAt` timestamp**: User A sending an arbitrary past/future timestamp instead of `request.time`.
10. **Oversized string / Denial of Wallet**: Sending a 50KB base64 image string inside `verifiedHighlights` (`> 1000` chars) or `presenterPrompt` (`> 3000` chars).
11. **Path ID poisoning**: Creating `/projects/invalid$id!with/long...` exceeding `128` chars or violating `^[a-zA-Z0-9_\\-]+$`.
12. **Blanket list query scraping**: Signed-in User B running `collection('projects')` without `where('ownerId', '==', uidB)`.
