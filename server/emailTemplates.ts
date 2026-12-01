import { formatPortalRate } from '../shared/platformMargin.ts';

export type NotificationDirection = 'buyer_requirement' | 'seller_listing';

export interface EmailTemplatePayload {
  notificationType: NotificationDirection;
  listingId: string;
  category: string;
  subcategory: string;
  financialYear: string;
  quantity: number;
  unit: string;
  ratePerUnit: number;
  location: string;
  timestampIso: string;
  appBaseUrl: string;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatINRValue(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDateTimeIST(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }) + ' IST';
}

export function buildListingEmailContent(payload: EmailTemplatePayload): {
  subject: string;
  html: string;
  text: string;
} {
  const isBuyerReq = payload.notificationType === 'buyer_requirement';
  const listingTypeLabel = isBuyerReq ? 'Buying Requirement' : 'Selling Offer';
  const rateLabel = isBuyerReq ? 'Buying Rate' : 'Selling Rate';
  const subject = isBuyerReq
    ? `New Buying Requirement Available – ${payload.category} | EPR Bazaar`
    : `New Selling Offer Available – ${payload.category} | EPR Bazaar`;

  const baseUrl = (payload.appBaseUrl || 'https://etp.eprbazaar.com').replace(/\/+$/, '');
  const logoUrl = `${baseUrl}/assets/aistudio/image_79df0364.png`;
  const viewListingUrl = `${baseUrl}/?page=login&listing=${encodeURIComponent(payload.listingId)}&type=${encodeURIComponent(payload.notificationType)}`;

  const formattedQty = `${payload.quantity.toLocaleString('en-IN')} ${payload.unit}`;
  const formattedRate = formatPortalRate(payload.ratePerUnit, payload.unit);
  const formattedDate = formatDateTimeIST(payload.timestampIso);
  const safeLocation = payload.location.trim() || 'India (Verified Participant)';

  const badgeBg = isBuyerReq ? '#DBEAFE' : '#DCFCE7';
  const badgeText = isBuyerReq ? '#1E3A8A' : '#15803D';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F7FB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0A172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F4F7FB;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:10px;overflow:hidden;">
          <tr>
            <td style="padding:20px 28px;border-bottom:1px solid #E2E8F0;background-color:#FFFFFF;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="left" valign="middle">
                    <table role="presentation" cellspacing="0" cellpadding="0">
                      <tr>
                        <td valign="middle" style="padding-right:10px;">
                          <img src="${escapeHtml(logoUrl)}" alt="EPR Bazaar | EPR Trading Platform" style="height:40px;width:40px;display:block;border:0;border-radius:8px;" />
                        </td>
                        <td valign="middle">
                          <div style="font-size:16px;font-weight:700;color:#0A172A;line-height:1.2;">EPR Bazaar</div>
                          <div style="font-size:11px;font-weight:500;color:#475569;line-height:1.2;">EPR Trading Platform</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;padding:5px 10px;border-radius:4px;background-color:${badgeBg};color:${badgeText};font-size:11px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;">
                      ${escapeHtml(listingTypeLabel)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:26px 28px 12px 28px;">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#16A36A;margin-bottom:6px;">
                ETP – EPR Bazaar Category Alert
              </div>
              <h1 style="margin:0 0 10px 0;font-size:20px;line-height:1.3;font-weight:700;color:#0A172A;">
                ${escapeHtml(subject)}
              </h1>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#475569;">
                A new verified ${escapeHtml(listingTypeLabel.toLowerCase())} matching your registered EPR category (<strong>${escapeHtml(payload.category)}</strong>) has just been published on ETP – EPR Bazaar.
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:12px 28px 20px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;border-collapse:collapse;">
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #E2E8F0;font-size:12px;color:#64748B;width:42%;">Listing Type</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #E2E8F0;font-size:13px;font-weight:700;color:#0A172A;">${escapeHtml(listingTypeLabel)}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #E2E8F0;font-size:12px;color:#64748B;">EPR Category</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #E2E8F0;font-size:13px;font-weight:700;color:#0A172A;">${escapeHtml(payload.category)} (${escapeHtml(payload.subcategory)})</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #E2E8F0;font-size:12px;color:#64748B;">Financial Year</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #E2E8F0;font-size:13px;font-weight:600;color:#0A172A;">${escapeHtml(payload.financialYear)}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #E2E8F0;font-size:12px;color:#64748B;">Quantity</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #E2E8F0;font-size:13px;font-weight:700;font-family:monospace;color:#0A172A;">${escapeHtml(formattedQty)}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #E2E8F0;font-size:12px;color:#64748B;">${escapeHtml(rateLabel)}</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #E2E8F0;font-size:13px;font-weight:700;font-family:monospace;color:#16A36A;">${escapeHtml(formattedRate)}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #E2E8F0;font-size:12px;color:#64748B;">Location</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #E2E8F0;font-size:13px;font-weight:600;color:#0A172A;">${escapeHtml(safeLocation)}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #E2E8F0;font-size:12px;color:#64748B;">Listing Reference</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #E2E8F0;font-size:13px;font-weight:700;font-family:monospace;color:#10233F;">${escapeHtml(payload.listingId)}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;font-size:12px;color:#64748B;">Published Date &amp; Time</td>
                  <td style="padding:12px 16px;font-size:12px;font-family:monospace;color:#334155;">${escapeHtml(formattedDate)}</td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:4px 28px 24px 28px;text-align:center;">
              <a href="${escapeHtml(viewListingUrl)}" style="display:inline-block;padding:12px 28px;background-color:#10233F;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;border-radius:8px;">
                View Listing
              </a>
              <p style="margin:12px 0 0 0;font-size:11px;color:#64748B;">
                Secure login required. All negotiations and commercial coordination remain managed confidentially by ETP – EPR Bazaar facilitators.
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:18px 28px;background-color:#0A172A;color:#CBD5E1;font-size:11px;line-height:1.6;">
              <div style="font-weight:700;color:#FFFFFF;">ETP – EPR Bazaar · NYANVI ECOCLEAN PRIVATE LIMITED</div>
              <div>CIN: U38220WB2024PTC274770 · Kolkata, West Bengal, India</div>
              <div style="margin-top:4px;">
                Portal: <a href="${escapeHtml(baseUrl)}" style="color:#86EFAC;text-decoration:none;">${escapeHtml(baseUrl)}</a>
                &nbsp;|&nbsp; Support: info@eprbazaar.com
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    subject,
    '',
    `Listing Type: ${listingTypeLabel}`,
    `EPR Category: ${payload.category} (${payload.subcategory})`,
    `Financial Year: ${payload.financialYear}`,
    `Quantity: ${formattedQty}`,
    `${rateLabel}: ${formattedRate}`,
    `Location: ${safeLocation}`,
    `Listing Reference: ${payload.listingId}`,
    `Date & Time: ${formattedDate}`,
    '',
    `View Listing (Secure Login): ${viewListingUrl}`,
    '',
    'ETP – EPR Bazaar | NYANVI ECOCLEAN PRIVATE LIMITED',
  ].join('\n');

  return { subject, html, text };
}

