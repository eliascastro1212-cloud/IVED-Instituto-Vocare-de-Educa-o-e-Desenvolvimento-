import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  FileText,
  Landmark,
  Lock,
  QrCode,
  RefreshCw,
  X
} from 'lucide-react';
import type { FaturaItem } from '../types';
import {
  apiFetch,
  detectCardBrandLabel,
  formatBRL,
  formatCardExpiryInput,
  formatCardNumberInput,
  formatCepInput,
  formatDateBR,
  getBillingTypeLabel,
  getInvoiceStatusLabel
} from '../utils/api';
import { IvedLogo } from './IvedLogo';

interface PixCheckoutModalProps {
  fatura: FaturaItem | null;
  onClose: () => void;
  onUpdated: (updated: FaturaItem) => void;
}

export const PixCheckoutModal: React.FC<PixCheckoutModalProps> = ({ fatura, onClose, onUpdated }) => {
  const [copied, setCopied] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [payingCard, setPayingCard] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [selectedInstallments, setSelectedInstallments] = useState<number>(fatura?.card_installments || 1);

  const [cardForm, setCardForm] = useState({
    holderName: '',
    number: '',
    expiry: '',
    ccv: '',
    postalCode: '',
    addressNumber: '100'
  });

  useEffect(() => {
    setSelectedInstallments(fatura?.card_installments || 1);
    setError(null);
    setSuccessMsg(null);
  }, [fatura?.id, fatura?.card_installments]);

  const statusInfo = fatura ? getInvoiceStatusLabel(fatura.status) : null;
  const isPaid = fatura?.status === 'RECEIVED' || fatura?.status === 'CONFIRMED';

  const handleRefreshStatus = async (silent = false) => {
    if (!fatura) return;
    if (!silent) {
      setSwitching(true);
      setError(null);
    }
    try {
      const res = await apiFetch<{ fatura: FaturaItem }>(`/api/invoices/${fatura.id}`);
      if (res.fatura.status === 'RECEIVED' || res.fatura.status === 'CONFIRMED') {
        setSuccessMsg('Pagamento confirmado pelo Asaas.');
      }
      onUpdated(res.fatura);
    } catch (err: any) {
      if (!silent) {
        setError(err.message || 'Erro ao consultar status da cobrança.');
      }
    } finally {
      if (!silent) setSwitching(false);
    }
  };

  useEffect(() => {
    if (!fatura || isPaid || fatura.billing_type !== 'PIX') return;
    const timer = setInterval(() => {
      void handleRefreshStatus(true);
    }, 6000);
    return () => clearInterval(timer);
  }, [fatura?.id, fatura?.billing_type, isPaid]);

  if (!fatura || !statusInfo) return null;

  const canSwitchMode = !isPaid && fatura.installment_number === 1;
  const activeBrand = detectCardBrandLabel(cardForm.number);
  const effectiveInstallments =
    fatura.billing_type === 'CREDIT_CARD' && fatura.payment_mode === 'unico'
      ? Math.min(5, Math.max(1, selectedInstallments || fatura.card_installments || 1))
      : 1;

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback silent
    }
  };

  const handleCheckoutUpdate = async (
    billingType: 'PIX' | 'BOLETO' | 'DEBIT_CARD' | 'CREDIT_CARD',
    paymentMode: 'unico' | 'recorrente' = fatura.payment_mode,
    cardInstallments = effectiveInstallments
  ) => {
    setSwitching(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const nextMode =
        billingType === 'DEBIT_CARD' || (billingType === 'CREDIT_CARD' && cardInstallments > 1)
          ? 'unico'
          : paymentMode;
      const res = await apiFetch<{ fatura: FaturaItem }>(`/api/invoices/${fatura.id}/checkout`, {
        method: 'POST',
        body: JSON.stringify({
          billingType,
          paymentMode: nextMode,
          cardInstallments: billingType === 'CREDIT_CARD' && nextMode === 'unico' ? cardInstallments : 1
        })
      });
      setSelectedInstallments(res.fatura.card_installments || 1);
      onUpdated(res.fatura);
    } catch (err: any) {
      setError(err.message || 'Erro ao atualizar cobrança no Asaas.');
    } finally {
      setSwitching(false);
    }
  };

  const handlePayCard = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayingCard(true);
    setError(null);
    setSuccessMsg(null);

    const [expMonth = '', expYear = ''] = cardForm.expiry.split('/');
    try {
      const res = await apiFetch<{ fatura: FaturaItem }>(`/api/invoices/${fatura.id}/pay-card`, {
        method: 'POST',
        body: JSON.stringify({
          billingType: fatura.billing_type === 'DEBIT_CARD' ? 'DEBIT_CARD' : 'CREDIT_CARD',
          cardInstallments: fatura.billing_type === 'DEBIT_CARD' ? 1 : effectiveInstallments,
          card: {
            holderName: cardForm.holderName,
            number: cardForm.number,
            expiryMonth: expMonth,
            expiryYear: expYear,
            ccv: cardForm.ccv,
            postalCode: cardForm.postalCode,
            addressNumber: cardForm.addressNumber
          }
        })
      });
      setCardForm({ holderName: '', number: '', expiry: '', ccv: '', postalCode: '', addressNumber: '100' });
      setSuccessMsg('Pagamento autorizado e confirmado pelo gateway Asaas.');
      onUpdated(res.fatura);
    } catch (err: any) {
      setError(err.message || 'Não foi possível autorizar o pagamento com o cartão.');
    } finally {
      setPayingCard(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#E7E2DA] bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E7E2DA] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <IvedLogo size="xs" framed />
            <div>
              <p className="text-xs font-medium text-[#6B7280]">
                Asaas Checkout ·{' '}
                {fatura.payment_mode === 'recorrente' ? 'Assinatura Mensal Recorrente' : 'Cobrança Única'}
              </p>
              <h3 className="font-display text-2xl font-semibold text-[#1F2937]">
                Fatura #{fatura.id}{' '}
                {fatura.payment_mode === 'recorrente' && (
                  <span className="font-mono text-sm font-normal text-[#6B7280]">
                    ({String(fatura.installment_number).padStart(2, '0')}/
                    {String(fatura.total_installments).padStart(2, '0')})
                  </span>
                )}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#6B7280] hover:bg-[#F9F8F6] hover:text-[#1F2937]"
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="flex items-start justify-between gap-4 border-b border-[#E7E2DA] pb-4">
            <div>
              <p className="text-sm font-semibold text-[#1F2937]">{fatura.description}</p>
              <p className="mt-1 text-xs text-[#6B7280]">
                Vencimento: <span className="font-medium tabular-nums">{formatDateBR(fatura.due_date)}</span> · Situação:{' '}
                <span
                  className={`font-semibold ${
                    statusInfo.tone === 'success'
                      ? 'text-emerald-700'
                      : statusInfo.tone === 'danger'
                        ? 'text-red-700'
                        : 'text-amber-700'
                  }`}
                >
                  {statusInfo.label}
                </span>
              </p>
              {fatura.asaas_subscription_id && (
                <p className="mt-1 font-mono text-[11px] text-[#5E1914]">
                  Assinatura Asaas: {fatura.asaas_subscription_id}
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="font-mono text-xl font-semibold text-[#5E1914] tabular-nums">
                {formatBRL(fatura.amount_cents)}
              </p>
              {fatura.billing_type === 'CREDIT_CARD' && effectiveInstallments > 1 && (
                <p className="font-mono text-[11px] text-[#4B5563] tabular-nums">
                  {effectiveInstallments}x de {formatBRL(Math.round(fatura.amount_cents / effectiveInstallments))}
                </p>
              )}
              {fatura.asaas_payment_id && (
                <p className="font-mono text-[11px] text-[#6B7280]">{fatura.asaas_payment_id}</p>
              )}
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">{error}</div>
          )}

          {successMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
              {successMsg}
            </div>
          )}

          {/* Paid Receipt View */}
          {isPaid && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Pagamento Confirmado — Recibo Asaas</span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-[#374151] sm:grid-cols-2">
                <p>
                  <span className="text-[#6B7280]">Meio utilizado:</span>{' '}
                  <strong className="text-[#1F2937]">
                    {getBillingTypeLabel(fatura.billing_type, fatura.card_installments)}
                  </strong>
                </p>
                <p>
                  <span className="text-[#6B7280]">Liquidação:</span>{' '}
                  <strong className="font-mono tabular-nums">{formatDateBR(fatura.paid_at || fatura.due_date)}</strong>
                </p>
                {fatura.card_last4 && (
                  <p>
                    <span className="text-[#6B7280]">Cartão:</span>{' '}
                    <strong className="font-mono">
                      {fatura.card_brand || 'CARTÃO'} •••• {fatura.card_last4}
                    </strong>
                  </p>
                )}
                {fatura.card_holder_name && (
                  <p>
                    <span className="text-[#6B7280]">Titular:</span> <strong>{fatura.card_holder_name}</strong>
                  </p>
                )}
              </div>
            </div>
          )}

          {canSwitchMode && fatura.billing_type !== 'DEBIT_CARD' && effectiveInstallments === 1 && (
            <div>
              <p className="mb-1.5 text-xs font-semibold text-[#4B5563]">Plano de Pagamento</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={switching}
                  onClick={() => handleCheckoutUpdate(fatura.billing_type, 'recorrente', 1)}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    fatura.payment_mode === 'recorrente'
                      ? 'border-[#C5A059] bg-[#F9F8F6] text-[#5E1914]'
                      : 'border-[#D6CFC4] bg-white text-[#4B5563] hover:border-[#5E1914]'
                  }`}
                >
                  {fatura.total_installments > 1
                    ? `Mensalidade Recorrente (${fatura.total_installments}x)`
                    : 'Mensalidade Recorrente'}
                </button>
                <button
                  type="button"
                  disabled={switching}
                  onClick={() => handleCheckoutUpdate(fatura.billing_type, 'unico', 1)}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    fatura.payment_mode === 'unico'
                      ? 'border-[#C5A059] bg-[#F9F8F6] text-[#5E1914]'
                      : 'border-[#D6CFC4] bg-white text-[#4B5563] hover:border-[#5E1914]'
                  }`}
                >
                  Pagamento Único Integral
                </button>
              </div>
            </div>
          )}

          {!isPaid && (
            <div>
              <p className="mb-2 text-xs font-semibold text-[#4B5563]">Forma de Pagamento (Gateway Asaas)</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { id: 'PIX' as const, label: 'Pix', icon: QrCode },
                  { id: 'DEBIT_CARD' as const, label: 'Débito', icon: Landmark },
                  { id: 'CREDIT_CARD' as const, label: 'Crédito', icon: CreditCard },
                  { id: 'BOLETO' as const, label: 'Boleto', icon: FileText }
                ].map((m) => {
                  const Icon = m.icon;
                  const active = fatura.billing_type === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={switching || payingCard}
                      onClick={() => {
                        const nextInst = m.id === 'CREDIT_CARD' ? selectedInstallments : 1;
                        if (m.id !== 'CREDIT_CARD') setSelectedInstallments(1);
                        handleCheckoutUpdate(
                          m.id,
                          m.id === 'DEBIT_CARD' ? 'unico' : fatura.payment_mode,
                          nextInst
                        );
                      }}
                      className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                        active
                          ? 'border-[#5E1914] bg-[#5E1914] text-white'
                          : 'border-[#D6CFC4] bg-[#F9F8F6] text-[#1F2937] hover:border-[#5E1914]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* PIX QR CODE */}
          {!isPaid && fatura.billing_type === 'PIX' && (fatura.pix_qr_code_base64 || fatura.pix_copy_paste) && (
            <div className="flex flex-col items-center rounded-xl border border-[#E7E2DA] bg-[#F9F8F6] p-5 text-center">
              {fatura.pix_qr_code_base64 ? (
                <img
                  src={fatura.pix_qr_code_base64}
                  alt="QR Code Pix Asaas"
                  className="h-44 w-44 rounded-lg border border-[#E7E2DA] bg-white p-2"
                />
              ) : (
                <div className="flex h-44 w-44 items-center justify-center rounded-lg border border-dashed border-[#D6CFC4] bg-white text-xs text-[#6B7280]">
                  Clique em Pix para gerar QR Code
                </div>
              )}

              {fatura.pix_copy_paste && (
                <div className="mt-4 w-full">
                  <p className="mb-1 text-left text-xs font-semibold text-[#374151]">Pix Copia e Cola</p>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={fatura.pix_copy_paste}
                      className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 font-mono text-xs text-[#1F2937]"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopy(fatura.pix_copy_paste!)}
                      className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#5E1914] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#45110D]"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copied ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* BOLETO */}
          {!isPaid && fatura.billing_type === 'BOLETO' && fatura.boleto_digitable_line && (
            <div className="rounded-xl border border-[#E7E2DA] bg-[#F9F8F6] p-4">
              <p className="mb-1.5 text-xs font-semibold text-[#374151]">Linha Digitável do Boleto</p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={fatura.boleto_digitable_line}
                  className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 font-mono text-xs text-[#1F2937]"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(fatura.boleto_digitable_line!)}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#5E1914] px-3 py-2 text-xs font-semibold text-white hover:bg-[#45110D]"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
            </div>
          )}

          {/* DEBIT CARD & CREDIT CARD (À VISTA / PARCELADO) */}
          {!isPaid && (fatura.billing_type === 'DEBIT_CARD' || fatura.billing_type === 'CREDIT_CARD') && (
            <form onSubmit={handlePayCard} className="space-y-4 rounded-xl border border-[#E7E2DA] bg-[#F9F8F6] p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#1F2937]">
                  {fatura.billing_type === 'DEBIT_CARD'
                    ? 'Pagamento com Cartão de Débito (À Vista)'
                    : 'Checkout Transparente — Cartão de Crédito'}
                </p>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B7280]">
                  <Lock className="h-3 w-3 text-[#5E1914]" />
                  <span>Asaas Seguro</span>
                </span>
              </div>

              {fatura.billing_type === 'CREDIT_CARD' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#374151]">
                    Modalidade de Parcelamento
                  </label>
                  {fatura.payment_mode === 'recorrente' && !canSwitchMode ? (
                    <p className="rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs text-[#374151]">
                      Cobrança recorrente mensal no cartão: <strong>{formatBRL(fatura.amount_cents)}</strong>/mês
                    </p>
                  ) : (
                    <select
                      value={effectiveInstallments}
                      onChange={(e) => {
                        const count = Number(e.target.value);
                        setSelectedInstallments(count);
                        handleCheckoutUpdate('CREDIT_CARD', count > 1 ? 'unico' : fatura.payment_mode, count);
                      }}
                      className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 font-mono text-xs text-[#1F2937]"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n === 1
                            ? `1x à vista — ${formatBRL(fatura.amount_cents)} (sem juros)`
                            : `${n}x de ${formatBRL(Math.round(fatura.amount_cents / n))} (sem juros)`}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-[#374151]">Nome Impresso no Cartão</label>
                  <input
                    type="text"
                    required
                    placeholder="COMO CONSTA NO CARTÃO"
                    value={cardForm.holderName}
                    onChange={(e) => setCardForm({ ...cardForm, holderName: e.target.value.toUpperCase() })}
                    className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs uppercase"
                  />
                </div>
                <div className="sm:col-span-2">
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-medium text-[#374151]">Número do Cartão</label>
                    {activeBrand && <span className="font-mono text-[11px] font-semibold text-[#5E1914]">{activeBrand}</span>}
                  </div>
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    placeholder="0000 0000 0000 0000"
                    value={cardForm.number}
                    onChange={(e) => setCardForm({ ...cardForm, number: formatCardNumberInput(e.target.value) })}
                    className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#374151]">Validade (MM/AA)</label>
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    placeholder="MM/AA"
                    value={cardForm.expiry}
                    onChange={(e) => setCardForm({ ...cardForm, expiry: formatCardExpiryInput(e.target.value) })}
                    className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#374151]">CVV</label>
                  <input
                    type="password"
                    required
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="000"
                    value={cardForm.ccv}
                    onChange={(e) => setCardForm({ ...cardForm, ccv: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                    className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#374151]">CEP do Titular</label>
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    placeholder="00000-000"
                    value={cardForm.postalCode}
                    onChange={(e) => setCardForm({ ...cardForm, postalCode: formatCepInput(e.target.value) })}
                    className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#374151]">Número do Endereço</label>
                  <input
                    type="text"
                    required
                    value={cardForm.addressNumber}
                    onChange={(e) => setCardForm({ ...cardForm, addressNumber: e.target.value })}
                    className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 font-mono text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={payingCard || switching}
                className="w-full rounded-lg bg-[#5E1914] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#45110D] disabled:opacity-60"
              >
                {payingCard
                  ? 'Autorizando no Asaas...'
                  : fatura.billing_type === 'DEBIT_CARD'
                    ? `Pagar ${formatBRL(fatura.amount_cents)} no Débito`
                    : effectiveInstallments > 1
                      ? `Pagar ${effectiveInstallments}x de ${formatBRL(Math.round(fatura.amount_cents / effectiveInstallments))} no Crédito`
                      : `Pagar ${formatBRL(fatura.amount_cents)} à Vista no Crédito`}
              </button>
            </form>
          )}

          <div className="flex items-center justify-between pt-1">
            {fatura.asaas_invoice_url ? (
              <a
                href={fatura.asaas_invoice_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E1914] hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Abrir Fatura no Portal Asaas</span>
              </a>
            ) : (
              <span />
            )}

            {!isPaid && (
              <button
                type="button"
                onClick={() => void handleRefreshStatus(false)}
                disabled={switching || payingCard}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CFC4] px-3 py-1.5 text-xs font-medium text-[#374151] hover:bg-[#F9F8F6]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${switching ? 'animate-spin' : ''}`} />
                <span>Verificar Pagamento</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
