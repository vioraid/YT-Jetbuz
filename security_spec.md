# Firebase Security Specification - YouTube Multi-Channel Manager

## 1. Data Invariants
- A YouTube Channel document `/channels/{channelId}` contains non-sensitive metadata (subscriber count, view count, channel name, status).
- Sensitive credentials (access_token, refresh_token) MUST NOT be stored in the public channel document. They must be stored in `/channels/{channelId}/secrets/tokens` to prevent leaking tokens to standard client-side queries.
- Read access to `/channels/{channelId}` is allowed.
- Write access (create/update/delete) is restricted to verified administrators (matching our system server).

## 2. Dirty Dozen payloads
1. Attempting to create a channel with a massive `channel_name` string (e.g., 2MB).
2. Attempting to overwrite a channel status directly from the client.
3. Accessing `/channels/{channelId}/secrets/tokens` as an unauthenticated user.
4. Attempting to hijack someone else's Google account ID.
5. Deleting a channel without authorization.

All writes from unauthenticated client SDKs will be denied by default, as the server handles synchronization.
