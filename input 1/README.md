# Postman reservation regression starter

Repair an incomplete regression collection against a fixed local inventory API. This is a **synthetic starter prepared with AI assistance for this task**. The starter collection contains defects and is expected to fail. The API itself has automated invariant checks.

## Prepare on the Mac before recording

Use Node.js 20 or newer and the Postman desktop app. No npm dependencies, account credentials, paid cloud service or external API are required by this project. If either application is absent, install it separately from its official vendor before recording; verify the project's recording rules and input provenance requirements first.

1. Extract this folder to a local location on the Mac.
2. Open Terminal in the extracted folder. Run `node --version`, then `node --test api.test.mjs`.
3. Run `node server.mjs`. Leave Terminal running. The server listens only on `127.0.0.1:3210`.
4. Check `http://127.0.0.1:3210/health` in a browser. It should show `{"status":"ok"}`.
5. Keep the original JSON input files unchanged as the starting snapshot. Import `starter.postman_collection.json` and `local.postman_environment.json` into Postman during the recorded workflow if required by the recording instructions. Select **Dawn local synthetic API** as the environment.

To stop the server, use Ctrl+C in its Terminal. Restarting returns all state to baseline and invalidates old tokens. Do not expose this demo server on a public interface.

## Work to perform in Postman

Read `API-CONTRACT.md`, inspect a baseline run and distinguish collection failures from API behavior. Repair the collection's token scope, correlation variables, retry semantics, exact response assertions and cleanup verification. Use the captured stock baseline rather than treating a successful HTTP response as sufficient evidence. Keep backend code unchanged.

The incomplete collection includes a stale environment token, fixed keys, loose response checks, a changed retry key and an invalid cleanup target. Its blank assertion notes describe the checks to add. Additional requests to inspect stock and repeat a release may be needed to prove the acceptance criteria. Preserve evidence from the original failed run before making repairs.

Plan for 25 to 40 minutes of practical work. Inspect the baseline and variable scopes, repair the reservation sequence, strengthen the retry and conflict checks, verify cleanup, then run the collection twice and export it. Actual duration and eligibility depend on the writer's execution and project review.

## Recovery

An interrupted or defective run can leave reserved stock. Use authenticated `GET /reservations` to identify active reservations and release their actual IDs, or restart the local server and obtain a new session for a clean development baseline. Once the collection is repaired, prove two passing runs **without** restarting between them.

## Expected outputs

1. The repaired Postman collection as a `.json` file, exported after verification.
2. The local environment as a `.json` file with temporary tokens, IDs and keys cleared.
3. A verification note as a `.txt` file recording the actual results of two complete consecutive runs, including assertion results and stock checks after cleanup.

These outputs are not included in this starter. Do not describe the starter or the Node API checks as evidence that the final Postman workflow has been completed or approved.

## Reference

Postman Collection Runner: https://learning.postman.com/docs/tests-and-scripts/running-collections/intro-to-collection-runs

Postman variable scopes: https://learning.postman.com/docs/tests-and-scripts/write-scripts/postman-sandbox-reference/pm-variables/
