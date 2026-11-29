import crypto from 'crypto';
import QRCode from 'qrcode';
import { db } from './db.ts';

export type AsaasBillingType = 'PIX' | 'BOLETO' | 'DEBIT_CARD' | 'CREDIT_CARD';

export interface AsaasCardInput {
  holderName: string;
  number: string;
  expiryMonth: string;
  expiryYear: string;
  ccv: string;
  postalCode?: string;
  addressNumber?: string;
  remoteIp?: string;
}

export interface AsaasCheckoutInput {
  faturaId: number;
  studentName: string;
  studentEmail: string;
  studentCpf: string;
  studentPhone?: string;
  studentAddress?: string;
  amountCents: number;
  dueDate: string;
  description: string;
  billingType: AsaasBillingType;
  paymentMode: 'unico' | 'recorrente';
  totalInstallments?: number;
  cardInstallments?: number;
  cardData?: AsaasCardInput | null;
  existingCustomerId?: string | null;
}

export interface AsaasCheckoutResult {
  mode: 'live' | 'sandbox_local';
  status: 'PENDING' | 'CONFIRMED';
  paidAt: string | null;
  asaasCustomerId: string;
  asaasPaymentId: string;
  asaasSubscriptionId: string | null;
  asaasInvoiceUrl: string;
  pixQrCodeBase64: string | null;
  pixCopyPaste: string | null;
  boletoDigitableLine: string | null;
  cardInstallments: number;
  cardLast4: string | null;
  cardBrand: string | null;
  cardHolderName: string | null;
}

function getAsaasConfig() {
  const apiKey = (process.env.ASAAS_API_KEY || '').trim();
  const baseUrl = (process.env.ASAAS_API_URL || 'https://sandbox.asaas.com/api/v3').replace(/\/$/, '');
  return { apiKey, baseUrl, hasLiveKey: apiKey.length > 0 };
}

function cleanDigits(val: string): string {
  return val.replace(/\D/g, '');
}

function detectCardBrand(digits: string): string {
  if (/^4/.test(digits)) return 'VISA';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'MASTERCARD';
  if (/^(4011|4312|4389|4514|4576|5041|5066|5090|6277|6362|6363|6504|6505|6516|6550)/.test(digits)) return 'ELO';
  if (/^3[47]/.test(digits)) return 'AMEX';
  if (/^(606282|3841)/.test(digits)) return 'HIPERCARD';
  return 'CARTÃO';
}

function passesLuhn(digits: string): boolean {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function validateAndMaskCard(card: AsaasCardInput) {
  const holderName = String(card.holderName || '').trim();
  if (holderName.length < 3) {
    throw new Error('Informe o nome do titular impresso no cartão.');
  }

  const cleanNumber = cleanDigits(String(card.number || ''));
  if (cleanNumber.length < 13 || cleanNumber.length > 19 || !passesLuhn(cleanNumber)) {
    throw new Error('Número do cartão inválido. Confira os dígitos informados.');
  }

  const expMonthNum = Number(cleanDigits(String(card.expiryMonth || '')));
  let expYearRaw = cleanDigits(String(card.expiryYear || ''));
  if (expYearRaw.length === 2) {
    expYearRaw = `20${expYearRaw}`;
  }
  const expYearNum = Number(expYearRaw);

  if (expMonthNum < 1 || expMonthNum > 12 || expYearRaw.length !== 4) {
    throw new Error('Validade do cartão inválida (use MM/AA).');
  }

  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth() + 1;
  if (expYearNum < currentYear || (expYearNum === currentYear && expMonthNum < currentMonth)) {
    throw new Error('O cartão informado está vencido.');
  }

  const ccv = cleanDigits(String(card.ccv || ''));
  if (ccv.length < 3 || ccv.length > 4) {
    throw new Error('Código de segurança (CVV) inválido.');
  }

  return {
    holderName: holderName.toUpperCase(),
    cleanNumber,
    last4: cleanNumber.slice(-4),
    brand: detectCardBrand(cleanNumber),
    expMonth: String(expMonthNum).padStart(2, '0'),
    expYear: expYearRaw,
    ccv,
    postalCode: cleanDigits(String(card.postalCode || '')) || '30130000',
    addressNumber: String(card.addressNumber || '100').trim() || '100',
    remoteIp: String(card.remoteIp || '127.0.0.1')
  };
}

function addMonthsIso(isoDate: string, months = 1): string {
  const base = isoDate ? new Date(`${isoDate.slice(0, 10)}T12:00:00Z`) : new Date();
  if (Number.isNaN(base.getTime())) {
    return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }
  base.setUTCMonth(base.getUTCMonth() + months);
  return base.toISOString().slice(0, 10);
}

function crc16Ccitt(str: string): string {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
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

export function buildEmvPixPayload(amountCents: number, txId: string): string {
  const amountStr = (amountCents / 100).toFixed(2);
  const merchantKey = 'pix@ived.edu.br';
  const gui = '0014br.gov.bcb.pix';
  const keyField = `01${String(merchantKey.length).padStart(2, '0')}${merchantKey}`;
  const maiContent = `${gui}${keyField}`;
  const mai = `26${String(maiContent.length).padStart(2, '0')}${maiContent}`;

  const merchantName = 'INSTITUTO VOCARE IVED';
  const merchantCity = 'BELO HORIZONTE';
  const cleanTx = txId.replace(/[^A-Za-z0-9]/g, '').slice(0, 20) || 'IVEDPIX001';
  const addData = `05${String(cleanTx.length).padStart(2, '0')}${cleanTx}`;

  const raw =
    '000201' +
    mai +
    '52040000' +
    '5303986' +
    `54${String(amountStr.length).padStart(2, '0')}${amountStr}` +
    '5802BR' +
    `59${String(merchantName.length).padStart(2, '0')}${merchantName}` +
    `60${String(merchantCity.length).padStart(2, '0')}${merchantCity}` +
    `62${String(addData.length).padStart(2, '0')}${addData}` +
    '6304';

  return `${raw}${crc16Ccitt(raw)}`;
}

export async function generateQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 280,
    margin: 2,
    color: {
      dark: '#1F2937',
      light: '#FFFFFF'
    }
  });
}

