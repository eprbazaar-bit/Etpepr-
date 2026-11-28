import nodemailer from 'nodemailer';

export type EmailProviderName = 'resend' | 'sendgrid' | 'smtp' | 'none';

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface SendEmailResult {
  ok: boolean;
  provider: EmailProviderName;
  providerMessageId?: string;
  providerResponse?: string;
  errorMessage?: string;
}

export interface EmailSender {
  getProviderName: () => EmailProviderName;
  getFromAddress: () => string;
  isConfigured: () => boolean;
  sendEmail: (input: SendEmailInput) => Promise<SendEmailResult>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmailAddress(email: string): boolean {
  const cleaned = email.trim();
  return cleaned.length >= 5 && cleaned.length <= 160 && EMAIL_REGEX.test(cleaned);
}

export interface EmailProviderConfig {
  provider?: string;
  from?: string;
  resendApiKey?: string;
  sendgridApiKey?: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpSecure?: boolean;
  smtpUser?: string;
  smtpPass?: string;
}

function cleanEnvValue(value: string | undefined): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseSmtpPort(raw: string | number | undefined): number {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.trunc(raw);
  }
  if (typeof raw === 'string') {
    const parsed = Number(raw.trim());
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.trunc(parsed);
    }
  }
  return 587;
}

export function resolveSmtpSecure(smtpPort: number, explicitSecure?: boolean | string): boolean {
  if (typeof explicitSecure === 'boolean') return explicitSecure;
  if (typeof explicitSecure === 'string') {
    const normalized = explicitSecure.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
    if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  }
  return smtpPort === 465;
}

export function resolveEmailProvider(cfg: EmailProviderConfig): EmailProviderName {
  const explicit = (cfg.provider || '').trim().toLowerCase();
  const resendKey = cleanEnvValue(cfg.resendApiKey);
  const sendgridKey = cleanEnvValue(cfg.sendgridApiKey);
  const smtpHost = cleanEnvValue(cfg.smtpHost);
  const smtpUser = cleanEnvValue(cfg.smtpUser);
  const smtpPass = typeof cfg.smtpPass === 'string' && cfg.smtpPass.length > 0 ? cfg.smtpPass : undefined;

  if (explicit === 'resend' && resendKey) return 'resend';
  if (explicit === 'sendgrid' && sendgridKey) return 'sendgrid';
  if (explicit === 'smtp' && smtpHost && (smtpUser || smtpPass || cfg.smtpPort)) return 'smtp';

  if (resendKey) return 'resend';
  if (sendgridKey) return 'sendgrid';
  if (smtpHost && (smtpUser || smtpPass || cfg.smtpPort)) return 'smtp';
  return 'none';
}

export function resolveFromAddress(
  activeProvider: EmailProviderName,
  explicitFrom?: string,
  smtpUser?: string
): string {
  const cleanedFrom = cleanEnvValue(explicitFrom);
  if (cleanedFrom) return cleanedFrom;
  const cleanedSmtpUser = cleanEnvValue(smtpUser);
  if (activeProvider === 'smtp' && cleanedSmtpUser && isValidEmailAddress(cleanedSmtpUser)) {
    return `EPR Bazaar Alerts <${cleanedSmtpUser}>`;
  }
  return 'EPR Bazaar Alerts <alerts@eprbazaar.com>';
}

