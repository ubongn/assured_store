import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { SharingOptions } from 'expo-sharing';
// SDK 58 moved the classic helpers (copyAsync, documentDirectory) to /legacy.
import * as FileSystem from 'expo-file-system/legacy';

import { getSetting } from '@/data/settings';
import type { SaleDetail } from '@/data/repositories';
import { formatDateTime, toMajor } from '@/domain';

/**
 * Receipt rendering: sale → styled HTML → PDF (share) or native print.
 * Uses 80mm-style narrow layout so it looks right on thermal printers too.
 */

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function money(minor: number): string {
  return toMajor(minor).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const PAYMENT_LABEL: Record<string, string> = {
  cash: 'Cash',
  card: 'Card',
  transfer: 'Transfer',
  other: 'Other',
};

export async function buildReceiptHtml(detail: SaleDetail): Promise<string> {
  const { sale, items } = detail;
  const storeName = (await getSetting('store_name')) || 'Assured Store';

  const itemRows = items
    .map(
      (item) => `
      <tr>
        <td>
          ${escapeHtml(item.productName)}
          <span class="muted">${item.quantity} × ${money(item.unitPriceMinor)}</span>
        </td>
        <td class="num">${money(item.lineTotalMinor)}</td>
      </tr>`,
    )
    .join('');

  const discountRow =
    sale.discountMinor > 0
      ? `<tr><td>Discount</td><td class="num">−${money(sale.discountMinor)}</td></tr>`
      : '';

  const changeRow =
    sale.changeMinor > 0
      ? `<tr><td>Change</td><td class="num">${money(sale.changeMinor)}</td></tr>`
      : '';

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #111;
      margin: 0;
      padding: 24px;
      background: #fff;
    }
    .receipt {
      max-width: 320px;
      margin: 0 auto;
    }
    h1 {
      font-size: 20px;
      text-align: center;
      margin: 0 0 4px;
    }
    .center { text-align: center; }
    .muted { color: #666; font-size: 12px; display: block; }
    .meta {
      font-size: 12px;
      color: #444;
      margin: 12px 0;
      line-height: 1.5;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    td {
      padding: 6px 0;
      border-bottom: 1px dashed #ccc;
      vertical-align: top;
    }
    td.num { text-align: right; white-space: nowrap; }
    .total td {
      border-bottom: none;
      font-size: 16px;
      font-weight: 700;
      padding-top: 10px;
    }
    .footer {
      margin-top: 20px;
      text-align: center;
      font-size: 12px;
      color: #666;
    }
    .divider { border-top: 2px solid #111; margin-top: 12px; }
  </style>
</head>
<body>
  <div class="receipt">
    <h1>${escapeHtml(storeName)}</h1>
    <div class="center muted">Sales receipt</div>

    <div class="meta">
      Receipt: <strong>${escapeHtml(sale.receiptNumber)}</strong><br />
      Date: ${formatDateTime(sale.createdAt)}<br />
      Payment: ${PAYMENT_LABEL[sale.paymentMethod] ?? escapeHtml(sale.paymentMethod)}
    </div>

    <table>
      ${itemRows}
      <tr><td>Subtotal</td><td class="num">${money(sale.subtotalMinor)}</td></tr>
      ${discountRow}
      <tr class="total"><td>TOTAL</td><td class="num">${money(sale.totalMinor)}</td></tr>
      <tr><td>Received</td><td class="num">${money(sale.amountPaidMinor)}</td></tr>
      ${changeRow}
    </table>

    <div class="divider"></div>
    <div class="footer">Thank you for shopping with us.</div>
  </div>
</body>
</html>`;
}

/**
 * Renders the receipt as a PDF and opens the system share sheet.
 *
 * expo-print's temp file lives in the app cache, which some environments
 * (Expo Go in particular) refuse to hand to the share sheet — and refuse to
 * even read when copying. So we ask expo-print for the PDF as **base64** and
 * write it ourselves into the documents directory, which is always readable.
 */
export async function shareReceiptPdf(detail: SaleDetail): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device — use Print instead.');
  }

  const html = await buildReceiptHtml(detail);
  const printed = await Print.printToFileAsync({ html, base64: true });

  const options: SharingOptions = {
    mimeType: 'application/pdf',
    dialogTitle: `Receipt ${detail.sale.receiptNumber}`,
    UTI: 'com.adobe.pdf',
  };

  // Preferred: write our own copy into documents and share that.
  if (printed.base64) {
    try {
      const target = `${FileSystem.documentDirectory}receipt-${detail.sale.receiptNumber}.pdf`;
      await FileSystem.writeAsStringAsync(target, printed.base64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      await Sharing.shareAsync(target, options);
      return;
    } catch (error) {
      console.warn('[assured] sharing the documents copy failed:', error);
    }
  }

  // Fallback: hand expo-print's own temp file straight to the share sheet.
  try {
    await Sharing.shareAsync(printed.uri, options);
    return;
  } catch (error) {
    console.warn('[assured] sharing the temp PDF failed:', error);
  }

  throw new Error('Could not share the receipt PDF — try Print instead.');
}

/** Opens the native print dialog (Android printers, AirPrint, …). */
export async function printReceipt(detail: SaleDetail): Promise<void> {
  const html = await buildReceiptHtml(detail);
  await Print.printAsync({ html });
}
