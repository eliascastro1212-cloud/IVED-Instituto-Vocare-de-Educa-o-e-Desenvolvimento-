import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { IssuedDocumentItem } from '../types';
import { formatDateBR } from './api';

const MARSALA: [number, number, number] = [94, 25, 20];
const GOLD: [number, number, number] = [197, 160, 89];
const GRAPHITE: [number, number, number] = [31, 41, 55];
const MUTED: [number, number, number] = [107, 114, 128];

const OFFICIAL_LOGO_PATH = '/assets/aistudio/Logo_IVED_f6e1dde1.jpg';
const OFFICIAL_DIRECTOR_NAME = 'Dr. Prof. Elias dos Santos Castro';
const OFFICIAL_DIRECTOR_TITLE = 'Diretor Acadêmico — IVED';

interface CachedLogoAsset {
  dataUrl: string;
  aspectRatio: number;
}

let cachedLogoPromise: Promise<CachedLogoAsset | null> | null = null;

function resolveDirectorName(raw?: string | null): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed === 'Prof. Dr. Henrique Valadares') {
    return OFFICIAL_DIRECTOR_NAME;
  }
  return trimmed;
}

async function loadIvedLogoAsset(): Promise<CachedLogoAsset | null> {
  if (cachedLogoPromise) return cachedLogoPromise;

  cachedLogoPromise = (async () => {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Falha ao carregar logo IVED.'));
        el.src = OFFICIAL_LOGO_PATH;
      });

      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (!w || !h) return null;

      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = w;
      srcCanvas.height = h;
      const srcCtx = srcCanvas.getContext('2d');
      if (!srcCtx) return null;
      srcCtx.drawImage(img, 0, 0, w, h);

      const { data } = srcCtx.getImageData(0, 0, w, h);
      let minX = w;
      let minY = h;
      let maxX = 0;
      let maxY = 0;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          if (r < 220 || g < 220 || b < 220 || sat > 18) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX <= minX || maxY <= minY) {
        minX = 0;
        minY = 0;
        maxX = w - 1;
        maxY = h - 1;
      }

      const pad = Math.round(Math.min(w, h) * 0.025);
      const sx = Math.max(0, minX - pad);
      const sy = Math.max(0, minY - pad);
      const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
      const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);

      const outCanvas = document.createElement('canvas');
      outCanvas.width = sw;
      outCanvas.height = sh;
      const outCtx = outCanvas.getContext('2d');
      if (!outCtx) return null;
      outCtx.fillStyle = '#FFFFFF';
      outCtx.fillRect(0, 0, sw, sh);
      outCtx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

      const outImg = outCtx.getImageData(0, 0, sw, sh);
      const px = outImg.data;
      for (let i = 0; i < px.length; i += 4) {
        const r = px[i];
        const g = px[i + 1];
        const b = px[i + 2];
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        if (r > 226 && g > 226 && b > 226 && sat < 14) {
          px[i] = 255;
          px[i + 1] = 255;
          px[i + 2] = 255;
        }
      }
      outCtx.putImageData(outImg, 0, 0);

      return {
        dataUrl: outCanvas.toDataURL('image/jpeg', 0.94),
        aspectRatio: sw / sh
      };
    } catch {
      cachedLogoPromise = null;
      return null;
    }
  })();

  return cachedLogoPromise;
}

