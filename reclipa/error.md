# Error Log

Working notes for errors encountered during implementation, with solutions. Refer back
here when new errors appear — past solutions often inform new ones.

## Rules
- Append new errors at the top (newest first) under "## Entries".
- Include: symptom, root cause, and solution; tag with the milestone.

## Entries

### E1 — `getIDToken` does not exist on `usePrivy()`'s `PrivyInterface` (Milestone 1 / M1.1)
- **Symptom:** `tsc --noEmit` error: `Property 'getIDToken' does not exist on type 'PrivyInterface'.`
- **Root cause:** In `@privy-io/react-auth` v3.42 the client OIDC id token is obtained via the
  package-level function `getIdentityToken()` (also a `useIdentityToken()` hook), not via `usePrivy().getIDToken`.
  The server-side `PrivyClient.getUser({ idToken })` consumes exactly this identity token.
- **Solution:** `import { usePrivy, getIdentityToken } from "@privy-io/react-auth";` and call
  `getIdentityToken()` directly inside the effect (it is a stable, module-level function). Do NOT rely on
  `usePrivy` exposing it.
- **Reusable insight:** When a Privy client method looks like it "should" be on `usePrivy()` but isn't,
  grep the package's `dist/dts/index.d.ts` export list — many utilities are exported as standalone
  functions (`getIdentityToken`, `getAccessToken` aliased from `getCustomerAccessToken`).

### E2 — `react-hooks/set-state-in-effect` lint error on `setTokenReady(false)` (Milestone 1 / M1.1)
- **Symptom:** ESLint error `Calling setState synchronously within an effect can trigger cascading renders`.
- **Root cause:** Setting React state synchronously in the effect body (the `if (!isSignedIn) setTokenReady(false)`
  branch) violates the `react-hooks/set-state-in-effect` rule.
- **Solution:** Removed the `tokenReady` state entirely. Instead the id-token cookie is set directly inside the
  profile-load effect (await `getIdentityToken()`, write cookie, then `fetch`). The separate interval effect
  refreshes the cookie without touching React state, so there is no synchronous `setState` in any effect body.
- **Reusable insight:** Gating a fetch on "auth cookie is ready" is better done by setting the cookie
  immediately before the request than by threading a React state flag through an effect — it removes both the
  race and the lint error.
