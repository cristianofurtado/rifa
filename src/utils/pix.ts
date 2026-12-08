export interface PixPayloadParams {
  pixKey: string;
  merchantName: string;
  merchantCity: string;
  amount?: number;
  txid: string;
  description?: string;
}

/**
 * Normalizes text to plain ASCII without diacritics, keeping safe characters
 * accepted by all Brazilian banking Pix parsers.
 */
export function normalizePixText(input: string, maxLength: number): string {
  const ascii = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 .\-/]/g, '')
    .trim()
    .replace(/\s+/g, ' ');

  return ascii.slice(0, maxLength);
}

/**
 * Formats an EMV TLV field: ID (2 digits) + Length (2 digits) + Value.
 */
function formatEmvField(id: string, value: string): string {
  const length = String(value.length).padStart(2, '0');
  return `${id}${length}${value}`;
}

/**
 * Computes CRC-16/CCITT-FALSE (polynomial 0x1021, initial value 0xFFFF)
 * as specified by Banco Central do Brasil (Manual do BR Code).
 */
export function computeCrc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Generates an alphanumeric TXID (max 25 chars) for static Pix BR Code.
 */
export function buildPixTxid(prefix = 'BPN'): string {
  const cleanPrefix = prefix.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6) || 'BPN';
  const timePart = Date.now().toString(36).toUpperCase();
  const randPart = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${cleanPrefix}${timePart}${randPart}`.slice(0, 25);
}

/**
 * Builds a static Pix payload compliant with Banco Central EMV / BR Code.
 */
export function generateStaticPixPayload(params: PixPayloadParams): string {
  const pixKey = params.pixKey.trim();
  if (!pixKey) {
    throw new Error('Chave Pix não configurada.');
  }
  if (
    params.amount !== undefined &&
    (!Number.isFinite(params.amount) || params.amount <= 0)
  ) {
    throw new Error('Valor do Pix deve ser maior que zero.');
  }

  const merchantName = normalizePixText(params.merchantName, 25) || 'RECEBEDOR';
  const merchantCity = normalizePixText(params.merchantCity, 15) || 'BRASILIA';
  const cleanTxid =
    params.txid === '***'
      ? '***'
      : params.txid.replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';

  // Tag 26: Merchant Account Information (GUI + Chave Pix + optional description if fits within 99 chars)
  const guiField = formatEmvField('00', 'br.gov.bcb.pix');
  const keyField = formatEmvField('01', pixKey);
  let merchantAccountValue = `${guiField}${keyField}`;

  if (params.description) {
    const cleanDesc = normalizePixText(params.description, 40);
    const descField = formatEmvField('02', cleanDesc);
    if (cleanDesc && merchantAccountValue.length + descField.length <= 99) {
      merchantAccountValue += descField;
    }
  }

  const additionalData = formatEmvField('05', cleanTxid);

  const fields = [
    formatEmvField('00', '01'), // Payload Format Indicator
    formatEmvField('01', '11'), // Point of Initiation Method (Static QR Code)
    formatEmvField('26', merchantAccountValue), // Merchant Account Information
    formatEmvField('52', '0000'), // Merchant Category Code
    formatEmvField('53', '986'), // Transaction Currency (BRL)
    ...(params.amount !== undefined
      ? [formatEmvField('54', params.amount.toFixed(2))] // Transaction Amount
      : []),
    formatEmvField('58', 'BR'), // Country Code
    formatEmvField('59', merchantName), // Merchant Name
    formatEmvField('60', merchantCity), // Merchant City
    formatEmvField('62', additionalData), // Additional Data Field Template
    '6304', // CRC16 header
  ];

  const payloadWithoutCrc = fields.join('');

  const crc = computeCrc16(payloadWithoutCrc);
  return `${payloadWithoutCrc}${crc}`;
}