export function createEmailSender(customConfig?: EmailProviderConfig): EmailSender {
  const smtpPort = customConfig
    ? parseSmtpPort(customConfig.smtpPort)
    : parseSmtpPort(process.env.SMTP_PORT);
  const smtpSecure = customConfig
    ? resolveSmtpSecure(smtpPort, customConfig.smtpSecure)
    : resolveSmtpSecure(smtpPort, process.env.SMTP_SECURE);

  const cfg: EmailProviderConfig = customConfig
    ? {
        ...customConfig,
        provider: cleanEnvValue(customConfig.provider),
        from: cleanEnvValue(customConfig.from),
        resendApiKey: cleanEnvValue(customConfig.resendApiKey),
        sendgridApiKey: cleanEnvValue(customConfig.sendgridApiKey),
        smtpHost: cleanEnvValue(customConfig.smtpHost),
        smtpPort,
        smtpSecure,
        smtpUser: cleanEnvValue(customConfig.smtpUser),
        smtpPass: customConfig.smtpPass,
      }
    : {
        provider: cleanEnvValue(process.env.EMAIL_PROVIDER),
        from: cleanEnvValue(process.env.EMAIL_FROM),
        resendApiKey: cleanEnvValue(process.env.RESEND_API_KEY),
        sendgridApiKey: cleanEnvValue(process.env.SENDGRID_API_KEY),
        smtpHost: cleanEnvValue(process.env.SMTP_HOST),
        smtpPort,
        smtpSecure,
        smtpUser: cleanEnvValue(process.env.SMTP_USER),
        smtpPass: process.env.SMTP_PASS,
      };

  const activeProvider = resolveEmailProvider(cfg);
  const fromAddress = resolveFromAddress(activeProvider, cfg.from, cfg.smtpUser);

  const smtpTransport =
    activeProvider === 'smtp' && cfg.smtpHost
      ? nodemailer.createTransport({
          host: cfg.smtpHost,
          port: smtpPort,
          secure: smtpSecure,
          connectionTimeout: 10_000,
          greetingTimeout: 10_000,
          socketTimeout: 15_000,
          ...(cfg.smtpUser && cfg.smtpPass
            ? {
                auth: {
                  user: cfg.smtpUser,
                  pass: cfg.smtpPass,
                },
              }
            : {}),
        })
      : null;

  return {
    getProviderName: () => activeProvider,
    getFromAddress: () => fromAddress,
    isConfigured: () => activeProvider !== 'none',
    async sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
      if (!isValidEmailAddress(input.to)) {
        return {
          ok: false,
          provider: activeProvider,
          errorMessage: `Invalid recipient email address: ${input.to}`,
        };
      }

      if (activeProvider === 'none') {
        return {
          ok: false,
          provider: 'none',
          errorMessage:
            'Transactional email provider is not configured. Set RESEND_API_KEY, SENDGRID_API_KEY, or SMTP_HOST/SMTP_USER/SMTP_PASS environment variables.',
        };
      }

      if (activeProvider === 'resend') {
        try {
          const resp = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${cfg.resendApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: fromAddress,
              to: [input.to.trim()],
              subject: input.subject,
              html: input.html,
              text: input.text,
            }),
          });
          const rawBody = await resp.text();
          if (!resp.ok) {
            return {
              ok: false,
              provider: 'resend',
              providerResponse: rawBody.slice(0, 400),
              errorMessage: `Resend HTTP ${resp.status}: ${rawBody.slice(0, 300)}`,
            };
          }
          let msgId = '';
          try {
            const parsed = JSON.parse(rawBody) as { id?: string };
            msgId = parsed.id || '';
          } catch {
            // ignore non-json
          }
          return {
            ok: true,
            provider: 'resend',
            providerMessageId: msgId,
            providerResponse: rawBody.slice(0, 400),
          };
        } catch (err) {
          return {
            ok: false,
            provider: 'resend',
            errorMessage: err instanceof Error ? err.message : String(err),
          };
        }
      }

      if (activeProvider === 'sendgrid') {
        try {
          const matchFrom = fromAddress.match(/^(.*)<([^>]+)>$/);
          const fromEmail = matchFrom ? matchFrom[2].trim() : fromAddress.trim();
          const fromName = matchFrom ? matchFrom[1].trim() : 'EPR Bazaar';

          const resp = await fetch('https://api.sendgrid.com/v3/mail/send', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${cfg.sendgridApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              personalizations: [{ to: [{ email: input.to.trim() }] }],
              from: { email: fromEmail, name: fromName },
              subject: input.subject,
              content: [
                { type: 'text/plain', value: input.text },
                { type: 'text/html', value: input.html },
              ],
            }),
          });
          const rawBody = await resp.text();
          if (!resp.ok) {
            return {
              ok: false,
              provider: 'sendgrid',
              providerResponse: rawBody.slice(0, 400),
              errorMessage: `SendGrid HTTP ${resp.status}: ${rawBody.slice(0, 300)}`,
            };
          }
          return {
            ok: true,
            provider: 'sendgrid',
            providerMessageId: resp.headers.get('x-message-id') || '',
            providerResponse: `HTTP ${resp.status}`,
          };
        } catch (err) {
          return {
            ok: false,
            provider: 'sendgrid',
            errorMessage: err instanceof Error ? err.message : String(err),
          };
        }
      }

      // SMTP via nodemailer
      if (!smtpTransport) {
        return {
          ok: false,
          provider: 'smtp',
          errorMessage: 'SMTP transport failed to initialize.',
        };
      }
      try {
        const info = await smtpTransport.sendMail({
          from: fromAddress,
          to: input.to.trim(),
          subject: input.subject,
          text: input.text,
          html: input.html,
        });
        return {
          ok: true,
          provider: 'smtp',
          providerMessageId: info.messageId || '',
          providerResponse: String(info.response || '250 OK').slice(0, 400),
        };
      } catch (err) {
        return {
          ok: false,
          provider: 'smtp',
          errorMessage: err instanceof Error ? err.message : String(err),
        };
      }
    },
  };
}
