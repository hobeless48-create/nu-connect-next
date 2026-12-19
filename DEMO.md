# NU Connect local course demo

Run `npm ci` and `npm run demo` with Node 22. Open http://127.0.0.1:5198/ in two browser profiles. Register separate fictional users. Each starts with 500 demo coins. Upgrade one via Account for 129 coins for one calendar month. Use Wallet for simulated deposits and withdrawals. No bank data or real money is required.

The in-memory database resets on server restart. Guests from earlier builds do not become registered users. Keep NU_DEMO disabled on hosted servers. This demo has no identity verification, payment processor or malware scanning. Use only trusted sample files. The app deletes stored file contents on room close and keeps filenames. Abrupt disconnections can leave a waiting seat active for up to 90 seconds. Use the room exit control to leave before a lesson starts.

Run `npm test` and `node test-friends.cjs` for baseline and course database checks.
New profiles get four free sample rooms, four sample friends with notes and messages, and a pending request. The mock Tutor plan renews on the next account or state check after expiry if there are sufficient demo coins. Cancel in the membership panel to keep access until expiry without another payment.
Use the latest demo with a new fictional account. The sample password room uses 2468. The program choices are an undergraduate snapshot from https://my-tcas.s3.ap-southeast-1.amazonaws.com/mytcas/courses.json with NU majors split where listed. Year value 5 means the combined 5–8 group.
The classroom integrates the lesson relay, voice worklet, movement and mobile rendering updates from kitnongton01/mobile-recovery at 3338271. Subscription permissions and local profile/room flows remain authoritative. Use two accounts and a user-created room for interactive testing. Sample hosts are fixtures. Start the lesson to publish the whiteboard and voice. Click or tap in the tutor window to enable notification audio. Messages fade after 100 ms per grapheme with a one-second minimum. Room events are temporary and cascade on room deletion. Raise Hand has a five-second cooldown.

Run npm ci and npm run demo for a loopback-only in-memory database and local WebSocket relay. Hosted operation requires the room feed migration and Supabase Realtime settings. This package has not been deployed.

Open /?preview on the demo server to enter a sample Tutor session. The membership panel can switch to Student until restored in Account. This simulation leaves coins unchanged. Demo data resets on server restart.
