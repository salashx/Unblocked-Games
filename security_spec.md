# WaffleGames Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: All unspecified Firestore paths deny read and write operations.
2. **Public Published Catalog Only**: Visitors (unauthenticated or non-admin) can only read/list `/games/{gameId}` entries where `isPublished == true`. Unpublished drafts are visible only to verified admins.
3. **Admin-Only Global Writes**: Only verified administrators (`isBootstrapAdmin()` with `email_verified == true` or an existing `/admins/{uid}` document with `email_verified == true`) can create, update, or delete `/games/{gameId}` documents.
4. **No Self-Assigned Admin Roles**: Non-bootstrap users cannot create, update, delete, or list `/admins/{adminUid}` documents. A signed-in user may only `get` their own `/admins/{request.auth.uid}` document to check admin status.
5. **Strict URL & Schema Validation**: Every string field on `/games/{gameId}` enforces strict `.size()` bounds; `iframeSrc` and `thumbnail` block `javascript:`, `data:`, `vbscript:`, and protocol-relative `//` URLs.
6. **Immutable Ownership & Server Timestamps**: `createdBy` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must strictly equal `request.time`.
7. **Zero Shadow Fields**: Document `create` enforces exact `hasAll` and `hasOnly` key sets; `update` enforces `affectedKeys().hasOnly(...)` combined with `isValidGame()` / `isValidAdminRole()`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Game Create**: Anonymous visitor tries `setDoc('/games/hack-1', validGamePayload)`.
2. **Non-Admin Signed-In Game Create**: Regular Google user (`other@example.com`, `email_verified: true`) tries to create `/games/spam-1`.
3. **Unverified Admin Email Spoof**: User with admin email but `email_verified: false` attempts write to `/games/spoof-1`.
4. **Self-Assigned Admin Escalation**: Regular user tries `setDoc('/admins/' + uid, { uid, role: 'admin', ... })`.
5. **Ghost / Shadow Field Injection**: Admin sends valid game create payload plus extra field `isSuperAdmin: true`.
6. **XSS JavaScript Iframe URL**: Admin sends `iframeSrc: "javascript:alert(1)"` or `"data:text/html,<script>..."`.
7. **ID Poisoning**: Admin attempts create at `/games/invalid$id..with spaces` or a 200-char ID.
8. **Resource Exhaustion (1MB String)**: Admin sends `description` of 10,000 characters (exceeds 300 maxLength).
9. **Spoofed Creator UID**: Admin creates `/games/fake-author` with `createdBy: "someone-else-uid"`.
10. **Immutable Field Tampering**: Admin updates `/games/game-1` changing `createdBy` or `createdAt`.
11. **Client-Forged Timestamp**: Admin sends `createdAt: new Date(0)` instead of `serverTimestamp()` (`request.time`).
12. **Unpublished Draft Scraping**: Unauthenticated visitor runs `getDocs(collection(db, 'games'))` without `where('isPublished', '==', true)` when an unpublished doc exists, or attempts `getDoc('/games/draft-1')` where `isPublished == false`.
