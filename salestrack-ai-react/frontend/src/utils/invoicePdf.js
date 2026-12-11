/**
 * Generate and download a formatted GST Tax Invoice PDF (pure JS PDF 1.4, no external dependency required).
 */
export function downloadOrderInvoicePDF({ order, shopName = 'SalesTrack Pro - Main Flagship' }) {
  if (!order) throw new Error('Order data is missing.');

  const escapePdfText = (str) =>
    String(str)
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)')
      .replace(/[^\x20-\x7E]/g, ' ');

  const invoiceNumber = `INV-${order.id}`;
  const dateStr = new Date(order.createdAt || Date.now()).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const orderTotal = Number(order.total || 0);
  const taxable = Math.round(orderTotal / 1.18);
  const gst = Math.max(0, orderTotal - taxable);

  const lines = [
    'SalesTrack Pro - TAX INVOICE',
    `Shop: ${shopName}`,
    `Invoice #: ${invoiceNumber}   |   Order #: ${order.id}`,
    `Date: ${dateStr}   |   Customer: ${order.customerName}   |   Status: ${order.status}`,
    '------------------------------------------------------------------------',
    'Item                              | Qty | Unit Price     | Amount',
    '------------------------------------------------------------------------',
    ...(order.items || []).map((item) => {
      const name = String(item.name || '').slice(0, 33).padEnd(33, ' ');
      const qty = String(item.qty || 1).padStart(3, ' ');
      const price = `Rs. ${Number(item.price || 0).toLocaleString('en-IN')}`.padEnd(14, ' ');
      const amt = `Rs. ${(Number(item.price || 0) * Number(item.qty || 1)).toLocaleString('en-IN')}`;
      return `${name} | ${qty} | ${price} | ${amt}`;
    }),
    '------------------------------------------------------------------------',
    `Subtotal (Taxable): Rs. ${taxable.toLocaleString('en-IN')}`,
    `GST (18%):          Rs. ${gst.toLocaleString('en-IN')}`,
    `Grand Total:        Rs. ${orderTotal.toLocaleString('en-IN')}`,
    '',
    'Thank you for shopping with SalesTrack Pro!',
  ];

  const streamCommands = [
    'BT',
    '/F1 11 Tf',
    '40 760 Td',
    '16 TL',
    ...lines.map((line, idx) =>
      idx === 0 ? `(${escapePdfText(line)}) Tj` : `T* (${escapePdfText(line)}) Tj`
    ),
    'ET',
  ].join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamCommands.length} >>\nstream\n${streamCommands}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${invoiceNumber}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
