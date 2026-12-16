import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { launchExportBrowser, applySecurityPolicies } from '../src/lib/puppeteerSecurity.ts';

test('embedded photo renders in PDF and JPEG without page scripts', async () => {
  const browser = await launchExportBrowser();
  try {
    const page = await browser.newPage();
    await applySecurityPolicies(page);
    const photo = await sharp({ create: { width: 40, height: 40, channels: 3, background: 'red' } }).png().toBuffer();
    await page.setContent('<body style="margin:0"><img src="data:image/png;base64,' +
      photo.toString('base64') + '"><p>Sample CV</p><script>document.body.remove()</script></body>');
    const pdf = Buffer.from(await page.pdf({ format: 'A4' }));
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
    assert.ok(pdf.includes(Buffer.from('/Subtype /Image')));
    const jpeg = await page.screenshot({ type: 'jpeg' });
    const pixel = await sharp(jpeg).extract({ left: 10, top: 10, width: 1, height: 1 }).raw().toBuffer();
    assert.ok(pixel[0] > 200 && pixel[1] < 50 && pixel[2] < 50);
  } finally {
    await browser.close();
  }
});