function drawLetterhead(
  doc: jsPDF,
  subtitle: string,
  pageWidth: number,
  logo: CachedLogoAsset | null
) {
  doc.setFillColor(...MARSALA);
  doc.rect(0, 0, pageWidth, 8, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 8, pageWidth, 1.2, 'F');

  let textStartX = 36;

  if (logo) {
    const targetH = 21;
    const targetW = Math.min(26, targetH * logo.aspectRatio);
    const drawH = targetW / logo.aspectRatio;
    const logoX = 16;
    const logoY = 13 + (targetH - drawH) / 2;
    doc.addImage(logo.dataUrl, 'JPEG', logoX, logoY, targetW, drawH);
    textStartX = logoX + targetW + 5;
  } else {
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.7);
    doc.circle(24, 24, 8, 'S');
    doc.setFillColor(...MARSALA);
    doc.circle(24, 24, 6.2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('times', 'bold');
    doc.setFontSize(9);
    doc.text('IVED', 24, 25.5, { align: 'center' });
  }

  doc.setTextColor(...MARSALA);
  doc.setFont('times', 'bold');
  doc.setFontSize(14);
  doc.text('INSTITUTO VOCARE DE EDUCAÇÃO E DESENVOLVIMENTO', textStartX, 21.5);

  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text('Conhecimento, formação e excelência · Marca Editorial Escriba · Cursos Livres', textStartX, 27);
  doc.text(subtitle, textStartX, 32);

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.4);
  doc.line(16, 37, pageWidth - 16, 37);
}

function drawCalligraphicSignature(doc: jsPDF, centerX: number, baseY: number) {
  const sigX = centerX - 24;
  const sigY = baseY;
  doc.setDrawColor(22, 34, 68);
  doc.setLineWidth(0.55);
  doc.line(sigX, sigY, sigX + 5, sigY - 5.5);
  doc.line(sigX + 5, sigY - 5.5, sigX + 9, sigY + 1.5);
  doc.line(sigX + 9, sigY + 1.5, sigX + 16, sigY - 6);
  doc.line(sigX + 16, sigY - 6, sigX + 21, sigY + 1);
  doc.line(sigX + 21, sigY + 1, sigX + 29, sigY - 4);
  doc.line(sigX + 29, sigY - 4, sigX + 35, sigY + 0.5);
  doc.line(sigX + 35, sigY + 0.5, sigX + 47, sigY - 1.5);
}

function drawSignatureAndValidation(
  doc: jsPDF,
  qrDataUrl: string,
  hash: string,
  directorName: string,
  directorTitle: string,
  issuedAt: string,
  pageWidth: number,
  yStart: number
) {
  const sigCenterX = 59;
  drawCalligraphicSignature(doc, sigCenterX, yStart + 9.5);

  doc.setDrawColor(...GRAPHITE);
  doc.setLineWidth(0.3);
  doc.line(20, yStart + 15, 98, yStart + 15);
  doc.setFont('times', 'bold');
  doc.setFontSize(9.8);
  doc.setTextColor(...GRAPHITE);
  doc.text(directorName, sigCenterX, yStart + 20, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text(directorTitle, sigCenterX, yStart + 24.5, { align: 'center' });
  doc.text(`Assinatura Digitalizada · Emitido em ${formatDateBR(issuedAt)}`, sigCenterX, yStart + 29, {
    align: 'center'
  });

  const qrX = pageWidth - 46;
  doc.setDrawColor(225, 220, 210);
  doc.setFillColor(250, 249, 246);
  doc.roundedRect(pageWidth - 96, yStart - 2, 80, 34, 2, 2, 'FD');
  doc.addImage(qrDataUrl, 'PNG', qrX + 2, yStart + 1, 26, 26);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...MARSALA);
  doc.text('AUTENTICIDADE DIGITAL', pageWidth - 92, yStart + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...GRAPHITE);
  doc.text('Código de Verificação:', pageWidth - 92, yStart + 11);

  doc.setFont('courier', 'bold');
  doc.setFontSize(8.5);
  doc.text(hash, pageWidth - 92, yStart + 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...MUTED);
  doc.text('Valide em: Portal IVED >', pageWidth - 92, yStart + 22);
  doc.text('Validar Documento', pageWidth - 92, yStart + 25.5);
}

