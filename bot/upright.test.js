import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { coversPage, uprightPdf } from './upright.js';

test('a full-page scan matches the page, a newspaper photo does not', () => {
  const scan = {
    rotate: 270,
    getViewport: () => ({ width: 1190, height: 842 }),
  };
  assert.equal(coversPage(scan, { width: 3507, height: 4960 }), true);

  const typeset = {
    rotate: 0,
    getViewport: () => ({ width: 1753, height: 2401 }),
  };
  assert.equal(coversPage(typeset, { width: 1378, height: 782 }), false);
});

test('a typeset page keeps its stored rotation', async () => {
  const doc = await PDFDocument.create();
  const page = doc.addPage([1753, 2401]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  page.drawText('Gazeta', { x: 72, y: 2200, size: 48, font });
  const png = await readFile(new URL('../public/favicon-120.png', import.meta.url));
  const image = await doc.embedPng(png);
  page.drawImage(image, { x: 72, y: 1800, width: 120, height: 120 });
  const input = Buffer.from(await doc.save());

  const output = await uprightPdf(input);

  assert.equal(Buffer.compare(input, output), 0);
});