export interface RequirementCreatedSellerEmailPayload {
  requirementId: string;
  eprCategory: string;
  categoryName: string;
  subcategory: string;
  financialYear: string;
  requiredQty: number;
  unit: string;
  maxBuyingRate: number;
  requiredDate?: string;
  timestampIso: string;
  appBaseUrl: string;
}

export interface SellerOfferSubmittedBuyerEmailPayload {
  offerId: string;
  requirementId: string;
  eprCategory: string;
  categoryName: string;
  subcategory: string;
  financialYear: string;
  sellerCompanyName: string;
  rate: number;
  quantity: number;
  unit: string;
  validityDate: string;
  remarks?: string;
  timestampIso: string;
  appBaseUrl: string;
}

export interface RateCounterEmailPayload {
  offerId: string;
  requirementId: string;
  eprCategory: string;
  categoryName: string;
  subcategory: string;
  financialYear: string;
  quantity: number;
  unit: string;
  previousRate: number;
  counterRate: number;
  counterBy: 'buyer' | 'seller';
  counterNote?: string;
  validityDate: string;
  timestampIso: string;
  appBaseUrl: string;
}

function buildBrandedNotificationEmail(params: {
  subject: string;
  badgeLabel: string;
  badgeBg: string;
  badgeText: string;
  kicker: string;
  introHtml: string;
  rows: Array<{ label: string; value: string; mono?: boolean; highlight?: boolean }>;
  ctaLabel: string;
  ctaUrl: string;
  appBaseUrl: string;
}): { subject: string; html: string; text: string } {
  const baseUrl = (params.appBaseUrl || 'https://etp.eprbazaar.com').replace(/\/+$/, '');
  const logoUrl = `${baseUrl}/assets/aistudio/image_79df0364.png`;
  const rowsHtml = params.rows
    .map((row, idx) => {
      const border = idx < params.rows.length - 1 ? 'border-bottom:1px solid #E2E8F0;' : '';
      const font = row.mono ? 'font-family:monospace;' : '';
      const color = row.highlight ? 'color:#16A36A;' : 'color:#0A172A;';
      return `<tr>
        <td style="padding:11px 16px;${border}font-size:12px;color:#64748B;width:42%;">${escapeHtml(row.label)}</td>
        <td style="padding:11px 16px;${border}font-size:13px;font-weight:700;${font}${color}">${escapeHtml(row.value)}</td>
      </tr>`;
    })
    .join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(params.subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F7FB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0A172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F4F7FB;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:10px;overflow:hidden;">
          <tr>
            <td style="padding:20px 28px;border-bottom:1px solid #E2E8F0;background-color:#FFFFFF;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="left" valign="middle">
                    <table role="presentation" cellspacing="0" cellpadding="0">
                      <tr>
                        <td valign="middle" style="padding-right:10px;">
                          <img src="${escapeHtml(logoUrl)}" alt="EPR Bazaar | EPR Trading Platform" style="height:40px;width:40px;display:block;border:0;border-radius:8px;" />
                        </td>
                        <td valign="middle">
                          <div style="font-size:16px;font-weight:700;color:#0A172A;line-height:1.2;">EPR Bazaar</div>
                          <div style="font-size:11px;font-weight:500;color:#475569;line-height:1.2;">EPR Trading Platform</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;padding:5px 10px;border-radius:4px;background-color:${params.badgeBg};color:${params.badgeText};font-size:11px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;">
                      ${escapeHtml(params.badgeLabel)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px 12px 28px;">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#16A36A;margin-bottom:6px;">
                ${escapeHtml(params.kicker)}
              </div>
              <h1 style="margin:0 0 10px 0;font-size:19px;line-height:1.3;font-weight:700;color:#0A172A;">
                ${escapeHtml(params.subject)}
              </h1>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#475569;">${params.introHtml}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 28px 20px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;border-collapse:collapse;">
                ${rowsHtml}
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:4px 28px 24px 28px;text-align:center;">
              <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;padding:12px 28px;background-color:#10233F;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;border-radius:8px;">
                ${escapeHtml(params.ctaLabel)}
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background-color:#0A172A;color:#CBD5E1;font-size:11px;line-height:1.6;">
              <div style="font-weight:700;color:#FFFFFF;">ETP – EPR Bazaar · NYANVI ECOCLEAN PRIVATE LIMITED</div>
              <div>CIN: U38220WB2024PTC274770 · Kolkata, West Bengal, India</div>
              <div style="margin-top:4px;">
                Portal: <a href="${escapeHtml(baseUrl)}" style="color:#86EFAC;text-decoration:none;">${escapeHtml(baseUrl)}</a>
                &nbsp;|&nbsp; Support: info@eprbazaar.com
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    params.subject,
    '',
    ...params.rows.map((r) => `${r.label}: ${r.value}`),
    '',
    `${params.ctaLabel}: ${params.ctaUrl}`,
    '',
    'ETP – EPR Bazaar | NYANVI ECOCLEAN PRIVATE LIMITED',
  ].join('\n');

  return { subject: params.subject, html, text };
}

export function buildRequirementCreatedSellerEmail(
  payload: RequirementCreatedSellerEmailPayload
): { subject: string; html: string; text: string } {
  const baseUrl = (payload.appBaseUrl || 'https://etp.eprbazaar.com').replace(/\/+$/, '');
  const formattedQty = `${payload.requiredQty.toLocaleString('en-IN')} ${payload.unit}`;
  const formattedRate = formatPortalRate(payload.maxBuyingRate, payload.unit);
  return buildBrandedNotificationEmail({
    subject: `New Open Buyer Requirement – ${payload.categoryName} | EPR Bazaar`,
    badgeLabel: 'Buyer Requirement',
    badgeBg: '#DBEAFE',
    badgeText: '#1E3A8A',
    kicker: 'ETP – EPR Bazaar Seller Matching Alert',
    introHtml: `A new open buying requirement matching your approved <strong>${escapeHtml(payload.eprCategory)}</strong> category is now available on your Seller Dashboard.`,
    rows: [
      { label: 'Requirement ID', value: payload.requirementId, mono: true },
      { label: 'EPR Category', value: `${payload.categoryName} (${payload.subcategory})` },
      { label: 'Financial Year', value: payload.financialYear || 'Current FY' },
      { label: 'Required Quantity', value: formattedQty, mono: true },
      { label: 'Target Buying Rate', value: formattedRate, mono: true, highlight: true },
      ...(payload.requiredDate ? [{ label: 'Required By', value: payload.requiredDate }] : []),
      { label: 'Published', value: formatDateTimeIST(payload.timestampIso), mono: true },
    ],
    ctaLabel: 'Review Requirement & Submit Offer',
    ctaUrl: `${baseUrl}/?page=login`,
    appBaseUrl: baseUrl,
  });
}

export function buildSellerOfferSubmittedBuyerEmail(
  payload: SellerOfferSubmittedBuyerEmailPayload
): { subject: string; html: string; text: string } {
  const baseUrl = (payload.appBaseUrl || 'https://etp.eprbazaar.com').replace(/\/+$/, '');
  const formattedQty = `${payload.quantity.toLocaleString('en-IN')} ${payload.unit}`;
  const formattedRate = formatPortalRate(payload.rate, payload.unit);
  return buildBrandedNotificationEmail({
    subject: `New Seller Offer Received – ${payload.categoryName} | EPR Bazaar`,
    badgeLabel: 'Seller Offer',
    badgeBg: '#DCFCE7',
    badgeText: '#15803D',
    kicker: 'ETP – EPR Bazaar Buyer Offer Alert',
    introHtml: `A verified recycler has submitted an offer for your requirement <strong>${escapeHtml(payload.requirementId)}</strong>. Review and Accept, Reject, or Counter Rate in your Buyer Dashboard.`,
    rows: [
      { label: 'Offer Reference', value: payload.offerId, mono: true },
      { label: 'Requirement ID', value: payload.requirementId, mono: true },
      { label: 'EPR Category', value: `${payload.categoryName} (${payload.subcategory})` },
      { label: 'Offered Rate', value: formattedRate, mono: true, highlight: true },
      { label: 'Offered Quantity', value: formattedQty, mono: true },
      { label: 'Valid Until', value: payload.validityDate || '—' },
      ...(payload.remarks ? [{ label: 'Seller Remarks', value: payload.remarks }] : []),
      { label: 'Submitted', value: formatDateTimeIST(payload.timestampIso), mono: true },
    ],
    ctaLabel: 'Review Offer in Buyer Dashboard',
    ctaUrl: `${baseUrl}/?page=login`,
    appBaseUrl: baseUrl,
  });
}

export function buildRateCounterEmail(
  payload: RateCounterEmailPayload
): { subject: string; html: string; text: string } {
  const baseUrl = (payload.appBaseUrl || 'https://etp.eprbazaar.com').replace(/\/+$/, '');
  const senderLabel = payload.counterBy === 'buyer' ? 'Buyer' : 'Seller';
  const formattedQty = `${payload.quantity.toLocaleString('en-IN')} ${payload.unit}`;
  const formattedPrev = formatPortalRate(payload.previousRate, payload.unit);
  const formattedCounter = formatPortalRate(payload.counterRate, payload.unit);
  return buildBrandedNotificationEmail({
    subject: `Counter Rate Proposal (${formattedCounter}) – ${payload.categoryName} | EPR Bazaar`,
    badgeLabel: 'Counter Rate',
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
    kicker: 'ETP – EPR Bazaar Rate Negotiation Alert',
    introHtml: `The ${escapeHtml(senderLabel.toLowerCase())} has proposed a counter rate for offer <strong>${escapeHtml(payload.offerId)}</strong> on requirement <strong>${escapeHtml(payload.requirementId)}</strong>.`,
    rows: [
      { label: 'Offer Reference', value: payload.offerId, mono: true },
      { label: 'Requirement ID', value: payload.requirementId, mono: true },
      { label: 'EPR Category', value: `${payload.categoryName} (${payload.subcategory})` },
      { label: 'Quantity', value: formattedQty, mono: true },
      { label: 'Previous Rate', value: formattedPrev, mono: true },
      { label: 'Proposed Counter Rate', value: formattedCounter, mono: true, highlight: true },
      { label: 'Valid Until', value: payload.validityDate || '—' },
      ...(payload.counterNote ? [{ label: 'Negotiation Note', value: payload.counterNote }] : []),
      { label: 'Updated', value: formatDateTimeIST(payload.timestampIso), mono: true },
    ],
    ctaLabel: 'Respond to Counter Rate',
    ctaUrl: `${baseUrl}/?page=login`,
    appBaseUrl: baseUrl,
  });
}