function resolveSnapshotModuleRows(snap: any): Array<{
  order: number;
  title: string;
  workloadHours: number;
  grade: number | null;
  status: string;
}> {
  if (Array.isArray(snap?.modules) && snap.modules.length > 0) {
    return snap.modules.map((m: any, idx: number) => {
      const rawScore = m.score ?? m.moduleScore;
      const statusText =
        m.status || (m.completed ? 'Concluído' : m.isLocked ? 'Bloqueado' : 'Em Curso');
      return {
        order: Number(m.orderIndex ?? m.globalOrder ?? idx + 1),
        title: String(m.title || `Módulo ${idx + 1}`),
        workloadHours: Number(m.workloadHours || 3),
        grade: rawScore !== null && rawScore !== undefined ? Number(rawScore) : null,
        status: String(statusText)
      };
    });
  }
  const discs: any[] = Array.isArray(snap?.disciplines) ? snap.disciplines : [];
  return discs.map((d, idx) => ({
    order: idx + 1,
    title: String(d.title || `Componente ${idx + 1}`),
    workloadHours: Number(d.workloadHours || 0),
    grade: d.hasGrade === false || d.finalGrade === null || d.finalGrade === undefined ? null : Number(d.finalGrade),
    status: String(d.status || 'Concluído')
  }));
}

