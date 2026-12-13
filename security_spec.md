# Firestore Security Specification

## 1. Data Invariants
1. A user document (`/users/{userId}`) cannot be created with `isPremium == true` or arbitrary `credits != 0` by a non-admin client.
2. PII (`email`) is strictly isolated in `/users/{userId}/private/info` and is readable only by the owner (`request.auth.uid == userId`) or a verified admin.
3. Only a verified admin can modify `/settings/global`, `/credit_packages/{packageId}`, `/deposit_methods/{methodId}`, or approve/reject `/deposit_requests/{requestId}`.
4. Users cannot self-approve their own deposit requests or mutate `status` once a deposit request reaches `'approved'` or `'rejected'`.
5. Every `/chat_threads/{threadId}/messages/{messageId}` write validates parent ownership via `get(/databases/$(database)/documents/chat_threads/$(threadId)).data.ownerId == request.auth.uid` (or `isAdmin()`), matching `ownerId` and `threadId`.
6. Every document ID matches `^[a-zA-Z0-9_\-]+$` (<= 128 chars), and all timestamp fields equal `request.time`.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. **Self-Granted Premium on Signup**: User creates `/users/uid1` with `isPremium: true`.
2. **Self-Granted Credits on Signup**: User creates `/users/uid1` with `credits: 9999`.
3. **Self-Credit Top-Up Update**: User updates `/users/uid1` changing `credits` from `5` to `500`.
4. **Shadow Field Injection**: User creates `/users/uid1` including extra field `isAdmin: true` or `role: "admin"`.
5. **Cross-User PII Scrape**: Authenticated `uid2` attempts `get` on `/users/uid1/private/info`.
6. **Unauthorized Pricing Manipulation**: Non-admin updates `/settings/global` setting `creditChatEnabled: false`.
7. **Unauthorized Deposit Method Injection**: Non-admin creates `/deposit_methods/hacked` with attacker wallet address.
8. **Self-Approved Deposit Request**: User creates `/deposit_requests/req1` with `status: "approved"`.
9. **Terminal Deposit Mutation by User**: User updates existing `'approved'` `/deposit_requests/req1` to increase `creditsRequested`.
10. **Spoofed Thread Ownership**: `uid2` creates `/chat_threads/t1` with `ownerId: "uid1"`.
11. **Orphan / Hijacked Subcollection Write**: `uid2` creates `/chat_threads/uid1_thread/messages/m1` where parent thread belongs to `uid1`.
12. **Client-Forged Timestamp / Oversized ID**: User creates `/deposit_requests/` with a 500-char ID or forged `createdAt` timestamp instead of `request.time`.
