export interface BillTemplateData {
  billNumber: string;
  billingMonth: string;
  category: string;
  status: string;
  dueDate: string;
  generatedDate: string;
  amount: number;
  paidAmount: number;
  currencySymbol: string;
  society: {
    name: string;
    legalName?: string | null;
    registrationNo?: string | null;
    address: string;
    city: string;
    state: string;
    pincode: string;
    email: string;
    contactNumber: string;
  };
  unit: {
    unitNumber: string;
    buildingName: string;
    wingName?: string | null;
    floor: number;
    type: string;
  };
  resident?: {
    name: string;
    phone?: string | null;
    email?: string | null;
  } | null;
  items: { description: string; amount: number }[];
}

function fmt(amount: number, symbol: string): string {
  return `${symbol}${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function esc(value: string | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

interface ThemeConfig {
  title: string;
  subtitle: string;
  accent: string;
  softBg: string;
  footerNote: string;
}

const TEMPLATE_THEMES: Record<string, ThemeConfig> = {
  maintenance: {
    title: 'MONTHLY MAINTENANCE BILL',
    subtitle: 'Co-operative Housing Society Maintenance Demand Notice',
    accent: '#0f766e',
    softBg: '#f0fdfa',
    footerNote:
      'Please pay on or before the due date to avoid late payment charges as per society bylaws.',
  },
  water: {
    title: 'WATER CHARGES BILL',
    subtitle: 'Monthly Water Supply & Usage Billing Statement',
    accent: '#0369a1',
    softBg: '#f0f9ff',
    footerNote:
      'Water charges are billed based on society water supply allocation and applicable tariff.',
  },
  event: {
    title: 'EVENT / CONTRIBUTION RECEIPT',
    subtitle: 'Special Community Event & Welfare Contribution',
    accent: '#6d28d9',
    softBg: '#f5f3ff',
    footerNote:
      'Thank you for your generous contribution towards our community celebration.',
  },
  general: {
    title: 'SOCIETY INVOICE',
    subtitle: 'Official Billing Statement',
    accent: '#334155',
    softBg: '#f8fafc',
    footerNote:
      'This is a computer-generated invoice and does not require a physical signature.',
  },
};

export function renderBillHtml(data: BillTemplateData): string {
  const cat = (data.category || 'general').toLowerCase();
  const theme =
    TEMPLATE_THEMES[
      cat.includes('water')
        ? 'water'
        : cat.includes('event') || cat.includes('pooja') || cat.includes('festival')
          ? 'event'
          : cat.includes('maintenance')
            ? 'maintenance'
            : 'general'
    ];

  const balance = Math.max(0, data.amount - data.paidAmount);
  const statusColor =
    data.status === 'paid'
      ? '#15803d'
      : data.status === 'partial'
        ? '#b45309'
        : '#b91c1c';

  const itemsHtml = data.items.length
    ? data.items
        .map((i) => {
          const isPenalty = /late|penalty/i.test(i.description);
          return `
      <tr${isPenalty ? ' style="color:#dc2626;font-weight:600;"' : ''}>
        <td>${esc(i.description)}</td>
        <td class="right">${fmt(i.amount, data.currencySymbol)}</td>
      </tr>`;
        })
        .join('')
    : `
      <tr>
        <td>${esc(theme.title)} — ${esc(data.billingMonth)}</td>
        <td class="right">${fmt(data.amount, data.currencySymbol)}</td>
      </tr>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${esc(data.billNumber)} — ${esc(theme.title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; background: #ffffff; }
    .sheet { max-width: 794px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; }
    .header { background: ${theme.accent}; color: #ffffff; padding: 20px 24px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
    .soc-name { font-size: 20px; font-weight: 800; margin: 0; }
    .soc-meta { font-size: 11px; opacity: 0.9; margin-top: 4px; line-height: 1.4; }
    .bill-type { text-align: right; }
    .bill-type h1 { font-size: 14px; font-weight: 800; letter-spacing: 0.06em; margin: 0; }
    .bill-type p { font-size: 11px; opacity: 0.9; margin: 4px 0 0; }
    .body { padding: 20px 24px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; background: ${theme.softBg}; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; font-size: 12px; }
    .label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; }
    .val { font-size: 13px; font-weight: 700; margin-top: 2px; }
    .sub { font-size: 11px; color: #475569; margin-top: 2px; }
    .status-pill { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; text-transform: uppercase; color: ${statusColor}; border: 1px solid ${statusColor}; background: #ffffff; }
    table { width: 100%; border-collapse: collapse; margin-top: 18px; font-size: 12px; }
    th { text-align: left; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #475569; padding: 10px 12px; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; background: #f8fafc; }
    td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; }
    .right { text-align: right; }
    .totals { margin-top: 16px; margin-left: auto; width: 280px; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; font-size: 12px; }
    .totals .row { display: flex; justify-content: space-between; padding: 4px 0; }
    .totals .grand { font-size: 14px; font-weight: 800; color: ${theme.accent}; border-top: 1px solid #cbd5e1; margin-top: 6px; padding-top: 8px; }
    .footer { margin-top: 20px; padding-top: 12px; border-top: 1px dashed #cbd5e1; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; align-items: center; }
    .print-bar { max-width: 794px; margin: 0 auto 12px; text-align: right; }
    .print-btn { background: ${theme.accent}; color: #fff; border: none; padding: 8px 16px; border-radius: 6px; font-size: 12px; font-weight: 700; cursor: pointer; }
    @media print {
      body { padding: 0; }
      .print-bar { display: none; }
      .sheet { border: none; border-radius: 0; }
    }
  </style>
</head>
<body>
  <div class="print-bar">
    <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <div class="sheet">
    <div class="header">
      <div>
        <p class="soc-name">${esc(data.society.legalName || data.society.name)}</p>
        <div class="soc-meta">
          ${esc(data.society.address)}, ${esc(data.society.city)}, ${esc(data.society.state)} - ${esc(data.society.pincode)}<br/>
          ${data.society.registrationNo ? `Reg. No: ${esc(data.society.registrationNo)} • ` : ''}${esc(data.society.contactNumber)} • ${esc(data.society.email)}
        </div>
      </div>
      <div class="bill-type">
        <h1>${esc(theme.title)}</h1>
        <p>${esc(data.billNumber)}</p>
        <p style="margin-top:6px;"><span class="status-pill">${esc(data.status)}</span></p>
      </div>
    </div>
    <div class="body">
      <div class="grid">
        <div>
          <div class="label">Billed To Flat</div>
          <div class="val">Flat ${esc(data.unit.unitNumber)} (${esc(data.unit.type)})</div>
          <div class="sub">${esc(data.unit.buildingName)}${data.unit.wingName ? ` • ${esc(data.unit.wingName)}` : ''} • Floor ${data.unit.floor === 0 ? 'Ground' : data.unit.floor}</div>
        </div>
        <div>
          <div class="label">Resident / Occupant</div>
          <div class="val">${esc(data.resident?.name || 'Unassigned')}</div>
          <div class="sub">${esc(data.resident?.phone || '')}${data.resident?.phone && data.resident?.email ? ' • ' : ''}${esc(data.resident?.email || '')}</div>
        </div>
        <div>
          <div class="label">Billing Period</div>
          <div class="val">${esc(data.billingMonth)}</div>
        </div>
        <div>
          <div class="label">Due Date / Generated</div>
          <div class="val">${esc(data.dueDate)}</div>
          <div class="sub">Generated: ${esc(data.generatedDate)}</div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Item Description</th>
            <th class="right">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>

      <div class="totals">
        <div class="row"><span>Total Bill Amount</span><strong>${fmt(data.amount, data.currencySymbol)}</strong></div>
        <div class="row"><span>Amount Paid</span><strong style="color:#15803d;">${fmt(data.paidAmount, data.currencySymbol)}</strong></div>
        <div class="row grand"><span>Balance Due</span><span>${fmt(balance, data.currencySymbol)}</span></div>
      </div>

      <div class="footer">
        <span style="color:#dc2626;font-weight:600;">${esc(theme.footerNote)}</span>
        <span>SocioSmart</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}
