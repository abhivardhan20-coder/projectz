#!/usr/bin/env bash
# Use the locked Playwright revision. Hosted runners normally ship its OS
# libraries. Avoid refreshing every third-party apt feed on each matrix job.
set -euo pipefail
npx --no-install playwright install chromium
check_browser() {
  node -e "require('playwright').chromium.launch().then(browser=>browser.close()).catch(error=>{console.error(error);process.exitCode=1})"
}
if ! check_browser; then
  npx --no-install playwright install-deps chromium
  check_browser
fi
