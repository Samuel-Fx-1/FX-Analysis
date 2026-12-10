#!/usr/bin/env node
// Converts every PDF in public/books/ into page images under public/book-pages/.
// Dependencies: pdfjs-dist and @napi-rs/canvas (devDependencies, installed by `npm ci`).
// Run with: npm run books:build
// Output: public/book-pages/<slug>/page-001.webp ... and manifest.json { title, pages, width, height }.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const booksDir = path.join(root, 'public', 'books');
const outRoot = path.join(root, 'public', 'book-pages');

const TARGET_WIDTH = 1400;

async function convertPdf(pdfPath, slug) {
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const doc = await pdfjsLib.getDocument({ data }).promise;
  const outDir = path.join(outRoot, slug);
  fs.mkdirSync(outDir, { recursive: true });
  for (const f of fs.readdirSync(outDir)) {
    if (/^page-\d+\.webp$/.test(f)) fs.rmSync(path.join(outDir, f));
  }
  let width = 0;
  let height = 0;
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const baseViewport = page.getViewport({ scale: 1 });
    const scale = TARGET_WIDTH / baseViewport.width;
    const viewport = page.getViewport({ scale });
    const w = Math.round(viewport.width);
    const h = Math.round(viewport.height);
    if (i === 1) {
      width = w;
      height = h;
    }
    const canvas = createCanvas(w, h);
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    const buf = canvas.toBuffer('image/webp');
    const name = 'page-' + String(i).padStart(3, '0') + '.webp';
    fs.writeFileSync(path.join(outDir, name), buf);
    console.log('  ' + slug + ': page ' + i + '/' + doc.numPages + ' (' + w + 'x' + h + ')');
  }
  const title = slug.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const manifest = { title: title, pages: doc.numPages, width: width, height: height };
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  return { slug: slug, title: title, pages: doc.numPages };
}

async function main() {
  fs.mkdirSync(booksDir, { recursive: true });
  fs.mkdirSync(outRoot, { recursive: true });

  const pdfs = fs
    .readdirSync(booksDir)
    .filter((f) => f.toLowerCase().endsWith('.pdf'))
    .sort();

  if (pdfs.length === 0) {
    console.log('No PDFs found in public/books/.');
    console.log('Add public/books/<slug>.pdf files, then re-run: npm run books:build');
    fs.writeFileSync(path.join(outRoot, 'index.json'), JSON.stringify({ books: [] }, null, 2));
    return;
  }

  const books = [];
  for (const file of pdfs) {
    const slug = file.replace(/\.pdf$/i, '');
    console.log('Converting ' + file + '...');
    try {
      const info = await convertPdf(path.join(booksDir, file), slug);
      books.push(info);
    } catch (err) {
      console.error('  FAILED ' + file + ': ' + (err && err.message ? err.message : err));
    }
  }
  fs.writeFileSync(path.join(outRoot, 'index.json'), JSON.stringify({ books: books }, null, 2));
  console.log('\nDone. ' + books.length + ' book(s) converted.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});