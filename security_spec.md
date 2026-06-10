# Security Threat Model and Specifications (TDD)

## 1. Core Data Invariants

1. **Strict Admin Uplink Restriction**: Only the designated administrator (`yashbhatt748@gmail.com`) can create, update, or delete `collections` (folders) and `posts` (product links).
2. **Follower Engagement Restriction**: Non-admin users are strictly read-only for `collections` and `posts`. They can only read lists/documents. They can create, delete, or read their own `likes` and `comments`. They cannot modify other users' likes or comments.
3. **No Unmanaged Update of Metadata**: Follower likes count and comment count increments are strictly managed during write sequences (e.g., likes count behaves as atomic incremental or verified). Due to client side limits, we safeguard the post document so that standard followers can ONLY increment or decrement the likesCount and commentsCount fields under highly specific conditions, or we verify that the user can only edit elements they own.
4. **Referential Integrity**: An item or post cannot be listed under a collection ID that does not exist in the `/collections` workspace.
5. **String Size Boundaries**: All string properties (titles, descriptions, categories) must have strict maximum length limits (e.g. title <= 150 chars, description <= 1000 chars) to prevent recursive size denial-of-wallet vectors.
6. **Immutable Fields**: High entropy fields like `createdAt`, `authorId`, and `postId` are immutable after initial write.

---

## 2. The "Dirty Dozen" Payloads (Exploit Payloads Rejected by Firebase)

### Threat 1: Spoofed Admin Folder Creation
*Anonymous or non-admin user attempts to create a collection folder.*
```json
// Target: /collections/winter-clothes
{
  "id": "winter-clothes",
  "name": "Winter Jackets",
  "description": "Hackers Winter Wear",
  "createdAt": "2026-06-09T00:00:00Z",
  "createdBy": "attacker_uid"
}
```
*Expected Outcome*: **PERMISSION_DENIED**

### Threat 2: External Product Injection
*Follower / Malicious payload attempts to insert a new affiliate product.*
```json
// Target: /posts/rogue-shoe-sale
{
  "id": "rogue-shoe-sale",
  "title": "Malicious Adware Shoes",
  "description": "Exploit Link Injection",
  "imageUrl": "https://dangerous-site.xyz/exploit.jpg",
  "affiliateLink": "https://malicious.click/hijack",
  "folderId": "summer-clothes",
  "likesCount": 0,
  "commentsCount": 0,
  "createdAt": "2026-06-09T00:00:00Z",
  "authorId": "attacker_uid",
  "authorEmail": "hacker@evil.com"
}
```
*Expected Outcome*: **PERMISSION_DENIED**

### Threat 3: Identity Escalation (Admin Email Impersonation)
*An unverified or replica account logs in with a self-declared admin email string without verification.*
```json
// Target: /posts/hack-post (auth.token.email = "yashbhatt748@gmail.com" but email_verified = false)
{
  "id": "hack-post",
  "title": "Rogue Post",
  "description": "Bypassing email check",
  "imageUrl": "https://image.com/test.jpg",
  "affiliateLink": "https://affiliate.com",
  "folderId": "winter-clothes",
  "likesCount": 0,
  "commentsCount": 0,
  "createdAt": "2026-06-09T00:00:00Z",
  "authorId": "attacker_uid",
  "authorEmail": "yashbhatt748@gmail.com"
}
```
*Expected Outcome*: **PERMISSION_DENIED**

### Threat 4: Shadow Fields Update Attack (Privilege Injection)
*Attacker attempts to write a Ghost/Shadow parameter into post payload to corrupt layout.*
```json
// Target Update: /posts/product-123
{
  "title": "Summer Tee",
  "isAdminApproved": true,
  "isSystemPost": true
}
```
*Expected Outcome*: **PERMISSION_DENIED**

### Threat 5: Orphaned Collection Tagging
*Creating a post linked to a non-existent folder/category ID.*
```json
// Target: /posts/product-456 (folderId = "non-existent-box")
{
  "id": "product-456",
  "title": "Summer Cargo",
  "description": "Stunning Cargo Description",
  "imageUrl": "https://img.com/cargo.jpg",
  "affiliateLink": "https://buy.com",
  "folderId": "non-existent-box",
  "likesCount": 0,
  "commentsCount": 0,
  "createdAt": "2026-06-09T00:00:00Z",
  "authorId": "yashbhatt748"
}
```
*Expected Outcome*: **PERMISSION_DENIED** (via `exists()` check database verification)

### Threat 6: Double-Liking / Spoofed Email Like (Identity Spoofing)
*Attacker creates a 'Like' on behalf of another user's email.*
```json
// Target: /posts/post-1/likes/attacker_like
{
  "userId": "victim_uid",
  "userEmail": "victim_innocent@gmail.com",
  "postId": "post-1",
  "createdAt": "2026-06-09T00:00:00Z"
}
```
*Expected Outcome*: **PERMISSION_DENIED**

### Threat 7: Direct Inflation of Likes count
*An average follower modifies `/posts/post-1` to directly set `likesCount: 999999`.*
```json
// Target Update: /posts/post-1
{
  "likesCount": 999999
}
```
*Expected Outcome*: **PERMISSION_DENIED** (Only specific action-based keys are permissible, e.g., increments)

### Threat 8: Denial of Wallet (ID Poisoning)
*Creating collection folder with enormous payload ID to break indexes or inflate storage costs.*
```json
// Target Document Path: /collections/A_REALLY_LARGE_ID_1MB_DUMY_DATA_EXHAUST_RESOURCES_HERE...
{
  "name": "Winter Jackets"
}
```
*Expected Outcome*: **PERMISSION_DENIED** (via `isValidId()` characters & length threshold)

### Threat 9: Comment Hijacking (Corrupting Comment Author)
*Attacker creates a comment claiming to be written by the admin (`yashbhatt748@gmail.com`).*
```json
// Target: /posts/post-1/comments/c-12
{
  "id": "c-12",
  "postId": "post-1",
  "userId": "attacker_uid",
  "userName": "Admin Official",
  "userEmail": "yashbhatt748@gmail.com",
  "text": "Click this phishing link!",
  "createdAt": "2026-06-09T00:00:00Z"
}
```
*Expected Outcome*: **PERMISSION_DENIED** (via strict userEmail identity verification)

### Threat 10: Delete other users' comments
*Attacker tries to delete a comment left by another follower.*
```json
// Target Delete: /posts/post-1/comments/c-456 (created by different follower_uid)
// Action triggered by: attacker_uid
```
*Expected Outcome*: **PERMISSION_DENIED**

### Threat 11: Temporal Timestamp Forgery
*Uploader attempts to set custom retrospective `createdAt` time in the distant past (e.g. year 2012).*
```json
// Target: /posts/product-abc
{
  "createdAt": "2012-01-01T00:00:00Z"
}
```
*Expected Outcome*: **PERMISSION_DENIED** (Must exact match `request.time`)

### Threat 12: Blanket List Scrape
*Trying to perform an unprotected blanket read query of all private logs or other protected user profiles.*
```json
// Target: /secret_users/
```
*Expected Outcome*: **PERMISSION_DENIED**