async function asaasRequest(path: string, method: string, body?: unknown) {
  const { apiKey, baseUrl } = getAsaasConfig();
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      access_token: apiKey
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json();
  if (!res.ok) {
    const errMsg = data?.errors?.[0]?.description || `Erro Asaas HTTP ${res.status}`;
    throw new Error(errMsg);
  }
  return data;
}

export async function ensureFaturaPixQr<T extends Record<string, any>>(fatura: T): Promise<T> {
  if (!fatura || fatura.billing_type !== 'PIX') {
    return fatura;
  }

  let copyPaste = fatura.pix_copy_paste as string | null;
  let qrBase64 = fatura.pix_qr_code_base64 as string | null;
  let dirty = false;

  if (!copyPaste) {
    copyPaste = buildEmvPixPayload(Number(fatura.amount_cents || 0), `IVEDFAT${fatura.id}`);
    dirty = true;
  }

  if (!qrBase64 && copyPaste) {
    qrBase64 = await generateQrDataUrl(copyPaste);
    dirty = true;
  }

  if (dirty && fatura.id) {
    db.prepare('UPDATE faturas SET pix_copy_paste = ?, pix_qr_code_base64 = ? WHERE id = ?').run(
      copyPaste,
      qrBase64,
      fatura.id
    );
  }

  return {
    ...fatura,
    pix_copy_paste: copyPaste,
    pix_qr_code_base64: qrBase64
  };
}

