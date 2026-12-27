# Contributing

Please open an issue to describe the problem or feature before undertaking a large change. Small focused fixes are welcome.

## Local verification

- Run `npm test`.
- Run `python3 -m http.server 8000` and open the dashboard at localhost:8000.
- Check live feed success/failure, example filters, local CSV import with malformed and duplicate rows, keyboard navigation, saved topics after reload, and CSV export.
- Test a narrow mobile viewport as well as a desktop one.
- Add a test for new pure logic; avoid new dependencies unless necessary.

Use synthetic fixture data in tests. Never add private customer data, access tokens, or unpublished earnings claims. Treat feed content as untrusted and render it as text. Label unsupported regions and data limitations clearly.

For the optional automated browser smoke test, install Python Playwright and Chromium in your development environment, start `python3 -m http.server 8765`, then run `python tests/browser_smoke.py`. Set `CHROMIUM_EXECUTABLE` if using a system Chromium. The test uses synthetic feed fixtures and checks error behavior.

Keep changes small and document any new data source, usage limitations or settings.