export async function downloadOfficialDocumentPdf(documentRecord: IssuedDocumentItem) {
  const snap = documentRecord.snapshot || JSON.parse(documentRecord.snapshot_json);
  const verifyUrl = `${window.location.origin}/?verify=${encodeURIComponent(documentRecord.verification_hash)}`;
  const [qrDataUrl, logo] = await Promise.all([
    QRCode.toDataURL(verifyUrl, {
      width: 180,
      margin: 1,
      color: { dark: '#1F2937', light: '#FAF9F6' }
    }),
    loadIvedLogoAsset()
  ]);

  const directorName = resolveDirectorName(snap.directorName);
  const directorTitle = snap.directorTitle || OFFICIAL_DIRECTOR_TITLE;
  const completionRaw = snap.completionDate || documentRecord.issued_at;
  const completionDateFormatted = formatDateBR(completionRaw);
  const finalAvgNum = Number(snap.finalAverage ?? snap.avgGrade ?? 0);
  const partialAvgNum = Number(snap.partialAverage ?? finalAvgNum);
  const moduleRows = resolveSnapshotModuleRows(snap);

  if (documentRecord.doc_type === 'certificado_conclusao') {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();

    // FRONT PAGE (FRENTE)
    doc.setFillColor(249, 248, 246);
    doc.rect(0, 0, w, h, 'F');

    doc.setDrawColor(...MARSALA);
    doc.setLineWidth(2.2);
    doc.rect(10, 10, w - 20, h - 20, 'S');
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.7);
    doc.rect(13, 13, w - 26, h - 26, 'S');

    if (logo) {
      const targetH = 24;
      const targetW = Math.min(34, targetH * logo.aspectRatio);
      const drawH = targetW / logo.aspectRatio;
      const logoX = (w - targetW) / 2;
      const logoY = 16 + (targetH - drawH) / 2;
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(logoX - 2.5, logoY - 1.5, targetW + 5, drawH + 3, 2, 2, 'F');
      doc.setDrawColor(...GOLD);
      doc.setLineWidth(0.4);
      doc.roundedRect(logoX - 2.5, logoY - 1.5, targetW + 5, drawH + 3, 2, 2, 'S');
      doc.addImage(logo.dataUrl, 'JPEG', logoX, logoY, targetW, drawH);
    } else {
      doc.setFillColor(...MARSALA);
      doc.circle(w / 2, 30, 10, 'F');
      doc.setDrawColor(...GOLD);
      doc.setLineWidth(0.8);
      doc.circle(w / 2, 30, 11.5, 'S');
      doc.setTextColor(255, 255, 255);
      doc.setFont('times', 'bold');
      doc.setFontSize(11);
      doc.text('IVED', w / 2, 31.8, { align: 'center' });
    }

    doc.setTextColor(...MARSALA);
    doc.setFont('times', 'bold');
    doc.setFontSize(13);
    doc.text('INSTITUTO VOCARE DE EDUCAÇÃO E DESENVOLVIMENTO · SELO EDITORIAL ESCRIBA', w / 2, 48, {
      align: 'center'
    });

    doc.setTextColor(...GOLD);
    doc.setFont('times', 'bold');
    doc.setFontSize(26);
    doc.text('CERTIFICADO DE CONCLUSÃO', w / 2, 62, { align: 'center' });

    doc.setTextColor(...GRAPHITE);
    doc.setFont('times', 'normal');
    doc.setFontSize(12.2);
    const hasNumericAvg = Boolean(snap.hasGrades) || finalAvgNum > 0;
    const achievementClause = hasNumericAvg
      ? `com carga horária total de ${snap.workloadHours} horas em 8 módulos sequenciais e Média Final ${finalAvgNum.toFixed(2)}.`
      : `com carga horária total de ${snap.workloadHours} horas e integralização de 100% dos 8 módulos letivos.`;

    const bodyText =
      `A Diretoria Acadêmica do Instituto Vocare de Educação e Desenvolvimento (IVED), em articulação com a marca editorial Escriba, ` +
      `certifica que ${snap.studentName}, portador(a) do CPF nº ${snap.cpf}, concluiu em ${completionDateFormatted}, com êxito e integral aproveitamento, ` +
      `o ${snap.modality} em ${snap.courseTitle} (${snap.cohortName}), pertencente à Área ${snap.area}, ` +
      `realizado no período de ${formatDateBR(snap.startDate)} a ${completionDateFormatted}, ${achievementClause}`;

    const wrapped = doc.splitTextToSize(bodyText, w - 60);
    doc.text(wrapped, w / 2, 75, { align: 'center', lineHeightFactor: 1.45 });

    const bandY = 117;
    doc.setFillColor(244, 240, 234);
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.35);
    doc.roundedRect(22, bandY, w - 44, 18, 1.5, 1.5, 'FD');

    const colW = (w - 44) / 4;
    const drawBandCell = (idx: number, label: string, val: string) => {
      const cx = 22 + colW * idx + 4;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(...MARSALA);
      doc.text(label, cx, bandY + 6.5);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...GRAPHITE);
      doc.text(String(val || '—').slice(0, 34), cx, bandY + 13);
    };
    drawBandCell(0, 'CONCLUINTE', snap.studentName);
    drawBandCell(1, 'CURSO', snap.courseTitle);
    drawBandCell(2, 'CARGA HORÁRIA · MÉDIA', `${snap.workloadHours}h · Média ${finalAvgNum.toFixed(2)}`);
    drawBandCell(3, 'DATA DE CONCLUSÃO', completionDateFormatted);

    drawSignatureAndValidation(
      doc,
      qrDataUrl,
      documentRecord.verification_hash,
      directorName,
      directorTitle,
      documentRecord.issued_at,
      w,
      144
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(
      'Certificação de Curso Livre On-line. Não equivale a diploma de graduação, pós-graduação ou habilitação profissional regulamentada.',
      w / 2,
      h - 14.5,
      { align: 'center' }
    );

    // BACK PAGE (VERSO — TODOS OS 8 MÓDULOS E NOTAS)
    doc.addPage('a4', 'landscape');
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, w, h, 'F');
    drawLetterhead(doc, 'Verso do Certificado · Aproveitamento Analítico dos 8 Módulos', w, logo);

    doc.setFont('times', 'bold');
    doc.setFontSize(12.5);
    doc.setTextColor(...MARSALA);
    doc.text('REGISTRO MODULAR DE APROVEITAMENTO (8 MÓDULOS · MÉDIA FINAL >= 7,00)', 16, 46);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...GRAPHITE);
    const syl = doc.splitTextToSize(`Ementa Geral: ${snap.syllabus || ''}`, w - 32);
    doc.text(syl, 16, 52);

    let y = Math.max(66, 54 + syl.length * 4.2);
    doc.setFillColor(244, 240, 234);
    doc.rect(16, y, w - 32, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...MARSALA);
    doc.text('#', 19, y + 5.3);
    doc.text('MÓDULO DO CURSO', 30, y + 5.3);
    doc.text('CARGA HORÁRIA', 190, y + 5.3);
    doc.text('NOTA OBTIDA', 228, y + 5.3);
    doc.text('SITUAÇÃO', 258, y + 5.3);
    y += 11.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...GRAPHITE);
    for (const row of moduleRows) {
      doc.text(String(row.order).padStart(2, '0'), 19, y);
      doc.text(row.title.slice(0, 78), 30, y);
      doc.text(`${row.workloadHours}h`, 190, y);
      doc.setFont('helvetica', 'bold');
      doc.text(row.grade !== null ? `${row.grade.toFixed(1)} / 10,0` : '—', 228, y);
      doc.setFont('helvetica', 'normal');
      doc.text(row.status, 258, y);
      doc.setDrawColor(232, 227, 219);
      doc.line(16, y + 2.6, w - 16, y + 2.6);
      y += 7.8;
    }

    const boxY = Math.max(y + 4, 146);
    doc.setFillColor(250, 249, 246);
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.35);
    doc.roundedRect(16, boxY, 175, 25, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...MARSALA);
    doc.text(`Média Final (M1 a M8 / 8): ${finalAvgNum.toFixed(2)} — Aprovado`, 21, boxY + 7.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...GRAPHITE);
    doc.text(`Conclusão: ${completionDateFormatted}   |   Carga Horária: ${snap.workloadHours}h   |   Hash: ${documentRecord.verification_hash}`, 21, boxY + 14);
    doc.setFontSize(7.2);
    doc.setTextColor(...MUTED);
    doc.text('Modalidade Curso Livre (não equivale a graduação, pós-graduação ou habilitação regulamentada).', 21, boxY + 20.5);

    const versoSigY = Math.min(h - 36, Math.max(boxY - 2, 144));
    const versoSigCenterX = w - 58;
    drawCalligraphicSignature(doc, versoSigCenterX, versoSigY + 8);
    doc.setDrawColor(...GRAPHITE);
    doc.setLineWidth(0.3);
    doc.line(versoSigCenterX - 38, versoSigY + 13, versoSigCenterX + 38, versoSigY + 13);
    doc.setFont('times', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...GRAPHITE);
    doc.text(directorName, versoSigCenterX, versoSigY + 18, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...MUTED);
    doc.text(directorTitle, versoSigCenterX, versoSigY + 22.5, { align: 'center' });

    doc.save(`IVED_Certificado_${documentRecord.verification_hash}.pdf`);
    return;
  }

  // PORTRAIT DOCUMENTS (Declaração de Situação Acadêmica / Histórico Escolar)
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();

  const subtitle =
    documentRecord.doc_type === 'declaracao_matricula'
      ? 'Secretaria Acadêmica · Declaração de Situação Acadêmica'
      : 'Secretaria Acadêmica · Histórico Escolar Analítico';

  drawLetterhead(doc, subtitle, w, logo);

  doc.setFont('times', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...MARSALA);
  doc.text(
    documentRecord.doc_type === 'declaracao_matricula'
      ? 'DECLARAÇÃO DE SITUAÇÃO ACADÊMICA'
      : 'HISTÓRICO ESCOLAR OFICIAL',
    w / 2,
    51,
    { align: 'center' }
  );

  doc.setFillColor(249, 248, 246);
  doc.setDrawColor(225, 220, 210);
  doc.roundedRect(16, 57, w - 32, 40, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...GRAPHITE);
  doc.text(`Discente: ${snap.studentName}`, 21, 64.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`CPF: ${snap.cpf}   |   RG: ${snap.rg || 'Não informado'}`, 21, 70.5);
  doc.text(`Curso: ${snap.modality} em ${snap.courseTitle}`, 21, 76.5);
  doc.text(`Turma: ${snap.cohortName}   |   Área: ${snap.area}   |   C.H. Total: ${snap.workloadHours}h`, 21, 82.5);
  const statusLine = snap.completionDate
    ? `Situação: ${snap.academicStatusLabel || snap.status}   |   Conclusão: ${formatDateBR(snap.completionDate)}`
    : `Situação: ${snap.academicStatusLabel || snap.status || 'Cursando'}   |   Início: ${formatDateBR(snap.startDate)}`;
  doc.text(statusLine, 21, 88.5);

  if (documentRecord.doc_type === 'declaracao_matricula') {
    doc.setFont('times', 'normal');
    doc.setFontSize(11.8);
    doc.setTextColor(...GRAPHITE);
    const completedModCount = Number(snap.completedModules ?? 0);
    const totalModCount = Number(snap.totalModules ?? 8);
    const completedExams = Number(snap.completedExamsCount ?? 0);
    const currentModTxt = snap.currentModuleTitle
      ? `Encontra-se atualmente dedicado(a) ao módulo "${snap.currentModuleTitle}".`
      : '';
    const avgTxt =
      completedExams > 0
        ? ` Nas ${completedExams} avaliações modulares já submetidas, registra média parcial de ${partialAvgNum.toFixed(2)} (Média Final oficial considerando os 8 módulos: ${finalAvgNum.toFixed(2)}).`
        : ' Ainda não possui avaliações modulares corrigidas até o momento.';

    const text =
      `Declaramos, para os devidos fins acadêmicos e institucionais, que ${snap.studentName}, ` +
      `inscrito(a) no CPF sob o nº ${snap.cpf}, possui situação acadêmica "${snap.academicStatusLabel || snap.status || 'Cursando'}" ` +
      `no Instituto Vocare de Educação e Desenvolvimento (IVED — Selo Editorial Escriba), matriculado(a) no ` +
      `${snap.modality} em ${snap.courseTitle} (${snap.cohortName}), Área ${snap.area}.\n\n` +
      `O programa possui carga horária total de ${snap.workloadHours} horas distribuídas em ${totalModCount} módulos sequenciais ` +
      `(período letivo de ${formatDateBR(snap.startDate)} a ${formatDateBR(snap.endDate)}). Até a presente data, ` +
      `o(a) discente integralizou ${completedModCount} de ${totalModCount} módulos (${snap.progressPct ?? 0}%). ${currentModTxt}${avgTxt}\n\n` +
      `Observação: trata-se de curso livre on-line (não equivale a graduação ou pós-graduação). A autenticidade desta declaração pode ser confirmada pelo QR Code e código hash abaixo.`;

    const lines = doc.splitTextToSize(text, w - 36);
    doc.text(lines, 18, 110, { lineHeightFactor: 1.52 });
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...MARSALA);
    doc.text('DESEMPENHO INDIVIDUAL NOS 8 MÓDULOS DO CURSO', 16, 106);

    let y = 111;
    doc.setFillColor(244, 240, 234);
    doc.rect(16, y, w - 32, 8, 'F');
    doc.setFontSize(7.6);
    doc.text('#', 19, y + 5.3);
    doc.text('MÓDULO DO CURSO', 28, y + 5.3);
    doc.text('C.H.', 128, y + 5.3);
    doc.text('NOTA OBTIDA', 143, y + 5.3);
    doc.text('SITUAÇÃO', 170, y + 5.3);
    y += 11.5;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...GRAPHITE);
    if (moduleRows.length === 0) {
      doc.setFontSize(8.5);
      doc.text('Nenhum módulo vinculado até o momento.', 19, y);
      y += 10;
    } else {
      for (const row of moduleRows) {
        if (y > 205) {
          doc.addPage('a4', 'portrait');
          drawLetterhead(doc, subtitle, w, logo);
          y = 48;
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.text(String(row.order).padStart(2, '0'), 19, y);
        doc.text(row.title.slice(0, 56), 28, y);

        doc.setFont('helvetica', 'normal');
        doc.text(`${row.workloadHours}h`, 128, y);
        doc.setFont('helvetica', 'bold');
        doc.text(row.grade !== null ? `${row.grade.toFixed(1)} / 10,0` : '—', 143, y);
        doc.setFont('helvetica', 'normal');
        doc.text(row.status, 170, y);

        doc.setDrawColor(232, 227, 219);
        doc.line(16, y + 3, w - 16, y + 3);
        y += 8.8;
      }
    }

    doc.setFillColor(250, 249, 246);
    doc.setDrawColor(225, 220, 210);
    doc.roundedRect(16, y + 4, w - 32, 28, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...MARSALA);
    doc.text('SÍNTESE DE INTEGRALIZAÇÃO E MÉDIA FINAL', 21, y + 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...GRAPHITE);
    const modulesSummary = `Módulos Concluídos: ${snap.completedModules ?? 0}/${snap.totalModules ?? moduleRows.length} (${snap.progressPct ?? 0}%)`;
    const mediaSummary = `Média Final (M1 a M8 / 8): ${finalAvgNum.toFixed(2)} · Média Parcial: ${partialAvgNum.toFixed(2)}`;
    doc.text(`${modulesSummary}   |   ${mediaSummary}`, 21, y + 17.5);
    doc.text(
      `Status Final: ${snap.academicStatusLabel || snap.status || 'Em andamento'}   |   Critério de Certificado: Média Final >= 7,00`,
      21,
      y + 23.5
    );
  }

  drawSignatureAndValidation(
    doc,
    qrDataUrl,
    documentRecord.verification_hash,
    directorName,
    directorTitle,
    documentRecord.issued_at,
    w,
    236
  );

  const filePrefix =
    documentRecord.doc_type === 'declaracao_matricula'
      ? 'Declaracao_Situacao_Academica'
      : 'Historico_Escolar';
  doc.save(`IVED_${filePrefix}_${documentRecord.verification_hash}.pdf`);
}

