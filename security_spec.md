# Security Specification (Phase 0 TDD)

## Data Invariants
1. **Default Deny**: Any unmatched Firestore path is denied for both read and write.
2. **Event Metadata Integrity**: `/events/{eventId}` is readable for flyer/RSVP display, but only verified Host admins (`isAdmin()`) may create, update, or delete event metadata, with strict `maxLength`, `pattern`, and server `request.time` timestamp validation.
3. **PII Isolation on RSVPs**: `/rsvps/{rsvpId}` contains guest PII (`guestName`, `email`, `dietaryNotes`). Guests may only `get`, `list`, `create`, or `update` their own RSVP (`uid == request.auth.uid`), with `email_verified == true`, valid referenced `eventId` (`exists(/databases/$(database)/documents/events/$(incoming().eventId))`), immutable `uid`/`eventId`/`createdAt`, and strict `hasOnly()` field allowlisting.
4. **Role Escalation Prevention**: `/admins/{adminId}` is never writable by standard guests and is readable only by the matching admin or bootstrapped Host admin (`genvideos.productions@gmail.com` with `email_verified == true`).

## Dirty Dozen Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated write to `/events/whitney-36-cold-case`
2. Non-admin authenticated guest updating `/events/whitney-36-cold-case`
3. Unauthenticated read (`get` or `list`) on `/rsvps/{rsvpId}`
4. Cross-user `get` on `/rsvps/{otherUserRsvpId}`
5. Cross-user `list` scraping `/rsvps` without `where('uid', '==', request.auth.uid)`
6. Identity spoofing on `/rsvps` create (`uid != request.auth.uid`)
7. Shadow/ghost field injection (`{ ..., isVerified: true, role: 'admin' }`)
8. Oversized string DoS (`guestName` > 100 chars or `rsvpId` > 128 chars or invalid characters)
9. Unverified email (`request.auth.token.email_verified == false`) attempting RSVP write or admin email check
10. Orphaned RSVP referencing non-existent `eventId`
11. Timestamp forgery (`createdAt` or `updatedAt` != `request.time`) or immutable `createdAt`/`uid` mutation on update
12. Privilege escalation write to `/admins/{uid}` by non-admin user