export async function createAsaasCheckout(input: AsaasCheckoutInput): Promise<AsaasCheckoutResult> {
  const { hasLiveKey } = getAsaasConfig();
  const amountReais = Number((input.amountCents / 100).toFixed(2));
  const cardInstallments =
    input.billingType === 'CREDIT_CARD' && input.paymentMode === 'unico'
      ? Math.min(5, Math.max(1, Math.round(Number(input.cardInstallments || 1))))
      : 1;

  const validatedCard =
    (input.billingType === 'CREDIT_CARD' || input.billingType === 'DEBIT_CARD') && input.cardData
      ? validateAndMaskCard(input.cardData)
      : null;

  if (hasLiveKey) {
    let customerId = input.existingCustomerId || '';
    if (!customerId) {
      const cpfDigits = cleanDigits(input.studentCpf);
      const search = await asaasRequest(`/customers?cpfCnpj=${encodeURIComponent(cpfDigits)}`, 'GET');
      if (search?.data?.length > 0) {
        customerId = search.data[0].id;
      } else {
        const createdCustomer = await asaasRequest('/customers', 'POST', {
          name: input.studentName,
          email: input.studentEmail,
          cpfCnpj: cpfDigits,
          mobilePhone: input.studentPhone ? cleanDigits(input.studentPhone) : undefined,
          externalReference: `IVED_STUDENT_${input.faturaId}`
        });
        customerId = createdCustomer.id;
      }
    }

    let paymentId = '';
    let subscriptionId: string | null = null;
    let invoiceUrl = '';
    let status: 'PENDING' | 'CONFIRMED' = 'PENDING';
    let paidAt: string | null = null;

    const cardPayload = validatedCard
      ? {
          creditCard: {
            holderName: validatedCard.holderName,
            number: validatedCard.cleanNumber,
            expiryMonth: validatedCard.expMonth,
            expiryYear: validatedCard.expYear,
            ccv: validatedCard.ccv
          },
          creditCardHolderInfo: {
            name: validatedCard.holderName,
            email: input.studentEmail,
            cpfCnpj: cleanDigits(input.studentCpf),
            postalCode: validatedCard.postalCode,
            addressNumber: validatedCard.addressNumber,
            phone: input.studentPhone ? cleanDigits(input.studentPhone) : '31999990000'
          },
          remoteIp: validatedCard.remoteIp
        }
      : null;

    if (input.paymentMode === 'recorrente') {
      const subPayload: Record<string, unknown> = {
        customer: customerId,
        billingType: input.billingType === 'DEBIT_CARD' ? 'CREDIT_CARD' : input.billingType,
        value: amountReais,
        nextDueDate: input.dueDate,
        cycle: 'MONTHLY',
        description: input.description,
        externalReference: `IVED_FATURA_${input.faturaId}`,
        ...(input.billingType === 'CREDIT_CARD' && cardPayload ? cardPayload : {})
      };
      if (input.totalInstallments && input.totalInstallments > 1) {
        subPayload.maxPayments = input.totalInstallments;
      }
      const sub = await asaasRequest('/subscriptions', 'POST', subPayload);
      subscriptionId = sub.id;
      const subPayments = await asaasRequest(`/subscriptions/${subscriptionId}/payments`, 'GET');
      const firstPayment = subPayments?.data?.[0];
      paymentId = firstPayment?.id || `pay_${subscriptionId}`;
      invoiceUrl = firstPayment?.invoiceUrl || `https://sandbox.asaas.com/i/${paymentId}`;
      if (firstPayment?.status === 'CONFIRMED' || firstPayment?.status === 'RECEIVED') {
        status = 'CONFIRMED';
        paidAt = new Date().toISOString();
      }
    } else {
      const payPayload: Record<string, unknown> = {
        customer: customerId,
        billingType: input.billingType,
        dueDate: input.dueDate,
        description: input.description,
        externalReference: `IVED_FATURA_${input.faturaId}`
      };

      if (input.billingType === 'CREDIT_CARD' && cardInstallments > 1) {
        payPayload.installmentCount = cardInstallments;
        payPayload.totalValue = amountReais;
      } else {
        payPayload.value = amountReais;
      }

      if (input.billingType === 'CREDIT_CARD' && cardPayload) {
        Object.assign(payPayload, cardPayload);
      }

      const pay = await asaasRequest('/payments', 'POST', payPayload);
      paymentId = pay.id;
      invoiceUrl = pay.invoiceUrl || `https://sandbox.asaas.com/i/${paymentId}`;
      if (pay.status === 'CONFIRMED' || pay.status === 'RECEIVED') {
        status = 'CONFIRMED';
        paidAt = new Date().toISOString();
      }
    }

    let pixQrCodeBase64: string | null = null;
    let pixCopyPaste: string | null = null;
    let boletoDigitableLine: string | null = null;

    if (input.billingType === 'PIX' && paymentId) {
      const pixData = await asaasRequest(`/payments/${paymentId}/pixQrCode`, 'GET');
      pixQrCodeBase64 = pixData.encodedImage ? `data:image/png;base64,${pixData.encodedImage}` : null;
      pixCopyPaste = pixData.payload || null;
      if (pixCopyPaste && !pixQrCodeBase64) {
        pixQrCodeBase64 = await generateQrDataUrl(pixCopyPaste);
      }
    } else if (input.billingType === 'BOLETO' && paymentId) {
      const boletoData = await asaasRequest(`/payments/${paymentId}/identificationField`, 'GET');
      boletoDigitableLine = boletoData.identificationField || null;
    }

    return {
      mode: 'live',
      status,
      paidAt,
      asaasCustomerId: customerId,
      asaasPaymentId: paymentId,
      asaasSubscriptionId: subscriptionId,
      asaasInvoiceUrl: invoiceUrl,
      pixQrCodeBase64,
      pixCopyPaste,
      boletoDigitableLine,
      cardInstallments,
      cardLast4: validatedCard?.last4 || null,
      cardBrand: validatedCard?.brand || null,
      cardHolderName: validatedCard?.holderName || null
    };
  }

  // Sandbox local generator (when ASAAS_API_KEY is not configured in env)
  const suffix = crypto.randomBytes(4).toString('hex');
  const customerId = input.existingCustomerId || `cus_ived_${suffix}`;
  const paymentId = `pay_ived_${input.faturaId}_${suffix}`;
  const subscriptionId = input.paymentMode === 'recorrente' ? `sub_ived_${input.faturaId}_${suffix}` : null;
  const invoiceUrl = `https://sandbox.asaas.com/i/${paymentId}`;

  let pixQrCodeBase64: string | null = null;
  let pixCopyPaste: string | null = null;
  let boletoDigitableLine: string | null = null;
  let status: 'PENDING' | 'CONFIRMED' = 'PENDING';
  let paidAt: string | null = null;

  if (input.billingType === 'PIX') {
    pixCopyPaste = buildEmvPixPayload(input.amountCents, `IVEDFAT${input.faturaId}${suffix}`);
    pixQrCodeBase64 = await generateQrDataUrl(pixCopyPaste);
  } else if (input.billingType === 'BOLETO') {
    const padded = String(input.amountCents).padStart(10, '0');
    boletoDigitableLine = `46191.11004 00000.${String(input.faturaId).padStart(6, '0')} 02901.${suffix.slice(0, 5)} 7 1265${padded}`;
  } else if ((input.billingType === 'CREDIT_CARD' || input.billingType === 'DEBIT_CARD') && validatedCard) {
    status = 'CONFIRMED';
    paidAt = new Date().toISOString();
  }

  return {
    mode: 'sandbox_local',
    status,
    paidAt,
    asaasCustomerId: customerId,
    asaasPaymentId: paymentId,
    asaasSubscriptionId: subscriptionId,
    asaasInvoiceUrl: invoiceUrl,
    pixQrCodeBase64,
    pixCopyPaste,
    boletoDigitableLine,
    cardInstallments,
    cardLast4: validatedCard?.last4 || null,
    cardBrand: validatedCard?.brand || null,
    cardHolderName: validatedCard?.holderName || null
  };
}

