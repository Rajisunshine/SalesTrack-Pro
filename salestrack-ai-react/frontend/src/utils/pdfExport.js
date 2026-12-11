/**
 * Generate and download a valid PDF 1.4 document containing the sales report summary and orders.
 */
export function downloadSalesReportPDF({ orders, totalRevenue, activeShop }) {
  const escapePdfText = (str) =>
    String(str)
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)')
      .replace(/[^\x20-\x7E]/g, ' ');

  const lines = [
    `SalesTrack AI - Sales Report (${activeShop})`,
    `Generated: ${new Date().toLocaleString('en-IN')}`,
    `Total Orders: ${orders.length}   |   Total Revenue: INR ${Number(totalRevenue || 0).toLocaleString('en-IN')}`,
    '------------------------------------------------------------------------',
    'Order ID     | Customer             | Status      | Amount (INR)',
    '------------------------------------------------------------------------',
    ...orders.slice(0, 28).map((o) => {
      const id = String(o.id).padEnd(12, ' ');
      const cust = String(o.customerName).slice(0, 20).padEnd(20, ' ');
      const status = String(o.status).padEnd(11, ' ');
      const amt = `INR ${Number(o.total || 0).toLocaleString('en-IN')}`;
      return `${id} | ${cust} | ${status} | ${amt}`;
    }),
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
  a.download = 'salestrack-report.pdf';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
