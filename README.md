# NOTRACK

Run `npm start` from this folder and visit http://127.0.0.1:8137/. The static runtime uses local fonts and JavaScript modules from `vendor/`. Serve over HTTP so the browser can load modules.

## Wallet gate

Use server.py for the local preview. Static hosting cannot enforce membership. The server uses Python web3 and eth-account, tested with 6.19.0 and 0.11.2. Run python3 -m unittest test_access for offline checks.

Set these server environment variables before starting the process. Keep RPC credentials outside the web root. Restart after changing them.

- NOTRACK_CHAIN_ID — decimal EVM chain ID
- NOTRACK_TOKEN — verified NOTRACK ERC-20 contract
- NOTRACK_RPC_URL — trusted HTTPS RPC endpoint on that chain
- NOTRACK_USD_FEED — verified direct NOTRACK/USD aggregator on the same chain, implementing latestRoundData and decimals
- NOTRACK_FEED_MAX_AGE — maximum price age in seconds based on the verified feed heartbeat

Only use a trusted direct USD feed for this exact asset. A different asset, inverse pair or indirect quote would give an incorrect access decision. Missing settings keep entry closed. The gate uses the standard MetaMask browser extension through EIP-6963 for externally owned accounts. There is no payment or spending approval. Membership is checked at sign-in and periodically. This local HTTP preview is restricted to localhost or 127.0.0.1 on port 8137. Production requires HTTPS, a fixed production origin, secure cookies and protection of every private API. Downloaded client code cannot be revoked.

## Public deployment status

The public static build is a presentation preview. The deployment flow replaces the App entry screen with a wallet-service-offline message and does not ship `server.py`, `access.py` or the protected workspace module. The wallet gate described above is local repository code, not a live public service. Tor routing, onion access, end-to-end encryption, IP masking and AI browsing are not implemented. No production backend or hosting-level data-retention policy is defined here.

## Scene map

The scroll position is measured against the centers of the elements marked `data-scene`. The hero is position 0. About is 1, the feature grid and two tunnel steps are 2–4, privacy is 5, tokenomics is 6, the roadmap is 7–9, FAQ is 10, and the final logo and wordmark are 11–12.

- `app.js` coordinates native scrolling, DOM controls and the original portal light strands.
- `portal.js` owns the WebGL renderer, camera, environment, animation loop and quality profiles.
- `field.js` morphs a shared particle buffer in GLSL. `targets.js` samples the supplied fingerprint and the loaded Notrack Display font.

- `effects.js` manages menu, pointer effects and text reveals.

## Browser checks

With the site running, use `npm ci` and `npx playwright install chromium` on a fresh machine. Run `npm test` to capture scene screenshots, check layout and exercise interactive controls. Run `node review.mjs` to assemble desktop and phone contact sheets. Run `node performance.mjs` separately to sample animation-frame cadence for five seconds after warmup. These tests use headless Chromium and SwiftShader. They measure browser frame callbacks, not hardware presentation or physical phone performance.

Reports and captures live in `shots/journey/`. The filename prefix is the viewport width and the suffix is the scene position. Half steps show transitions.

## Recovery

The original site archive is at `../notrack-before-journey.tar.gz`. To inspect it without overwriting the current site, extract it into a new empty directory and serve that directory on another port. The archive excludes installed node modules.

## Beyond the Visible

Visit [the standalone trailer](http://127.0.0.1:8137/trailer/) after starting the server. For other hosting, enable directory indexes, MP4 byte ranges and the video/mp4 MIME type. The poster and program are separate from the homepage. The player assigns the video URL on Play.

Space or K toggles playback. M toggles sound, F toggles fullscreen and R replays. Left and right skip five seconds. Up and down adjust volume. Escape returns to the poster outside fullscreen. Devices that restrict volume changes use their hardware controls.

Run `node cinema/test.mjs` with the local site running to check navigation, lazy loading and player controls. The test uses the installed Google Chrome for H.264 support.