export async function payInvoiceWithCard(
  faturaId: number,
  billingType: 'DEBIT_CARD' | 'CREDIT_CARD',
  cardInstallments: number,
  cardData: AsaasCardInput
) {
  const fatura = db.prepare('SELECT * FROM faturas WHERE id = ?').get(faturaId) as any;
  if (!fatura) {
    throw new Error('Fatura não encontrada.');
  }
  if (fatura.status === 'RECEIVED' || fatura.status === 'CONFIRMED') {
    throw new Error('Esta fatura já foi liquidada.');
  }

  const student = db.prepare('SELECT * FROM users WHERE id = ?').get(fatura.student_id) as any;
  const normalizedInstallments =
    billingType === 'CREDIT_CARD' && fatura.payment_mode === 'unico'
      ? Math.min(5, Math.max(1, Math.round(Number(cardInstallments || 1))))
      : 1;

  const checkout = await createAsaasCheckout({
    faturaId: fatura.id,
    studentName: student.name,
    studentEmail: student.email,
    studentCpf: student.cpf || '000.000.000-00',
    studentPhone: student.phone,
    studentAddress: student.address,
    amountCents: fatura.amount_cents,
    dueDate: fatura.due_date,
    description: fatura.description,
    billingType,
    paymentMode: fatura.payment_mode,
    totalInstallments: fatura.total_installments,
    cardInstallments: normalizedInstallments,
    cardData,
    existingCustomerId: fatura.asaas_customer_id
  });

  const nowIso = new Date().toISOString();
  const nextStatus = checkout.status === 'CONFIRMED' ? 'CONFIRMED' : 'PENDING';
  const paidAt = checkout.paidAt || (nextStatus === 'CONFIRMED' ? nowIso : null);

  db.prepare(
    `UPDATE faturas SET
      billing_type = ?,
      card_installments = ?,
      card_last4 = ?,
      card_brand = ?,
      card_holder_name = ?,
      status = ?,
      paid_at = COALESCE(?, paid_at),
      asaas_customer_id = ?,
      asaas_payment_id = ?,
      asaas_subscription_id = COALESCE(?, asaas_subscription_id),
      asaas_invoice_url = ?,
      pix_qr_code_base64 = NULL,
      pix_copy_paste = NULL,
      boleto_digitable_line = NULL,
      last_webhook_event = ?,
      last_webhook_at = ?
     WHERE id = ?`
  ).run(
    billingType,
    checkout.cardInstallments,
    checkout.cardLast4,
    checkout.cardBrand,
    checkout.cardHolderName,
    nextStatus,
    paidAt,
    checkout.asaasCustomerId,
    checkout.asaasPaymentId,
    checkout.asaasSubscriptionId,
    checkout.asaasInvoiceUrl,
    nextStatus === 'CONFIRMED' ? 'PAYMENT_CONFIRMED' : 'PAYMENT_CREATED',
    nowIso,
    fatura.id
  );

  if (nextStatus === 'CONFIRMED') {
    const overdueRemaining = (
      db
        .prepare("SELECT COUNT(*) as cnt FROM faturas WHERE enrollment_id = ? AND status = 'OVERDUE'")
        .get(fatura.enrollment_id) as { cnt: number }
    ).cnt;
    if (overdueRemaining === 0) {
      db.prepare('UPDATE enrollments SET financial_blocked = 0 WHERE id = ?').run(fatura.enrollment_id);
    }

    const modeDesc =
      billingType === 'DEBIT_CARD'
        ? 'Cartão de Débito'
        : checkout.cardInstallments > 1
          ? `Cartão de Crédito ${checkout.cardInstallments}x`
          : 'Cartão de Crédito à Vista';
    db.prepare(
      `INSERT INTO webhook_logs (event_type, asaas_payment_id, asaas_subscription_id, payload_summary, processed_ok, received_at)
       VALUES ('PAYMENT_CONFIRMED', ?, ?, ?, 1, ?)`
    ).run(
      checkout.asaasPaymentId,
      checkout.asaasSubscriptionId || fatura.asaas_subscription_id,
      `Fatura #${fatura.id} confirmada via ${modeDesc} (${checkout.cardBrand} •••• ${checkout.cardLast4})`,
      nowIso
    );
  }

  const updated = db
    .prepare(
      `SELECT f.*, cr.title as course_title, cr.area
       FROM faturas f JOIN courses cr ON cr.id = f.course_id
       WHERE f.id = ?`
    )
    .get(fatura.id);

  return { fatura: updated, checkoutMode: checkout.mode };
}

