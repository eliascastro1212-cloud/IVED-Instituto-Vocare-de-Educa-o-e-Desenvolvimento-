import React, { useState } from 'react';
import { Download, FileCheck2, Printer, X } from 'lucide-react';
import type { IssuedDocumentItem } from '../types';
import { formatDateBR } from '../utils/api';
import { downloadOfficialDocumentPdf } from '../utils/pdfGenerator';
import { IvedLogo } from './IvedLogo';

interface DocumentPreviewModalProps {
  documentRecord: IssuedDocumentItem | null;
  onClose: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({ documentRecord, onClose }) => {
  const [certSide, setCertSide] = useState<'frente' | 'verso'>('frente');

  if (!documentRecord) return null;

  const snap =
    documentRecord.snapshot ||
    (documentRecord.snapshot_json ? JSON.parse(documentRecord.snapshot_json) : {});
  const directorName =
    snap.directorName && snap.directorName !== 'Prof. Dr. Henrique Valadares'
      ? snap.directorName
      : 'Dr. Prof. Elias dos Santos Castro';
  const directorTitle = snap.directorTitle || 'Diretor Acadêmico — IVED';
  const completionDate = formatDateBR(snap.completionDate || documentRecord.issued_at);
  const finalAverage = Number(snap.finalAverage ?? snap.avgGrade ?? 0);
  const partialAverage = Number(snap.partialAverage ?? finalAverage);

  const modules: Array<{
    order: number;
    title: string;
    workloadHours: number;
    score: number | null;
    status: string;
    completed: boolean;
  }> = Array.isArray(snap.modules)
    ? snap.modules.map((m: any, idx: number) => {
        const rawScore = m.score ?? m.moduleScore;
        const statusText = m.status || (m.completed ? 'Concluído' : 'Em andamento');
        return {
          order: Number(m.orderIndex ?? m.globalOrder ?? idx + 1),
          title: String(m.title || `Módulo ${idx + 1}`),
          workloadHours: Number(m.workloadHours || 3),
          score: rawScore !== null && rawScore !== undefined ? Number(rawScore) : null,
          status: String(statusText),
          completed: Boolean(m.completed || String(statusText).toLowerCase().includes('concluído'))
        };
      })
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#C5A059] bg-[#F9F8F6] shadow-2xl">
        {/* Top Modal Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E2DA] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <IvedLogo size="xs" framed />
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-[#5E1914] uppercase">
                Secretaria Digital IVED · Visualização Oficial
              </p>
              <h3 className="font-display text-lg font-semibold text-[#1F2937]">
                {documentRecord.doc_type === 'certificado_conclusao'
                  ? 'Certificado de Conclusão (Frente e Verso)'
                  : documentRecord.doc_type === 'historico_escolar'
                    ? 'Histórico Escolar Analítico'
                    : 'Declaração de Situação Acadêmica'}
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {documentRecord.doc_type === 'certificado_conclusao' && (
              <div className="flex items-center gap-1 rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-1">
                <button
                  type="button"
                  onClick={() => setCertSide('frente')}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    certSide === 'frente' ? 'bg-[#5E1914] text-white' : 'text-[#4B5563] hover:text-[#1F2937]'
                  }`}
                >
                  Frente
                </button>
                <button
                  type="button"
                  onClick={() => setCertSide('verso')}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    certSide === 'verso' ? 'bg-[#5E1914] text-white' : 'text-[#4B5563] hover:text-[#1F2937]'
                  }`}
                >
                  Verso (8 Notas)
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => void downloadOfficialDocumentPdf(documentRecord)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1914] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#45110D]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Baixar PDF</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CFC4] bg-white px-3 py-2 text-xs font-semibold text-[#374151] hover:border-[#5E1914]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Imprimir</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar visualização"
              className="rounded-lg border border-[#D6CFC4] bg-white p-2 text-[#4B5563] hover:border-[#5E1914] hover:text-[#5E1914]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Document Sheet */}
        <div className="flex-1 overflow-y-auto p-6">
          {documentRecord.doc_type === 'certificado_conclusao' && certSide === 'frente' && (
            <div className="mx-auto max-w-3xl rounded-lg border-4 border-[#5E1914] bg-[#FBF9F5] p-2">
              <div className="border border-[#C5A059] bg-white px-8 py-10 text-center">
                <div className="flex justify-center">
                  <IvedLogo size="md" framed />
                </div>
                <p className="mt-4 text-xs font-semibold tracking-widest text-[#5E1914] uppercase">
                  Instituto Vocare de Educação e Desenvolvimento · Marca Editorial Escriba
                </p>
                <p className="text-[11px] text-[#6B7280]">Conhecimento, formação e excelência</p>

                <h2 className="font-display mt-5 text-3xl font-semibold tracking-wide text-[#9A742B]">
                  CERTIFICADO DE CONCLUSÃO
                </h2>

                <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-[#1F2937]">
                  A Diretoria Acadêmica do Instituto Vocare de Educação e Desenvolvimento (IVED) certifica que{' '}
                  <strong>{snap.studentName}</strong>, CPF nº <span className="font-mono">{snap.cpf}</span>, concluiu em{' '}
                  <strong>{completionDate}</strong>, com êxito e integral aproveitamento, o{' '}
                  <strong>
                    {snap.modality} em {snap.courseTitle}
                  </strong>{' '}
                  ({snap.cohortName}), pertencente à Área {snap.area}, com carga horária total de{' '}
                  <strong className="font-mono tabular-nums">{snap.workloadHours} horas</strong> distribuídas em 8 módulos sequenciais e{' '}
                  <strong className="font-mono tabular-nums">Média Final {finalAverage.toFixed(2)}</strong>.
                </p>

                <div className="mt-7 grid grid-cols-2 gap-3 rounded-lg border border-[#C5A059]/60 bg-[#F9F8F6] p-4 text-left sm:grid-cols-4">
                  <div>
                    <p className="text-[10px] font-semibold text-[#5E1914] uppercase">Concluinte</p>
                    <p className="mt-0.5 text-xs font-semibold text-[#1F2937]">{snap.studentName}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-[#5E1914] uppercase">Curso</p>
                    <p className="mt-0.5 text-xs font-semibold text-[#1F2937]">{snap.courseTitle}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-[#5E1914] uppercase">Carga &amp; Média</p>
                    <p className="font-mono mt-0.5 text-xs font-semibold text-[#1F2937] tabular-nums">
                      {snap.workloadHours}h · {finalAverage.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-[#5E1914] uppercase">Conclusão</p>
                    <p className="font-mono mt-0.5 text-xs font-semibold text-[#1F2937] tabular-nums">
                      {completionDate}
                    </p>
                  </div>
                </div>

                <div className="mt-8 flex flex-col items-center justify-between gap-6 border-t border-[#EFEBE4] pt-6 sm:flex-row">
                  <div className="text-center">
                    <div className="mx-auto w-56 border-b border-[#1F2937] pb-1 font-display text-sm italic text-[#1F2937]">
                      {directorName}
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[#1F2937]">{directorName}</p>
                    <p className="text-[11px] text-[#6B7280]">{directorTitle}</p>
                  </div>
                  <div className="rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] px-4 py-2.5 text-left">
                    <p className="text-[10px] font-semibold text-[#5E1914] uppercase">Autenticidade Digital</p>
                    <p className="font-mono mt-0.5 text-xs font-semibold text-[#1F2937]">
                      {documentRecord.verification_hash}
                    </p>
                    <p className="text-[10px] text-[#6B7280]">Emitido em {formatDateBR(documentRecord.issued_at)}</p>
                  </div>
                </div>

                <p className="mt-6 text-[11px] text-[#6B7280]">
                  Certificação de Curso Livre On-line. Não equivale a graduação, pós-graduação ou habilitação profissional regulamentada.
                </p>
              </div>
            </div>
          )}

          {(documentRecord.doc_type === 'certificado_conclusao' && certSide === 'verso') ||
          documentRecord.doc_type === 'historico_escolar' ? (
            <div className="mx-auto max-w-3xl rounded-lg border border-[#D6CFC4] bg-white p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C5A059] pb-4">
                <div className="flex items-center gap-3">
                  <IvedLogo size="sm" framed />
                  <div>
                    <p className="text-xs font-semibold text-[#5E1914] uppercase">
                      IVED · Marca Editorial Escriba
                    </p>
                    <h2 className="font-display text-xl font-semibold text-[#1F2937]">
                      {documentRecord.doc_type === 'certificado_conclusao'
                        ? 'Verso do Certificado — Aproveitamento dos 8 Módulos'
                        : 'Histórico Escolar Analítico Oficial'}
                    </h2>
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold text-[#5E1914]">
                  {documentRecord.verification_hash}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-4 text-xs sm:grid-cols-2">
                <p>
                  <strong>Discente:</strong> {snap.studentName}
                </p>
                <p>
                  <strong>CPF:</strong> <span className="font-mono">{snap.cpf}</span>
                </p>
                <p>
                  <strong>Curso:</strong> {snap.modality} em {snap.courseTitle}
                </p>
                <p>
                  <strong>Turma / C.H.:</strong> {snap.cohortName} ·{' '}
                  <span className="font-mono tabular-nums">{snap.workloadHours}h</span>
                </p>
              </div>

              {snap.syllabus && (
                <p className="mt-4 text-xs leading-relaxed text-[#4B5563]">
                  <strong className="text-[#1F2937]">Ementa Geral:</strong> {snap.syllabus}
                </p>
              )}

              <div className="mt-5 overflow-x-auto rounded-lg border border-[#E7E2DA]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E7E2DA] bg-[#F9F8F6] text-[11px] font-semibold text-[#5E1914] uppercase">
                    <tr>
                      <th className="px-4 py-2.5">#</th>
                      <th className="px-4 py-2.5">Módulo do Curso</th>
                      <th className="px-4 py-2.5 text-right">Carga</th>
                      <th className="px-4 py-2.5 text-right">Nota Obtida</th>
                      <th className="px-4 py-2.5">Situação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EDE6]">
                    {modules.map((m, idx) => (
                      <tr key={m.order || idx}>
                        <td className="px-4 py-2.5 font-mono text-[#6B7280] tabular-nums">
                          {String(m.order || idx + 1).padStart(2, '0')}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-[#1F2937]">{m.title}</td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">{m.workloadHours}h</td>
                        <td className="px-4 py-2.5 text-right font-mono font-semibold text-[#5E1914] tabular-nums">
                          {m.score !== null && m.score !== undefined
                            ? `${Number(m.score).toFixed(1)} / 10,0`
                            : '—'}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className={m.completed ? 'font-semibold text-emerald-700' : 'text-[#4B5563]'}>
                            {m.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-5 flex flex-col justify-between gap-4 rounded-lg border border-[#C5A059]/60 bg-[#FAF8F4] p-4 sm:flex-row sm:items-center">
                <div className="text-xs text-[#374151]">
                  <p className="font-semibold text-[#5E1914]">
                    Média Final (M1 a M8 / 8):{' '}
                    <span className="font-mono text-base tabular-nums">{finalAverage.toFixed(2)}</span>
                  </p>
                  <p className="mt-0.5">
                    Situação Final: <strong>{snap.academicStatusLabel || snap.status}</strong> · Conclusão:{' '}
                    {snap.completionDate ? formatDateBR(snap.completionDate) : 'Em curso'}
                  </p>
                </div>
                <div className="text-left text-xs sm:text-right">
                  <p className="font-semibold text-[#1F2937]">{directorName}</p>
                  <p className="text-[11px] text-[#6B7280]">{directorTitle}</p>
                </div>
              </div>
            </div>
          ) : null}

          {documentRecord.doc_type === 'declaracao_matricula' && (
            <div className="mx-auto max-w-3xl rounded-lg border border-[#D6CFC4] bg-white p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C5A059] pb-4">
                <div className="flex items-center gap-3">
                  <IvedLogo size="sm" framed />
                  <div>
                    <p className="text-xs font-semibold text-[#5E1914] uppercase">
                      IVED · Marca Editorial Escriba
                    </p>
                    <h2 className="font-display text-xl font-semibold text-[#1F2937]">
                      Declaração de Situação Acadêmica
                    </h2>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-800">
                  <FileCheck2 className="h-4 w-4" />
                  <span>{documentRecord.verification_hash}</span>
                </div>
              </div>

              <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#1F2937]">
                <p>
                  Declaramos, para os devidos fins acadêmicos e institucionais, que{' '}
                  <strong>{snap.studentName}</strong>, inscrito(a) no CPF sob o nº{' '}
                  <span className="font-mono">{snap.cpf}</span>, apresenta situação acadêmica{' '}
                  <strong>{snap.academicStatusLabel || snap.status || 'Cursando'}</strong> neste Instituto Vocare de
                  Educação e Desenvolvimento (IVED), regularmente matriculado(a) no programa{' '}
                  <strong>
                    {snap.modality} em {snap.courseTitle}
                  </strong>{' '}
                  ({snap.cohortName}), pertencente à Área {snap.area}.
                </p>
                <p>
                  O referido curso livre possui carga horária total de{' '}
                  <strong className="font-mono tabular-nums">{snap.workloadHours} horas</strong> em{' '}
                  <strong className="font-mono tabular-nums">{snap.totalModules ?? 8} módulos sequenciais</strong>. Até a
                  presente data, o(a) discente concluiu{' '}
                  <strong className="font-mono tabular-nums">
                    {snap.completedModules ?? 0}/{snap.totalModules ?? 8} módulos ({snap.progressPct ?? 0}%)
                  </strong>
                  {snap.currentModuleTitle ? ` e encontra-se no módulo "${snap.currentModuleTitle}"` : ''}.
                </p>
                <p>
                  Nas{' '}
                  <strong className="font-mono tabular-nums">
                    {snap.completedExamsCount ?? 0}/{snap.totalModules ?? 8}
                  </strong>{' '}
                  avaliações modulares realizadas até o momento, registra média parcial de{' '}
                  <strong className="font-mono tabular-nums">{partialAverage.toFixed(2)}</strong> e Média Final oficial
                  (base 8 módulos) de <strong className="font-mono tabular-nums">{finalAverage.toFixed(2)}</strong>.
                </p>
              </div>

              <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-[#EFEBE4] pt-5 text-xs sm:flex-row sm:items-end">
                <div>
                  <p className="font-semibold text-[#1F2937]">{directorName}</p>
                  <p className="text-[#6B7280]">{directorTitle}</p>
                  <p className="mt-1 text-[11px] text-[#6B7280]">Emitido em {formatDateBR(documentRecord.issued_at)}</p>
                </div>
                <p className="font-mono text-[11px] text-[#5E1914]">
                  Autenticação: {documentRecord.verification_hash}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
