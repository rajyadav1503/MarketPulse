/**
 * Generates a small, valid PDF brochure for the demo website (no dependencies).
 * Run: node scripts/make-brochure.js
 */
const fs = require('fs');
const path = require('path');

const lines = [
  ['Ratnam ERP', 26],
  ['Jewellery Manufacturing, Wholesale & Retail Software', 13],
  ['', 12],
  ['One system for inventory, billing, manufacturing, GST and analytics.', 11],
  ['', 12],
  ['MODULES', 14],
  ['- Inventory and stock control (weight, purity, hallmark)', 11],
  ['- Retail POS, gold exchange and buyback', 11],
  ['- Karigar job-work, wastage and order costing', 11],
  ['- GST invoicing, e-invoice and e-way bill', 11],
  ['- Barcode tagging and online catalogue', 11],
  ['- Store and product profitability dashboards', 11],
  ['', 12],
  ['PLANS', 14],
  ['Starter - Rs 4,999 / month (single showroom)', 11],
  ['Growth - Rs 12,999 / month (multi-store, manufacturing)', 11],
  ['Enterprise - custom pricing (groups and exporters)', 11],
  ['', 12],
  ['Call +91 141 400 8899 or email hello@ratnamerp.example.com', 11],
  ['Fictional product created for the MarketPulse demonstration.', 9],
];

let y = 760;
const ops = ['0.06 0.09 0.16 rg 0 742 612 110 re f', '1 1 1 rg'];
const text = [];
lines.forEach(([line, size], index) => {
  if (index === 0) {
    text.push(`BT /F1 ${size} Tf 1 1 1 rg 60 ${y} Td (${line}) Tj ET`);
    y -= 26;
    return;
  }
  if (line === '') {
    y -= 10;
    return;
  }
  const bold = line === 'MODULES' || line === 'PLANS';
  text.push(`BT /F${bold ? '2' : '1'} ${size} Tf 0.09 0.12 0.2 rg 60 ${y} Td (${line.replace(/([()\\])/g, '\\$1')}) Tj ET`);
  y -= size + 8;
});

ops[1] = '1 1 1 rg';
const content = `q ${ops.join(' ')} Q\nq 0.5 0.38 0.1 rg 0 735 612 7 re f Q\n${text.join('\n')}`;

const objects = [
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
  `<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`,
];

let pdf = '%PDF-1.4\n';
const offsets = [];
objects.forEach((body, i) => {
  offsets.push(Buffer.byteLength(pdf, 'latin1'));
  pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
});
const xrefOffset = Buffer.byteLength(pdf, 'latin1');
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
offsets.forEach((offset) => {
  pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
});
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

const outDir = path.join(__dirname, '..', 'frontend', 'public', 'brochure');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'jewellery-erp.pdf'), Buffer.from(pdf, 'latin1'));
console.log('[brochure] Wrote frontend/public/brochure/jewellery-erp.pdf');