export async function activateEnrollmentSubscription(
  enrollmentId: number,
  billingType: AsaasBillingType = 'PIX'
) {
  const enr = db
    .prepare(
      `SELECT e.*, u.name as student_name, u.email as student_email, u.cpf as student_cpf, u.phone as student_phone,
              cr.id as course_id, cr.title as course_title, cr.total_price_cents, cr.installment_count, cr.allows_recurring
       FROM enrollments e
       JOIN users u ON u.id = e.student_id
       JOIN cohorts c ON c.id = e.cohort_id
       JOIN courses cr ON cr.id = c.course_id
       WHERE e.id = ?`
    )
    .get(enrollmentId) as any;

  if (!enr) {
    throw new Error('Matrícula não encontrada.');
  }
  if (!enr.allows_recurring) {
    throw new Error('Este curso não possui recorrência mensal habilitada.');
  }

  const totalInstallments = Math.max(1, Number(enr.installment_count || 6));
  const monthlyCents = Math.round(Number(enr.total_price_cents) / totalInstallments);

  db.prepare("UPDATE enrollments SET payment_mode = 'recorrente' WHERE id = ?").run(enrollmentId);

  const existingFaturas = db
    .prepare('SELECT * FROM faturas WHERE enrollment_id = ? ORDER BY installment_number ASC, id ASC')
    .all(enrollmentId) as any[];

  const existingCustomerId = existingFaturas.find((f) => f.asaas_customer_id)?.asaas_customer_id || null;
  const existingSubId = existingFaturas.find((f) => f.asaas_subscription_id)?.asaas_subscription_id || null;

  // Find an open fatura to convert/update, or create the next monthly fatura
  const openFatura = existingFaturas.find((f) => f.status === 'PENDING' || f.status === 'OVERDUE');

  if (openFatura) {
    const instNum = openFatura.installment_number || 1;
    const desc = `Mensalidade ${String(instNum).padStart(2, '0')}/${String(totalInstallments).padStart(2, '0')} — Curso Livre em ${enr.course_title}`;
    const checkout = await createAsaasCheckout({
      faturaId: openFatura.id,
      studentName: enr.student_name,
      studentEmail: enr.student_email,
      studentCpf: enr.student_cpf || '000.000.000-00',
      studentPhone: enr.student_phone,
      amountCents: monthlyCents,
      dueDate: openFatura.due_date,
      description: desc,
      billingType,
      paymentMode: 'recorrente',
      totalInstallments,
      existingCustomerId
    });

    const subId = existingSubId || checkout.asaasSubscriptionId;
    db.prepare(
      `UPDATE faturas SET
        description = ?,
        total_installments = ?,
        amount_cents = ?,
        billing_type = ?,
        payment_mode = 'recorrente',
        asaas_customer_id = ?,
        asaas_payment_id = ?,
        asaas_subscription_id = ?,
        asaas_invoice_url = ?,
        pix_qr_code_base64 = ?,
        pix_copy_paste = ?,
        boleto_digitable_line = ?
       WHERE id = ?`
    ).run(
      desc,
      totalInstallments,
      monthlyCents,
      billingType,
      checkout.asaasCustomerId,
      checkout.asaasPaymentId,
      subId,
      checkout.asaasInvoiceUrl,
      checkout.pixQrCodeBase64,
      checkout.pixCopyPaste,
      checkout.boletoDigitableLine,
      openFatura.id
    );

    const updated = db.prepare('SELECT * FROM faturas WHERE id = ?').get(openFatura.id);
    return { enrollmentId, subscriptionId: subId, fatura: updated, action: 'converted_open_invoice' };
  }

  const lastFatura = existingFaturas[existingFaturas.length - 1];
  const nextNum = lastFatura ? Number(lastFatura.installment_number) + 1 : 1;
  if (nextNum > totalInstallments) {
    throw new Error(`Todas as ${totalInstallments} mensalidades de ${enr.course_title} já foram emitidas.`);
  }

  const dueDate = lastFatura
    ? addMonthsIso(lastFatura.due_date, 1)
    : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const desc = `Mensalidade ${String(nextNum).padStart(2, '0')}/${String(totalInstallments).padStart(2, '0')} — Curso Livre em ${enr.course_title}`;

  const ins = db
    .prepare(
      `INSERT INTO faturas (
        enrollment_id, student_id, course_id, description, installment_number, total_installments,
        amount_cents, due_date, billing_type, payment_mode, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'recorrente', 'PENDING')`
    )
    .run(enr.id, enr.student_id, enr.course_id, desc, nextNum, totalInstallments, monthlyCents, dueDate, billingType);

  const faturaId = Number(ins.lastInsertRowid);
  const checkout = await createAsaasCheckout({
    faturaId,
    studentName: enr.student_name,
    studentEmail: enr.student_email,
    studentCpf: enr.student_cpf || '000.000.000-00',
    studentPhone: enr.student_phone,
    amountCents: monthlyCents,
    dueDate,
    description: desc,
    billingType,
    paymentMode: 'recorrente',
    totalInstallments,
    existingCustomerId
  });

  const subId = existingSubId || checkout.asaasSubscriptionId;
  db.prepare(
    `UPDATE faturas SET
      asaas_customer_id = ?,
      asaas_payment_id = ?,
      asaas_subscription_id = ?,
      asaas_invoice_url = ?,
      pix_qr_code_base64 = ?,
      pix_copy_paste = ?,
      boleto_digitable_line = ?
     WHERE id = ?`
  ).run(
    checkout.asaasCustomerId,
    checkout.asaasPaymentId,
    subId,
    checkout.asaasInvoiceUrl,
    checkout.pixQrCodeBase64,
    checkout.pixCopyPaste,
    checkout.boletoDigitableLine,
    faturaId
  );

  const created = db.prepare('SELECT * FROM faturas WHERE id = ?').get(faturaId);
  return { enrollmentId, subscriptionId: subId, fatura: created, action: 'created_next_installment' };
}

