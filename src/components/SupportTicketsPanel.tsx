import React, { useEffect, useState } from 'react';
import { CheckCircle2, LifeBuoy, Mail, MessageSquare, Plus, Search, Send } from 'lucide-react';
import type { AuthUser } from '../types';
import { apiFetch, formatDateBR } from '../utils/api';

interface SupportTicketsPanelProps {
  user: AuthUser;
}

type TicketStatus = 'aberto' | 'em_analise' | 'respondido' | 'concluido';

const STATUS_LABEL: Record<TicketStatus, { label: string; colorClass: string }> = {
  aberto: { label: 'Aberto', colorClass: 'text-amber-700' },
  em_analise: { label: 'Em Análise', colorClass: 'text-[#5E1914]' },
  respondido: { label: 'Respondido', colorClass: 'text-emerald-700' },
  concluido: { label: 'Concluído', colorClass: 'text-[#6B7280]' }
};

const PRIORITY_LABEL: Record<string, string> = {
  normal: 'Normal',
  alta: 'Alta',
  urgente: 'Urgente'
};

const TARGET_LABEL: Record<string, string> = {
  secretaria: 'Secretaria Acadêmica',
  docente: 'Coordenação / Docente',
  suporte_tecnico: 'Suporte Técnico / AVA'
};

