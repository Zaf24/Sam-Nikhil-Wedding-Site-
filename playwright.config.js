import { defineConfig, devices } from '@playwright/test';

const port = 4175;
const base = '/Sam-Nikhil-Wedding-Site-/';
const origin = `http://127.0.0.1:${port}`;
const webkit = process.env.MOBILE_BROWSER === 'webkit';

export default defineConfig({
  testDir: './test/browser',
  use: {
    ...devices[webkit ? 'iPhone SE' : 'Pixel 7'],
    baseURL: `${origin}${base}`,
    launchOptions: webkit ? {} : { executablePath: process.env.CHROME_PATH || undefined },
    timezoneId: 'Europe/London',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npm run build -- --outDir .dist-browser && npm run preview -- --host 127.0.0.1 --port ${port} --strictPort --base ${base} --outDir .dist-browser --bypass-lock`,
    url: `${origin}${base}`,
  },
});