export function verifyAsaasWebhookToken(receivedToken: string | undefined): boolean {
  const expected = (process.env.ASAAS_WEBHOOK_TOKEN || '').trim();
  if (!expected) return true;
  if (!receivedToken) return false;
  const a = Buffer.from(receivedToken);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function processAsaasWebhookEvent(payload: {
  event: string;
  payment?: {
    id?: string;
    subscription?: string;
    value?: number;
    billingType?: string;
    dueDate?: string;
    externalReference?: string;
  };
}) {
  const event = String(payload.event || '').trim();
  const paymentId = payload.payment?.id ? String(payload.payment.id) : null;
  const subscriptionId = payload.payment?.subscription ? String(payload.payment.subscription) : null;

  if (!event) {
    throw new Error('Evento Asaas ausente no payload do webhook.');
  }

  let fatura = paymentId
    ? (db.prepare('SELECT * FROM faturas WHERE asaas_payment_id = ?').get(paymentId) as any)
    : undefined;

  // Match by externalReference only when not creating a brand-new subscription installment
  if (!fatura && event !== 'PAYMENT_CREATED' && payload.payment?.externalReference?.startsWith('IVED_FATURA_')) {
    const idNum = Number(payload.payment.externalReference.replace('IVED_FATURA_', ''));
    if (Number.isInteger(idNum)) {
      fatura = db.prepare('SELECT * FROM faturas WHERE id = ?').get(idNum) as any;
    }
  }

  const nowIso = new Date().toISOString();

  // If recurring subscription generated a new monthly installment not yet in faturas
  if (!fatura && event === 'PAYMENT_CREATED' && subscriptionId) {
    const prevFatura = db
      .prepare(
        `SELECT f.*, cr.title as course_title
         FROM faturas f
         JOIN courses cr ON cr.id = f.course_id
         WHERE f.asaas_subscription_id = ?
         ORDER BY f.installment_number DESC, f.id DESC
         LIMIT 1`
      )
      .get(subscriptionId) as any;

    if (prevFatura) {
      const totalInst = Math.max(1, Number(prevFatura.total_installments || 6));
      const nextNum = Number(prevFatura.installment_number) + 1;

      if (nextNum > totalInst) {
        db.prepare(
          `INSERT INTO webhook_logs (event_type, asaas_payment_id, asaas_subscription_id, payload_summary, processed_ok, received_at)
           VALUES (?, ?, ?, ?, 1, ?)`
        ).run(
          event,
          paymentId,
          subscriptionId,
          `Assinatura ${subscriptionId} (${prevFatura.course_title}) já atingiu ${totalInst}/${totalInst} mensalidades`,
          nowIso
        );
        return {
          ok: true,
          action: 'subscription_completed',
          message: `Plano de ${totalInst} mensalidades de ${prevFatura.course_title} já completo.`
        };
      }

      const dueDate = payload.payment?.dueDate || addMonthsIso(prevFatura.due_date, 1);
      const billingType: AsaasBillingType = ['PIX', 'BOLETO', 'DEBIT_CARD', 'CREDIT_CARD'].includes(
        String(payload.payment?.billingType || '')
      )
        ? (payload.payment!.billingType as AsaasBillingType)
        : (prevFatura.billing_type as AsaasBillingType) || 'PIX';

      const amountCents = payload.payment?.value
        ? Math.round(Number(payload.payment.value) * 100)
        : Number(prevFatura.amount_cents);

      const finalPaymentId = paymentId || `pay_ived_rec_${crypto.randomBytes(4).toString('hex')}`;
      const description = `Mensalidade ${String(nextNum).padStart(2, '0')}/${String(totalInst).padStart(2, '0')} — Curso Livre em ${prevFatura.course_title}`;

      const info = db
        .prepare(
          `INSERT INTO faturas (
            enrollment_id, student_id, course_id, description, installment_number, total_installments,
            amount_cents, due_date, billing_type, payment_mode, status,
            asaas_customer_id, asaas_payment_id, asaas_subscription_id, asaas_invoice_url,
            last_webhook_event, last_webhook_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'recorrente', 'PENDING', ?, ?, ?, ?, ?, ?)`
        )
        .run(
          prevFatura.enrollment_id,
          prevFatura.student_id,
          prevFatura.course_id,
          description,
          nextNum,
          totalInst,
          amountCents,
          dueDate,
          billingType,
          prevFatura.asaas_customer_id,
          finalPaymentId,
          subscriptionId,
          `https://sandbox.asaas.com/i/${finalPaymentId}`,
          event,
          nowIso
        );

      const newFaturaId = Number(info.lastInsertRowid);
      let pixQrCodeBase64: string | null = null;
      let pixCopyPaste: string | null = null;
      let boletoDigitableLine: string | null = null;

      const { hasLiveKey } = getAsaasConfig();
      if (billingType === 'PIX') {
        if (hasLiveKey && paymentId) {
          try {
            const pixData = await asaasRequest(`/payments/${paymentId}/pixQrCode`, 'GET');
            pixCopyPaste = pixData.payload || null;
            pixQrCodeBase64 = pixData.encodedImage ? `data:image/png;base64,${pixData.encodedImage}` : null;
          } catch {
            // Fallback to EMV QR generator if payment ID is simulated
          }
        }
        if (!pixCopyPaste) {
          pixCopyPaste = buildEmvPixPayload(amountCents, `IVEDFAT${newFaturaId}`);
        }
        if (!pixQrCodeBase64) {
          pixQrCodeBase64 = await generateQrDataUrl(pixCopyPaste);
        }
        db.prepare('UPDATE faturas SET pix_copy_paste = ?, pix_qr_code_base64 = ? WHERE id = ?').run(
          pixCopyPaste,
          pixQrCodeBase64,
          newFaturaId
        );
      } else if (billingType === 'BOLETO') {
        if (hasLiveKey && paymentId) {
          try {
            const bData = await asaasRequest(`/payments/${paymentId}/identificationField`, 'GET');
            boletoDigitableLine = bData.identificationField || null;
          } catch {
            // Fallback below
          }
        }
        if (!boletoDigitableLine) {
          const padded = String(amountCents).padStart(10, '0');
          boletoDigitableLine = `46191.11004 00000.${String(newFaturaId).padStart(6, '0')} 02901.99102 7 1265${padded}`;
        }
        db.prepare('UPDATE faturas SET boleto_digitable_line = ? WHERE id = ?').run(boletoDigitableLine, newFaturaId);
      }

      db.prepare(
        `INSERT INTO webhook_logs (event_type, asaas_payment_id, asaas_subscription_id, payload_summary, processed_ok, received_at)
         VALUES (?, ?, ?, ?, 1, ?)`
      ).run(
        event,
        finalPaymentId,
        subscriptionId,
        `Mensalidade ${String(nextNum).padStart(2, '0')}/${String(totalInst).padStart(2, '0')} de ${prevFatura.course_title} criada com QR Code Pix (#${newFaturaId})`,
        nowIso
      );

      const createdFatura = db.prepare('SELECT * FROM faturas WHERE id = ?').get(newFaturaId);
      return { ok: true, faturaId: newFaturaId, action: 'recurring_created', fatura: createdFatura };
    }
  }

  if (!fatura) {
    db.prepare(
      `INSERT INTO webhook_logs (event_type, asaas_payment_id, asaas_subscription_id, payload_summary, processed_ok, received_at)
       VALUES (?, ?, ?, ?, 0, ?)`
    ).run(event, paymentId, subscriptionId, `Pagamento ${paymentId || 'sem ID'} não encontrado na base local`, nowIso);
    return { ok: false, message: 'Fatura não localizada para este asaas_payment_id.' };
  }

  let newStatus = fatura.status;
  let paidAt = fatura.paid_at;

  if (event === 'PAYMENT_RECEIVED' || event === 'PAYMENT_CONFIRMED') {
    newStatus = event === 'PAYMENT_CONFIRMED' ? 'CONFIRMED' : 'RECEIVED';
    paidAt = nowIso;
  } else if (event === 'PAYMENT_OVERDUE') {
    newStatus = 'OVERDUE';
  } else if (event === 'PAYMENT_REFUNDED') {
    newStatus = 'REFUNDED';
  }

  db.prepare(
    `UPDATE faturas SET status = ?, paid_at = ?, last_webhook_event = ?, last_webhook_at = ? WHERE id = ?`
  ).run(newStatus, paidAt, event, nowIso, fatura.id);

  if (fatura.billing_type === 'PIX' && !fatura.pix_qr_code_base64) {
    await ensureFaturaPixQr(fatura);
  }

  // Sync enrollment financial_blocked flag based on app_settings.block_on_overdue
  const blockSetting = db
    .prepare("SELECT value FROM app_settings WHERE key = 'block_on_overdue'")
    .get() as { value: string } | undefined;
  const shouldAutoBlock = blockSetting?.value === 'true';

  const overdueCount = (
    db
      .prepare("SELECT COUNT(*) as cnt FROM faturas WHERE enrollment_id = ? AND status = 'OVERDUE'")
      .get(fatura.enrollment_id) as { cnt: number }
  ).cnt;

  if (overdueCount === 0) {
    db.prepare('UPDATE enrollments SET financial_blocked = 0 WHERE id = ?').run(fatura.enrollment_id);
  } else if (shouldAutoBlock) {
    db.prepare('UPDATE enrollments SET financial_blocked = 1 WHERE id = ?').run(fatura.enrollment_id);
  }

  db.prepare(
    `INSERT INTO webhook_logs (event_type, asaas_payment_id, asaas_subscription_id, payload_summary, processed_ok, received_at)
     VALUES (?, ?, ?, ?, 1, ?)`
  ).run(
    event,
    paymentId,
    subscriptionId,
    `Fatura #${fatura.id} atualizada para ${newStatus} (Matrícula #${fatura.enrollment_id})`,
    nowIso
  );

  return { ok: true, faturaId: fatura.id, newStatus, enrollmentId: fatura.enrollment_id };
}