export const SupportTicketsPanel: React.FC<SupportTicketsPanelProps> = ({ user }) => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [cohorts, setCohorts] = useState<any[]>([]);
  const [publicContacts, setPublicContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<'all' | TicketStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // New ticket form
  const [newTicket, setNewTicket] = useState({
    targetRole: user.role === 'professor' ? 'secretaria' : ('secretaria' as 'secretaria' | 'docente' | 'suporte_tecnico'),
    category: user.role === 'professor' ? 'Solicitação Docente' : 'Secretaria e Documentos',
    priority: 'normal' as 'normal' | 'alta' | 'urgente',
    cohortId: 0,
    subject: '',
    message: ''
  });
  const [creating, setCreating] = useState(false);

  // Replies & status changes
  const [replyMap, setReplyMap] = useState<Record<number, string>>({});
  const [replyingId, setReplyingId] = useState<number | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null);

  // Admin public contacts replies
  const [contactReplyMap, setContactReplyMap] = useState<Record<number, string>>({});
  const [replyingContactId, setReplyingContactId] = useState<number | null>(null);

  const loadTickets = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ tickets: any[]; cohorts: any[]; publicContacts?: any[] }>('/api/tickets');
      setTickets(res.tickets || []);
      setCohorts(res.cohorts || []);
      setPublicContacts(res.publicContacts || []);
    } catch (err: any) {
      setError(err.message || 'Não foi possível carregar as solicitações.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTickets();
  }, []);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<{ ticket: any; protocolCode: string }>('/api/tickets', {
        method: 'POST',
        body: JSON.stringify({
          targetRole: newTicket.targetRole,
          category: newTicket.category,
          priority: newTicket.priority,
          cohortId: newTicket.cohortId || undefined,
          subject: newTicket.subject,
          message: newTicket.message
        })
      });
      if (res.ticket) {
        setTickets((prev) => [res.ticket, ...prev]);
      } else {
        await loadTickets();
      }
      setNewTicket((prev) => ({ ...prev, subject: '', message: '' }));
      setNotice(`Solicitação registrada sob o protocolo ${res.protocolCode}.`);
    } catch (err: any) {
      setError(err.message || 'Não foi possível registrar a solicitação.');
    } finally {
      setCreating(false);
    }
  };

  const handleSendReply = async (ticketId: number, explicitStatus?: TicketStatus) => {
    const message = (replyMap[ticketId] || '').trim();
    if (!message) return;
    setReplyingId(ticketId);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<{ message: any; ticketStatus: TicketStatus }>(`/api/tickets/${ticketId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ message, status: explicitStatus })
      });
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status: res.ticketStatus || t.status,
                updated_at: new Date().toISOString(),
                messages: [...(t.messages || []), res.message]
              }
            : t
        )
      );
      setReplyMap((prev) => ({ ...prev, [ticketId]: '' }));
      setNotice('Resposta registrada no chamado.');
    } catch (err: any) {
      setError(err.message || 'Não foi possível enviar a resposta.');
    } finally {
      setReplyingId(null);
    }
  };

  const handleUpdateStatus = async (ticketId: number, nextStatus: TicketStatus) => {
    setUpdatingStatusId(ticketId);
    setError(null);
    try {
      await apiFetch(`/api/tickets/${ticketId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus })
      });
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, status: nextStatus } : t)));
    } catch (err: any) {
      setError(err.message || 'Não foi possível atualizar o status.');
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleReplyPublicContact = async (contactId: number, status: 'em_atendimento' | 'respondido') => {
    const adminReply = (contactReplyMap[contactId] || '').trim();
    if (!adminReply) return;
    setReplyingContactId(contactId);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<{ contact: any }>(`/api/admin/public-contacts/${contactId}/reply`, {
        method: 'POST',
        body: JSON.stringify({ adminReply, status })
      });
      setPublicContacts((prev) => prev.map((c) => (c.id === contactId ? res.contact : c)));
      setContactReplyMap((prev) => ({ ...prev, [contactId]: '' }));
      setNotice('Atendimento da mensagem Fale Conosco registrado com sucesso.');
    } catch (err: any) {
      setError(err.message || 'Não foi possível salvar o atendimento.');
    } finally {
      setReplyingContactId(null);
    }
  };

  const filteredTickets = tickets.filter((t) => {
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const text = `${t.protocol_code} ${t.subject} ${t.category} ${t.requester_name} ${(t.messages || [])
        .map((m: any) => m.message)
        .join(' ')}`.toLowerCase();
      if (!text.includes(q)) return false;
    }
    return true;
  });

  const openCount = tickets.filter((t) => t.status === 'aberto' || t.status === 'em_analise').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#5E1914] uppercase">
            Atendimento Institucional · Protocolo Interno
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#1F2937]">
            {user.role === 'admin' ? 'Central de Chamados e Fale Conosco' : 'Solicitações e Chamados'}
          </h1>
          <p className="mt-1 text-xs text-[#6B7280]">
            {user.role === 'admin'
              ? 'Gerencie chamados abertos por discentes e docentes, registre pareceres e acompanhe mensagens enviadas pelo Fale Conosco.'
              : user.role === 'professor'
                ? 'Abra solicitações para a Secretaria ou responda a encaminhamentos acadêmicos vinculados às suas turmas.'
                : 'Registre solicitações administrativas, financeiras ou acadêmicas com número de protocolo e acompanhe as respostas.'}
          </p>
        </div>

        <div className="font-mono text-xs text-[#4B5563] tabular-nums">
          Total: <strong className="text-[#1F2937]">{tickets.length}</strong>
          <span className="mx-2 text-[#9CA3AF]">·</span>
          Em aberto: <strong className="text-[#5E1914]">{openCount}</strong>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* New Request Form */}
        <form
          onSubmit={handleCreateTicket}
          className="h-fit space-y-4 rounded-xl border border-[#E7E2DA] bg-white p-6 lg:col-span-4"
        >
          <div className="flex items-center gap-2 border-b border-[#F1EDE6] pb-3 text-xs font-semibold text-[#5E1914] uppercase">
            <Plus className="h-4 w-4" />
            <span>Abrir Nova Solicitação</span>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Setor Destinatário</label>
            <select
              value={newTicket.targetRole}
              onChange={(e) =>
                setNewTicket((prev) => ({
                  ...prev,
                  targetRole: e.target.value as 'secretaria' | 'docente' | 'suporte_tecnico'
                }))
              }
              className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
            >
              <option value="secretaria">Secretaria Acadêmica</option>
              <option value="docente">Coordenação / Docente</option>
              <option value="suporte_tecnico">Suporte Técnico / AVA</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Categoria</label>
            <select
              value={newTicket.category}
              onChange={(e) => setNewTicket((prev) => ({ ...prev, category: e.target.value }))}
              className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
            >
              <option value="Secretaria e Documentos">Secretaria e Documentos</option>
              <option value="Financeiro e Mensalidades">Financeiro e Mensalidades</option>
              <option value="Suporte Técnico / AVA">Suporte Técnico / AVA</option>
              <option value="Dúvida Acadêmica">Dúvida Acadêmica</option>
              <option value="Solicitação Docente">Solicitação Docente</option>
              <option value="Outros">Outros</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Prioridade</label>
              <select
                value={newTicket.priority}
                onChange={(e) =>
                  setNewTicket((prev) => ({
                    ...prev,
                    priority: e.target.value as 'normal' | 'alta' | 'urgente'
                  }))
                }
                className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
              >
                <option value="normal">Normal</option>
                <option value="alta">Alta</option>
                <option value="urgente">Urgente</option>
              </select>
            </div>

            {cohorts.length > 0 && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Turma Relacionada (opcional)</label>
                <select
                  value={newTicket.cohortId}
                  onChange={(e) => setNewTicket((prev) => ({ ...prev, cohortId: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
                >
                  <option value={0}>Geral / Sem turma específica</option>
                  {cohorts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.course_title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Assunto do Chamado</label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={newTicket.subject}
              onChange={(e) => setNewTicket((prev) => ({ ...prev, subject: e.target.value }))}
              placeholder="Ex.: Retificação de dados ou dúvida sobre prazo"
              className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Descrição Detalhada</label>
            <textarea
              rows={4}
              required
              minLength={5}
              maxLength={3000}
              value={newTicket.message}
              onChange={(e) => setNewTicket((prev) => ({ ...prev, message: e.target.value }))}
              placeholder="Descreva sua solicitação com clareza para agilizar o atendimento..."
              className="w-full rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={creating}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E1914] px-4 py-2.5 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#45110D] disabled:opacity-60"
          >
            <LifeBuoy className="h-4 w-4" />
            <span>{creating ? 'Registrando...' : 'Abrir Chamado'}</span>
          </button>
        </form>

        {/* Tickets List & Thread */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-col gap-3 rounded-xl border border-[#E7E2DA] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'Todos' },
                  { id: 'aberto', label: 'Abertos' },
                  { id: 'em_analise', label: 'Em Análise' },
                  { id: 'respondido', label: 'Respondidos' },
                  { id: 'concluido', label: 'Concluídos' }
                ] as const
              ).map((flt) => (
                <button
                  key={flt.id}
                  type="button"
                  onClick={() => setStatusFilter(flt.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    statusFilter === flt.id
                      ? 'bg-[#5E1914] text-white'
                      : 'text-[#4B5563] hover:bg-[#F9F8F6] hover:text-[#1F2937]'
                  }`}
                >
                  {flt.label}
                </button>
              ))}
            </div>

            <div className="relative sm:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar protocolo ou assunto..."
                className="w-full rounded-lg border border-[#D6CFC4] py-1.5 pr-3 pl-8 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
              />
            </div>
          </div>

          {loading ? (
            <div className="h-48 animate-pulse rounded-xl border border-[#E7E2DA] bg-white" />
          ) : filteredTickets.length === 0 ? (
            <div className="rounded-xl border border-[#E7E2DA] bg-white p-8 text-center text-xs text-[#6B7280]">
              Nenhum chamado encontrado para o filtro selecionado. Utilize o formulário ao lado para abrir uma nova solicitação.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredTickets.map((t) => {
                const st = STATUS_LABEL[t.status as TicketStatus] || STATUS_LABEL.aberto;
                const canStaffTransition =
                  user.role === 'admin' || (user.role === 'professor' && t.requester_id !== user.id);

                return (
                  <article
                    key={t.id}
                    className={`space-y-3 rounded-xl border bg-white p-5 ${
                      t.status === 'aberto' ? 'border-[#C5A059]' : 'border-[#E7E2DA]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1EDE6] pb-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#6B7280]">
                          <span className="font-mono font-semibold text-[#5E1914] tabular-nums">
                            {t.protocol_code}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{t.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>Para: {TARGET_LABEL[t.target_role] || t.target_role}</span>
                          {t.cohort_name && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{t.cohort_name}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>Prioridade {PRIORITY_LABEL[t.priority] || t.priority}</span>
                        </div>
                        <h2 className="mt-1 text-base font-semibold text-[#1F2937]">{t.subject}</h2>
                        <p className="mt-0.5 text-[11px] text-[#6B7280]">
                          Solicitante: <strong className="text-[#1F2937]">{t.requester_name}</strong> (
                          {t.requester_role === 'professor'
                            ? 'Docente'
                            : t.requester_role === 'admin'
                              ? 'Secretaria'
                              : 'Discente'}
                          ) · Aberto em <span className="font-mono tabular-nums">{formatDateBR(t.created_at)}</span>
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <span className={`text-xs font-semibold ${st.colorClass}`}>{st.label}</span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {canStaffTransition && t.status !== 'em_analise' && t.status !== 'concluido' && (
                            <button
                              type="button"
                              disabled={updatingStatusId === t.id}
                              onClick={() => handleUpdateStatus(t.id, 'em_analise')}
                              className="rounded-md border border-[#D6CFC4] px-2.5 py-1 text-[11px] font-semibold text-[#374151] whitespace-nowrap hover:border-[#5E1914] hover:text-[#5E1914]"
                            >
                              Em Análise
                            </button>
                          )}
                          {t.status !== 'concluido' ? (
                            <button
                              type="button"
                              disabled={updatingStatusId === t.id}
                              onClick={() => handleUpdateStatus(t.id, 'concluido')}
                              className="inline-flex items-center gap-1 rounded-md border border-[#D6CFC4] px-2.5 py-1 text-[11px] font-semibold text-[#374151] whitespace-nowrap hover:border-emerald-700 hover:text-emerald-700"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              <span>Concluir</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={updatingStatusId === t.id}
                              onClick={() => handleUpdateStatus(t.id, 'aberto')}
                              className="rounded-md border border-[#D6CFC4] px-2.5 py-1 text-[11px] font-semibold text-[#5E1914] whitespace-nowrap hover:border-[#5E1914]"
                            >
                              Reabrir
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Message Thread */}
                    <div className="space-y-2.5">
                      {(t.messages || []).map((m: any) => {
                        const isStaff = m.sender_role === 'admin' || m.sender_role === 'professor';
                        return (
                          <div
                            key={m.id}
                            className={`rounded-lg border p-3.5 text-xs ${
                              isStaff ? 'border-[#C5A059]/60 bg-[#FCFAF5]' : 'border-[#E7E2DA] bg-[#F9F8F6]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <span className="font-semibold text-[#1F2937]">
                                {m.sender_name}
                                <span className="ml-1.5 font-semibold text-[#5E1914]">
                                  ·{' '}
                                  {m.sender_role === 'admin'
                                    ? 'Secretaria / Admin'
                                    : m.sender_role === 'professor'
                                      ? 'Docente'
                                      : 'Discente'}
                                </span>
                              </span>
                              <span className="font-mono text-[#6B7280] tabular-nums">
                                {formatDateBR(m.created_at)}
                              </span>
                            </div>
                            <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-[#1F2937]">
                              {m.message}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    {/* Reply Input */}
                    <div className="flex flex-col gap-2 border-t border-[#F1EDE6] pt-3 sm:flex-row">
                      <input
                        type="text"
                        value={replyMap[t.id] || ''}
                        onChange={(e) => setReplyMap((prev) => ({ ...prev, [t.id]: e.target.value }))}
                        placeholder={
                          canStaffTransition
                            ? 'Escrever resposta ou parecer ao solicitante...'
                            : 'Adicionar complemento ou réplica neste chamado...'
                        }
                        className="flex-1 rounded-lg border border-[#D6CFC4] px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={replyingId === t.id || !(replyMap[t.id] || '').trim()}
                        onClick={() => handleSendReply(t.id)}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#5E1914] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#45110D] disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{replyingId === t.id ? 'Enviando...' : 'Responder'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Admin: Public Fale Conosco Inbox */}
      {user.role === 'admin' && (
        <section className="space-y-4 rounded-xl border border-[#E7E2DA] bg-white p-6">
          <div className="flex flex-col justify-between gap-2 border-b border-[#E7E2DA] pb-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#5E1914] uppercase">
                <Mail className="h-4 w-4" />
                <span>Mensagens Recebidas via Portal Público (Fale Conosco)</span>
              </div>
              <p className="mt-1 text-xs text-[#6B7280]">
                Dúvidas enviadas por visitantes e futuros alunos na página inicial pública.
              </p>
            </div>
            <span className="font-mono text-xs text-[#4B5563] tabular-nums">
              {publicContacts.length} mensagem(ns)
            </span>
          </div>

          {publicContacts.length === 0 ? (
            <p className="text-xs text-[#6B7280]">Nenhuma mensagem enviada pelo Fale Conosco até o momento.</p>
          ) : (
            <div className="space-y-3">
              {publicContacts.map((pc) => (
                <article key={pc.id} className="space-y-3 rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#6B7280]">
                        <span className="font-mono font-semibold text-[#5E1914] tabular-nums">
                          {pc.protocol_code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{pc.subject_category}</span>
                        {pc.course_interest && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{pc.course_interest}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatDateBR(pc.created_at)}</span>
                      </div>
                      <h3 className="mt-1 text-sm font-semibold text-[#1F2937]">
                        {pc.name}{' '}
                        <span className="font-mono text-xs font-normal text-[#4B5563]">({pc.email})</span>
                        {pc.phone && (
                          <span className="ml-2 font-mono text-xs font-normal text-[#6B7280]">{pc.phone}</span>
                        )}
                      </h3>
                    </div>

                    <span
                      className={`text-xs font-semibold ${
                        pc.status === 'respondido'
                          ? 'text-emerald-700'
                          : pc.status === 'em_atendimento'
                            ? 'text-[#5E1914]'
                            : 'text-amber-700'
                      }`}
                    >
                      {pc.status === 'respondido'
                        ? 'Respondido'
                        : pc.status === 'em_atendimento'
                          ? 'Em Atendimento'
                          : 'Novo Contato'}
                    </span>
                  </div>

                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#1F2937]">{pc.message}</p>

                  {pc.admin_reply && (
                    <div className="rounded-lg border border-[#C5A059]/60 bg-white p-3 text-xs">
                      <p className="text-[11px] font-semibold text-[#5E1914]">
                        Registro de Atendimento · {pc.replied_by_name || 'Secretaria'} ·{' '}
                        <span className="font-mono font-normal text-[#6B7280] tabular-nums">
                          {pc.replied_at ? formatDateBR(pc.replied_at) : ''}
                        </span>
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-[#1F2937]">{pc.admin_reply}</p>
                    </div>
                  )}

                  <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                    <input
                      type="text"
                      value={contactReplyMap[pc.id] || ''}
                      onChange={(e) => setContactReplyMap((prev) => ({ ...prev, [pc.id]: e.target.value }))}
                      placeholder="Registrar resposta enviada por e-mail / WhatsApp ao interessado..."
                      className="flex-1 rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={replyingContactId === pc.id || !(contactReplyMap[pc.id] || '').trim()}
                      onClick={() => handleReplyPublicContact(pc.id, 'respondido')}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#5E1914] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#45110D] disabled:opacity-50"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>{replyingContactId === pc.id ? 'Salvando...' : 'Registrar Resposta'}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