export interface ModuleStudyGuideInput {
  courseTitle: string;
  disciplineTitle: string;
  professorName: string;
  moduleTitle: string;
  workloadHours?: number;
  summary?: string;
  didacticContent?: string;
  studentName?: string;
  lessons: Array<{
    title: string;
    description?: string;
    duration_minutes?: number;
    attachments?: Array<{ title: string; type: string }>;
  }>;
}

export async function downloadModuleStudyGuidePdf(input: ModuleStudyGuideInput) {
  const logo = await loadIvedLogoAsset();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  const subtitle = 'Material Didático Oficial · IVED & Selo Editorial Escriba';

  drawLetterhead(doc, subtitle, w, logo);

  doc.setFont('times', 'bold');
  doc.setFontSize(14.5);
  doc.setTextColor(...MARSALA);
  doc.text('APOSTILA DIDÁTICA DO MÓDULO', w / 2, 47, { align: 'center' });

  doc.setFillColor(249, 248, 246);
  doc.setDrawColor(225, 220, 210);
  doc.roundedRect(16, 52, w - 32, 31, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...GRAPHITE);
  doc.text(`Curso: ${input.courseTitle}`, 21, 59);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `Módulo: ${input.moduleTitle}${input.workloadHours ? ` (${input.workloadHours}h)` : ''}`,
    21,
    65
  );
  doc.text(`Docente: ${input.professorName || 'Corpo Docente IVED'}   |   Selo Editorial: Escriba`, 21, 71);
  doc.text(
    `${input.studentName ? `Discente: ${input.studentName}   |   ` : ''}Emitido em: ${formatDateBR(new Date().toISOString())}`,
    21,
    77
  );

  let y = 91;

  if (input.summary) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...MARSALA);
    doc.text('EMENTA DO MÓDULO', 16, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(...GRAPHITE);
    const sumLines = doc.splitTextToSize(input.summary, w - 32);
    doc.text(sumLines, 16, y, { lineHeightFactor: 1.4 });
    y += sumLines.length * 4.5 + 6;
  }

  if (input.didacticContent && input.didacticContent.trim()) {
    const blocks = input.didacticContent.split(/\n\n+/);
    for (const rawBlock of blocks) {
      const block = rawBlock.trim();
      if (!block) continue;

      const isHeading =
        /^\d+(\.\d+)?\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(block) ||
        (block.length < 90 && !block.endsWith('.'));

      doc.setFont('helvetica', isHeading ? 'bold' : 'normal');
      doc.setFontSize(isHeading ? 10 : 9.2);
      doc.setTextColor(...(isHeading ? MARSALA : GRAPHITE));

      const lines = doc.splitTextToSize(block, w - 32);
      const needed = lines.length * (isHeading ? 5 : 4.6) + 4;
      if (y + needed > h - 30) {
        doc.addPage('a4', 'portrait');
        drawLetterhead(doc, subtitle, w, logo);
        y = 46;
      }

      doc.setFont('helvetica', isHeading ? 'bold' : 'normal');
      doc.setFontSize(isHeading ? 10 : 9.2);
      doc.setTextColor(...(isHeading ? MARSALA : GRAPHITE));
      doc.text(lines, 16, y, { lineHeightFactor: 1.45 });
      y += needed;
    }
  } else if (input.lessons.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...MARSALA);
    doc.text('ROTEIRO DE VIDEOAULAS E LEITURAS', 16, y);
    y += 6;

    for (let idx = 0; idx < input.lessons.length; idx++) {
      const les = input.lessons[idx];
      const descLines = doc.splitTextToSize(les.description || 'Conteúdo programático disponível no AVA.', w - 42);
      const blockHeight = 14 + descLines.length * 4;
      if (y + blockHeight > h - 35) {
        doc.addPage('a4', 'portrait');
        drawLetterhead(doc, subtitle, w, logo);
        y = 46;
      }
      doc.setFillColor(252, 250, 247);
      doc.setDrawColor(232, 227, 219);
      doc.roundedRect(16, y, w - 32, blockHeight, 1.5, 1.5, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...MARSALA);
      doc.text(`${idx + 1}. ${les.title}`, 20, y + 6);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...GRAPHITE);
      doc.text(descLines, 20, y + 11.5, { lineHeightFactor: 1.35 });
      y += blockHeight + 4;
    }
  }

  if (y > h - 45) {
    doc.addPage('a4', 'portrait');
    drawLetterhead(doc, subtitle, w, logo);
    y = 50;
  }
  const finalSigY = Math.max(y + 8, h - 42);
  drawCalligraphicSignature(doc, w / 2, finalSigY + 8);
  doc.setDrawColor(...GRAPHITE);
  doc.setLineWidth(0.3);
  doc.line(w / 2 - 40, finalSigY + 13, w / 2 + 40, finalSigY + 13);
  doc.setFont('times', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...GRAPHITE);
  doc.text(OFFICIAL_DIRECTOR_NAME, w / 2, finalSigY + 18, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...MUTED);
  doc.text(`${OFFICIAL_DIRECTOR_TITLE} · Material Didático Oficial IVED / Escriba`, w / 2, finalSigY + 22.5, {
    align: 'center'
  });

  const safeName = input.moduleTitle
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 42);
  doc.save(`IVED_Escriba_Apostila_${safeName}.pdf`);
}
