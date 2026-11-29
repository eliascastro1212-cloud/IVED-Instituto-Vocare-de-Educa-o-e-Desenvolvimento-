import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  FileText,
  Landmark,
  Lock,
  Mail,
  QrCode,
  Search,
  Send,
  ShieldCheck,
  Upload,
  X
} from 'lucide-react';
import type { AuthUser, CohortItem, CourseItem, FaturaItem } from '../types';
import {
  apiFetch,
  detectCardBrandLabel,
  formatBRL,
  formatCardExpiryInput,
  formatCardNumberInput,
  formatCepInput,
  formatCpfInput,
  formatDateBR,
  formatPhoneInput,
  setAuthToken
} from '../utils/api';
import { InstitutionalSection } from './InstitutionalSection';
import { IvedLogo } from './IvedLogo';
import { PixCheckoutModal } from './PixCheckoutModal';

interface PublicCatalogProps {
  initialVerifyHash?: string;
  onOpenAuth: () => void;
  onEnrolledAndAuthenticated: (user: AuthUser) => void;
}

type PaymentChoice = 'PIX' | 'DEBIT_CARD' | 'CREDIT_CARD_AVISTA' | 'CREDIT_CARD_PARCELADO';
type FaqCategory = 'Todas' | 'Cristologia' | 'Direito Eclesiástico' | 'Matrícula e Certificação';

interface FaqEntry {
  id: string;
  category: Exclude<FaqCategory, 'Todas'>;
  question: string;
  answer: string;
}

const CATALOG_FAQ_ITEMS: FaqEntry[] = [
  {
    id: 'cristo-base',
    category: 'Cristologia',
    question: 'Qual é a abordagem e o material de base do curso de Cristologia?',
    answer:
      'O curso "Cristologia: A Pessoa e a Obra de Cristo" (30 horas em 8 módulos) é conduzido pelo Pr. Elias Castro a partir da obra "Tu És o Cristo" (2026). As aulas combinam método histórico-gramatical, teologia bíblica e teologia sistemática, acompanhadas de apostilas digitais oficiais em PDF e questionários de fixação.'
  },
  {
    id: 'cristo-prerequisito',
    category: 'Cristologia',
    question: 'Preciso ter formação teológica prévia para acompanhar Cristologia?',
    answer:
      'Não é necessário diploma prévio em Teologia. O Módulo 1 apresenta os fundamentos introdutórios, o método de interpretação bíblica e o vocabulário essencial, conduzindo pastores, professores de EBD, líderes e estudantes de forma progressiva até os concílios históricos e a síntese cristológica.'
  },
  {
    id: 'direito-publico',
    category: 'Direito Eclesiástico',
    question: 'O curso de Direito Eclesiástico Aplicado é indicado para quem não é advogado?',
    answer:
      'Sim. O conteúdo foi estruturado em linguagem clara e aplicada para pastores, presidentes, secretários, tesoureiros e conselhos administrativos de igrejas, além de operadores do Direito. Os 8 módulos (30h) incluem roteiros didáticos de assembleias, atas exemplificativas, governança, noções trabalhistas, prevenção de riscos e LGPD.'
  },
  {
    id: 'direito-assessoria',
    category: 'Direito Eclesiástico',
    question: 'O curso substitui assessoria jurídica individualizada para a minha igreja?',
    answer:
      'Não. Embora ofereça checklists práticos, análise de casos hipotéticos e parâmetros seguros de governança estatutária e documental, o curso tem finalidade estritamente educacional e não substitui a consultoria ou representação jurídica individualizada por advogado em demandas específicas.'
  },
  {
    id: 'certificacao-livre',
    category: 'Matrícula e Certificação',
    question: 'Como funcionam as avaliações modulares, a Média Final e o certificado?',
    answer:
      'Os programas são Cursos Livres on-line de 30 horas cada (8 módulos sequenciais; não equivalem a graduação ou pós-graduação). Para avançar de um módulo ao próximo, o discente conclui a leitura da apostila, assiste às videoaulas e envia a avaliação objetiva do módulo (10 questões · 0,0 a 10,0). A Média Final resulta da média aritmética dos 8 módulos; com Média Final >= 7,00 e 100% concluído, são liberados o Histórico Escolar e o Certificado Frente e Verso com todas as notas modulares.'
  },
  {
    id: 'pagamento-ava',
    category: 'Matrícula e Certificação',
    question: 'Quais são as formas de pagamento e como acesso as apostilas e o suporte docente?',
    answer:
      'A matrícula é 100% digital via Asaas, com opções de Pix (à vista ou recorrente em 3 parcelas mensais), Cartão de Débito à vista ou Cartão de Crédito em até 5x sem juros. Com a matrícula ativa e regular, o Portal do Aluno libera o AVA com apostilas autorais Escriba (leitura e download PDF), videoaulas, materiais bônus quando disponíveis, fórum exclusivo por módulo e correção automática comentada.'
  }
];

export const PublicCatalog: React.FC<PublicCatalogProps> = ({
  initialVerifyHash = '',
  onOpenAuth,
  onEnrolledAndAuthenticated
}) => {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [areaFilter, setAreaFilter] = useState<'Todas' | 'Teológica' | 'Jurídica'>('Todas');
  const [expandedSyllabusCourseId, setExpandedSyllabusCourseId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  // Enrollment Modal state
  const [enrollCourse, setEnrollCourse] = useState<CourseItem | null>(null);
  const [enrollStep, setEnrollStep] = useState<1 | 2 | 3>(1);
  const [selectedCohortId, setSelectedCohortId] = useState<number>(0);

  // Payment choices in Step 3
  const [paymentChoice, setPaymentChoice] = useState<PaymentChoice>('PIX');
  const [pixPlanMode, setPixPlanMode] = useState<'recorrente' | 'unico'>('recorrente');
  const [creditSinglePlan, setCreditSinglePlan] = useState<'unico' | 'recorrente'>('unico');
  const [cardInstallments, setCardInstallments] = useState<number>(5);
  const [cardCheckoutMode, setCardCheckoutMode] = useState<'transparent' | 'link'>('transparent');

  const [form, setForm] = useState({
    name: '',
    cpf: '',
    rg: '',
    birthDate: '',
    phone: '',
    cep: '',
    street: '',
    addressNumber: '',
    neighborhoodCity: '',
    email: '',
    password: '',
    confirmPassword: '',
    documentFileName: 'documento_identidade.pdf',
    acceptedTerms: true
  });

  const [cardForm, setCardForm] = useState({
    holderName: '',
    number: '',
    expiry: '',
    ccv: ''
  });

  const [enrolling, setEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [lookingUpCep, setLookingUpCep] = useState(false);
  const [createdFatura, setCreatedFatura] = useState<FaturaItem | null>(null);
  const [enrolledUser, setEnrolledUser] = useState<AuthUser | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedCovers, setFailedCovers] = useState<Record<number, boolean>>({});
  const enrollModalRef = useRef<HTMLDivElement | null>(null);

  // Public Document Verifier state
  const [verifyHash, setVerifyHash] = useState(initialVerifyHash);
  const [verifyResult, setVerifyResult] = useState<any>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  // FAQ state
  const [faqCategory, setFaqCategory] = useState<FaqCategory>('Todas');
  const [openFaqId, setOpenFaqId] = useState<string | null>('cristo-base');

  // Public Fale Conosco state
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    phone: '',
    subjectCategory: 'Dúvidas sobre Cursos',
    courseInterest: '',
    message: ''
  });
  const [contactSending, setContactSending] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSuccess, setContactSuccess] = useState<{ protocolCode: string; message: string } | null>(null);

  useEffect(() => {
    if (enrollError && enrollModalRef.current) {
      enrollModalRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [enrollError]);

  const handleCepChange = (rawValue: string) => {
    const formatted = formatCepInput(rawValue);
    setForm((prev) => ({ ...prev, cep: formatted }));
    const digits = formatted.replace(/\D/g, '');
    if (digits.length === 8) {
      setLookingUpCep(true);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      fetch(`https://viacep.com.br/ws/${digits}/json/`, { signal: controller.signal })
        .then((r) => r.json())
        .then((data) => {
          if (data && !data.erro) {
            const loc = [data.bairro, data.localidade && data.uf ? `${data.localidade}/${data.uf}` : data.localidade]
              .filter(Boolean)
              .join(' — ');
            setForm((prev) => ({
              ...prev,
              street: data.logradouro || prev.street,
              neighborhoodCity: loc || prev.neighborhoodCity
            }));
          }
        })
        .catch(() => {})
        .finally(() => {
          clearTimeout(timeout);
          setLookingUpCep(false);
        });
    }
  };

  useEffect(() => {
    apiFetch<{ courses: CourseItem[] }>('/api/public/catalog')
      .then((res) => setCourses(res.courses))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (initialVerifyHash) {
      handleVerifyDocument(initialVerifyHash);
    }
  }, [initialVerifyHash]);

  const openEnrollModal = (course: CourseItem, cohort?: CohortItem) => {
    setEnrollCourse(course);
    setEnrollStep(1);
    const firstCohort = cohort || course.cohorts?.[0];
    setSelectedCohortId(firstCohort ? firstCohort.id : 0);
    setPaymentChoice('PIX');
    setPixPlanMode(course.allows_recurring ? 'recorrente' : 'unico');
    setCreditSinglePlan('unico');
    setCardInstallments(Math.min(5, Math.max(2, course.installment_count || 5)));
    setCardCheckoutMode('transparent');
    setEnrollError(null);
  };

  const handleSelectCourseInsideModal = (courseId: number) => {
    const found = courses.find((c) => c.id === courseId);
    if (!found) return;
    setEnrollCourse(found);
    setSelectedCohortId(found.cohorts?.[0]?.id || 0);
    setCardInstallments(Math.min(5, Math.max(2, found.installment_count || 5)));
  };

  const validateStep1 = (): boolean => {
    setEnrollError(null);
    if (!selectedCohortId) {
      setEnrollError('Selecione uma turma disponível para prosseguir.');
      return false;
    }
    if (form.name.trim().length < 4) {
      setEnrollError('Informe seu nome completo.');
      return false;
    }
    if (form.cpf.replace(/\D/g, '').length !== 11) {
      setEnrollError('Informe um CPF válido com 11 dígitos.');
      return false;
    }
    if (!form.rg.trim() || !form.birthDate || form.phone.replace(/\D/g, '').length < 10) {
      setEnrollError('Preencha RG, data de nascimento e telefone/WhatsApp válido.');
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    setEnrollError(null);
    if (form.cep.replace(/\D/g, '').length !== 8 || !form.street.trim() || !form.addressNumber.trim() || !form.neighborhoodCity.trim()) {
      setEnrollError('Preencha CEP (8 dígitos), logradouro, número e bairro/cidade.');
      return false;
    }
    if (!form.email.includes('@')) {
      setEnrollError('Informe um endereço de e-mail válido para acesso ao AVA.');
      return false;
    }
    if (form.password.length < 6) {
      setEnrollError('A senha de acesso deve ter pelo menos 6 caracteres.');
      return false;
    }
    if (form.password !== form.confirmPassword) {
      setEnrollError('As senhas digitadas não conferem.');
      return false;
    }
    if (!form.acceptedTerms) {
      setEnrollError('Confirme o aceite dos termos acadêmicos para prosseguir.');
      return false;
    }
    return true;
  };

  const handleEnrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollCourse) return;
    if (!validateStep1() || !validateStep2()) return;

    const billingType =
      paymentChoice === 'PIX'
        ? 'PIX'
        : paymentChoice === 'DEBIT_CARD'
          ? 'DEBIT_CARD'
          : 'CREDIT_CARD';

    const paymentMode =
      paymentChoice === 'PIX'
        ? pixPlanMode
        : paymentChoice === 'DEBIT_CARD'
          ? 'unico'
          : paymentChoice === 'CREDIT_CARD_PARCELADO'
            ? 'unico'
            : creditSinglePlan;

    const finalInstallments =
      paymentChoice === 'CREDIT_CARD_PARCELADO' ? cardInstallments : 1;

    const isCardChoice = paymentChoice !== 'PIX';
    let cardPayload: any = null;

    if (isCardChoice && cardCheckoutMode === 'transparent') {
      const [expiryMonth = '', expiryYear = ''] = cardForm.expiry.split('/');
      if (!cardForm.holderName.trim() || !cardForm.number.trim() || !expiryMonth || !expiryYear || !cardForm.ccv.trim()) {
        setEnrollError('Preencha todos os dados do cartão ou selecione "Gerar link seguro Asaas".');
        return;
      }
      cardPayload = {
        holderName: cardForm.holderName,
        number: cardForm.number,
        expiryMonth,
        expiryYear,
        ccv: cardForm.ccv,
        postalCode: form.cep,
        addressNumber: form.addressNumber
      };
    }

    const composedAddress = `${form.street.trim()}, nº ${form.addressNumber.trim()} — ${form.neighborhoodCity.trim()} · CEP ${form.cep}`;

    setEnrolling(true);
    setEnrollError(null);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser; fatura: FaturaItem }>('/api/public/enroll', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          cpf: form.cpf,
          rg: form.rg,
          birthDate: form.birthDate,
          phone: form.phone,
          address: composedAddress,
          email: form.email,
          password: form.password,
          documentFileName: form.documentFileName,
          cohortId: selectedCohortId,
          paymentMode,
          billingType,
          cardInstallments: finalInstallments,
          card: cardPayload
        })
      });
      setAuthToken(res.token);
      setEnrolledUser(res.user);
      setEnrollCourse(null);
      setCardForm({ holderName: '', number: '', expiry: '', ccv: '' });
      setCreatedFatura(res.fatura);
    } catch (err: any) {
      setEnrollError(err.message || 'Erro ao realizar matrícula.');
    } finally {
      setEnrolling(false);
    }
  };

  const handleVerifyDocument = async (hashOverride?: string) => {
    const code = (hashOverride ?? verifyHash).trim();
    if (!code) return;
    setVerifying(true);
    setVerifyError(null);
    setVerifyResult(null);
    try {
      const res = await apiFetch(`/api/public/verify/${encodeURIComponent(code)}`);
      setVerifyResult(res.document);
    } catch (err: any) {
      setVerifyError(err.message || 'Documento não localizado.');
    } finally {
      setVerifying(false);
    }
  };

  const filteredCourses = courses.filter((c) => areaFilter === 'Todas' || c.area === areaFilter);
  const cardBrand = detectCardBrandLabel(cardForm.number);

  const computeCheckoutSummary = () => {
    if (!enrollCourse) return { label: '', totalLabel: '', detail: '' };
    const total = enrollCourse.total_price_cents;
    const recurringVal = Math.round(total / Math.max(1, enrollCourse.installment_count));

    if (paymentChoice === 'PIX') {
      return pixPlanMode === 'recorrente'
        ? {
            label: `Pix Recorrente (${enrollCourse.installment_count}x)`,
            totalLabel: `${formatBRL(recurringVal)}/mês`,
            detail: `1ª mensalidade via QR Code Pix · Total ${formatBRL(total)}`
          }
        : {
            label: 'Pix À Vista',
            totalLabel: formatBRL(total),
            detail: 'QR Code instantâneo · Quitação integral'
          };
    }

    if (paymentChoice === 'DEBIT_CARD') {
      return {
        label: 'Cartão de Débito (À Vista)',
        totalLabel: formatBRL(total),
        detail: 'Débito direto via gateway Asaas'
      };
    }

    if (paymentChoice === 'CREDIT_CARD_AVISTA') {
      return creditSinglePlan === 'recorrente'
        ? {
            label: `Crédito Recorrente (${enrollCourse.installment_count}x)`,
            totalLabel: `${formatBRL(recurringVal)}/mês`,
            detail: 'Cobrança mensal automática no cartão sem comprometer o limite total'
          }
        : {
            label: 'Cartão de Crédito à Vista (1x)',
            totalLabel: formatBRL(total),
            detail: 'Cobrança única de 1x sem juros'
          };
    }

    const instVal = Math.round(total / Math.max(1, cardInstallments));
    return {
      label: `Cartão de Crédito Parcelado (${cardInstallments}x)`,
      totalLabel: `${cardInstallments}x de ${formatBRL(instVal)}`,
      detail: `Sem juros no cartão · Total ${formatBRL(total)}`
    };
  };

  const checkoutSummary = computeCheckoutSummary();

  const handleSubmitPublicContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactSending(true);
    setContactError(null);
    setContactSuccess(null);
    try {
      const res = await apiFetch<{ ok: boolean; protocolCode: string; message: string }>('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify(contactForm)
      });
      setContactSuccess({ protocolCode: res.protocolCode, message: res.message });
      setContactForm({
        name: '',
        email: '',
        phone: '',
        subjectCategory: 'Dúvidas sobre Cursos',
        courseInterest: '',
        message: ''
      });
    } catch (err: any) {
      setContactError(err.message || 'Não foi possível registrar sua mensagem.');
    } finally {
      setContactSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F8F6]">
      {/* Hero Section */}
      <section className="mx-auto max-w-[1200px] px-6 pt-10 pb-14">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <div className="flex items-center gap-3.5">
                <IvedLogo size="md" framed />
                <div>
                  <p className="text-xs font-semibold tracking-widest text-[#5E1914] uppercase">
                    Instituto Vocare de Educação e Desenvolvimento · Marca Editorial Escriba
                  </p>
                  <p className="mt-0.5 text-xs text-[#6B7280]">
                    Escolas de Teologia e Direito Eclesiástico · Portfólio 2026
                  </p>
                </div>
              </div>
              <h1
                className="font-display mt-4 text-4xl leading-[1.08] font-semibold text-[#1F2937] sm:text-5xl lg:text-[3.4rem]"
                style={{ textWrap: 'balance' }}
              >
                Conhecimento, formação e excelência.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#4B5563]">
                Cursos livres on-line de 30 horas em 8 módulos sequenciais nas áreas de Teologia e Direito Eclesiástico: apostilas autorais Escriba em PDF, videoaulas, fórum por módulo, avaliações objetivas com correção assistida e certificação Frente e Verso.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                disabled={courses.length === 0}
                onClick={() => courses[0] && openEnrollModal(courses[0])}
                className="inline-flex items-center gap-2 rounded-lg bg-[#5E1914] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#45110D] disabled:opacity-50"
              >
                <span>Fazer Matrícula Online</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-2 rounded-lg border border-[#D6CFC4] bg-white px-5 py-3 text-sm font-semibold text-[#1F2937] transition-colors hover:border-[#5E1914] hover:text-[#5E1914]"
              >
                <span>Acessar Portal Acadêmico</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative h-72 overflow-hidden rounded-xl border border-[#E7E2DA] bg-[#EFEBE4] lg:h-full lg:min-h-[360px]">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/ived_hero_campus_1795718544582.jpg"
                  alt="Biblioteca institucional do IVED"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#5E1914] to-[#2F0D0A]">
                  <BookOpen className="h-14 w-14 text-[#E5C98B]/70" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
              <div className="absolute right-5 bottom-5 left-5 text-white">
                <p className="text-xs font-medium tracking-wider text-[#E5C98B] uppercase">
                  Escolas IVED · Portfólio Prioritário 2026
                </p>
                <p className="font-display mt-1 text-xl font-medium">
                  Cristologia e Direito Eclesiástico Aplicado
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Institutional Pillars Strip */}
        <div className="mt-12 grid grid-cols-1 gap-6 border-y border-[#E7E2DA] py-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-mono text-xs font-semibold text-[#5E1914]">01 / ESCOLA DE TEOLOGIA</p>
            <p className="mt-1 text-sm font-semibold text-[#1F2937]">Cristologia: A Pessoa e a Obra de Cristo</p>
            <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
              Curso livre (30h) conduzido pelo Pr. Elias Castro a partir da obra Tu És o Cristo.
            </p>
          </div>
          <div>
            <p className="font-mono text-xs font-semibold text-[#5E1914]">02 / ESCOLA DE DIREITO ECLESIÁSTICO</p>
            <p className="mt-1 text-sm font-semibold text-[#1F2937]">Direito Eclesiástico Aplicado</p>
            <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
              Gestão jurídica de igrejas (30h): estatutos, atas, governança, trabalho e LGPD.
            </p>
          </div>
          <div>
            <p className="font-mono text-xs font-semibold text-[#5E1914]">03 / PAGAMENTO ASAAS</p>
            <p className="mt-1 text-sm font-semibold text-[#1F2937]">Pix, Débito e Crédito até 5x</p>
            <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
              Matrícula digital com aprovação imediata por cartão ou QR Code Pix recorrente.
            </p>
          </div>
          <div>
            <p className="font-mono text-xs font-semibold text-[#5E1914]">04 / SECRETARIA DIGITAL</p>
            <p className="mt-1 text-sm font-semibold text-[#1F2937]">Certificado Frente e Verso com QR</p>
            <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
              Histórico e verso com as 8 notas modulares liberados com Média Final &gt;= 7,00.
            </p>
          </div>
        </div>
      </section>

      <InstitutionalSection />

      {/* Course Catalog */}
      <section id="catalogo" className="mx-auto max-w-[1200px] px-6 py-10">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#5E1914] uppercase">
              Portfólio Exclusivo · Cursos Livres On-line
            </p>
            <h2 className="font-display mt-1 text-3xl font-semibold text-[#1F2937]">
              Escola de Teologia & Escola de Direito Eclesiástico
            </h2>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-[#E7E2DA] bg-white p-1">
            {(['Todas', 'Teológica', 'Jurídica'] as const).map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => setAreaFilter(area)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  areaFilter === area
                    ? 'bg-[#5E1914] text-white'
                    : 'text-[#4B5563] hover:bg-[#F9F8F6] hover:text-[#1F2937]'
                }`}
              >
                {area === 'Todas'
                  ? 'Os 2 Cursos'
                  : area === 'Teológica'
                    ? 'Escola de Teologia'
                    : 'Escola de Direito Eclesiástico'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {[1, 2].map((n) => (
              <div key={n} className="h-80 animate-pulse rounded-xl border border-[#E7E2DA] bg-white" />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
            {filteredCourses.map((course) => {
              const installmentValue = Math.round(course.total_price_cents / Math.max(1, course.installment_count));
              const openCohort = course.cohorts?.[0];
              const isTeologia = course.area === 'Teológica';
              const isSyllabusOpen = expandedSyllabusCourseId === course.id;
              const modules = course.modules || [];

              return (
                <article
                  key={course.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-[#E7E2DA] bg-white transition-colors hover:border-[#C5A059]"
                >
                  <div className="relative h-52 overflow-hidden bg-[#EFEBE4]">
                    {!failedCovers[course.id] && course.cover_image ? (
                      <img
                        src={course.cover_image}
                        alt={course.title}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedCovers((prev) => ({ ...prev, [course.id]: true }))}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#5E1914] to-[#3A100D]">
                        <BookOpen className="h-12 w-12 text-[#E5C98B]/70" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-5 text-xs font-medium text-[#E5C98B]">
                      {isTeologia ? 'Escola de Teologia' : 'Escola de Direito Eclesiástico'} · Turma Piloto 2026
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#5E1914]">
                        <span>{isTeologia ? 'Área Teológica' : 'Área Jurídica'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{course.modality} On-line</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{course.workload_hours} horas</span>
                      </div>

                      <h3 className="font-display mt-2 text-2xl leading-snug font-semibold text-[#1F2937]">
                        {course.title}
                      </h3>

                      <p className="mt-3 text-sm leading-relaxed text-[#4B5563]">{course.syllabus}</p>

                      <div className="mt-4 rounded-lg border border-[#EFEBE4] bg-[#F9F8F6] p-3 text-xs text-[#4B5563] space-y-1">
                        <p>
                          <strong className="text-[#1F2937]">Público-alvo:</strong>{' '}
                          {isTeologia
                            ? 'Pastores, pregadores, professores de EBD, líderes cristãos e estudantes de Teologia.'
                            : 'Pastores, dirigentes, secretários, tesoureiros, diretores e estudiosos da gestão jurídica de igrejas.'}
                        </p>
                        <p>
                          <strong className="text-[#1F2937]">Formato:</strong>{' '}
                          {isTeologia
                            ? 'Videoaulas curtas, apostila digital, atividades de fixação, avaliação e encontro ao vivo.'
                            : 'Videoaulas temáticas, apostila normativa, kit documental (atas e checklists), casos e encontro ao vivo.'}
                        </p>
                      </div>

                      {/* Curriculum Matrix Toggle & PDF Sample */}
                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSyllabusCourseId(isSyllabusOpen ? null : course.id)
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E1914] hover:underline"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>
                            Matriz Curricular ({modules.length || 8} Módulos · {course.workload_hours}h)
                          </span>
                          {isSyllabusOpen ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>

                        <span className="inline-flex items-center gap-1.5 text-xs text-[#6B7280]">
                          <Lock className="h-3.5 w-3.5 text-[#9A742B]" />
                          <span>Videoaulas e apostilas exclusivas no Portal do Aluno ativo</span>
                        </span>
                      </div>

                      {isSyllabusOpen && modules.length > 0 && (
                        <div className="mt-3 rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-3.5">
                          <ol className="space-y-2.5 text-xs text-[#374151]">
                            {modules.map((mod) => (
                              <li key={mod.id} className="border-b border-[#EAE4DA] pb-2 last:border-b-0 last:pb-0">
                                <div className="flex items-baseline justify-between gap-2">
                                  <span className="font-semibold text-[#1F2937]">{mod.title}</span>
                                  <span className="font-mono shrink-0 text-[11px] font-semibold text-[#5E1914] tabular-nums">
                                    {mod.workload_hours || 3}h
                                  </span>
                                </div>
                                {mod.summary && (
                                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#6B7280]">{mod.summary}</p>
                                )}
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {openCohort && (
                        <div className="mt-4 border-t border-[#F1EDE6] pt-3 text-xs text-[#6B7280]">
                          <span className="font-semibold text-[#1F2937]">{openCohort.name}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>
                            {formatDateBR(openCohort.start_date)} a {formatDateBR(openCohort.end_date)}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-6 flex items-end justify-between gap-4 border-t border-[#E7E2DA] pt-4">
                      <div>
                        <p className="text-xs text-[#6B7280]">
                          À vista no Pix, Débito ou Crédito 1x
                        </p>
                        <p className="font-mono text-2xl font-semibold text-[#1F2937] tabular-nums">
                          {formatBRL(course.total_price_cents)}
                        </p>
                        <p className="text-[11px] text-[#6B7280] tabular-nums">
                          ou {course.installment_count}x de {formatBRL(installmentValue)}/mês no Pix · até 5x no Cartão
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={!course.cohorts || course.cohorts.length === 0}
                        onClick={() => openEnrollModal(course)}
                        className="shrink-0 rounded-lg bg-[#5E1914] px-4 py-2.5 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#45110D] disabled:opacity-50"
                      >
                        Fazer Matrícula
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Institutional Course Legal Notice */}
        <div className="mt-8 rounded-xl border border-[#E7E2DA] bg-white px-6 py-4 text-xs leading-relaxed text-[#4B5563]">
          <p>
            <strong className="text-[#1F2937]">Observação institucional (Cursos Livres):</strong> Os cursos ofertados neste portfólio inicial têm modalidade de <strong>curso livre on-line</strong> e não equivalem a diploma de graduação, pós-graduação ou habilitação profissional regulamentada. O curso de Direito Eclesiástico Aplicado possui finalidade estritamente educacional e não substitui consultoria jurídica individualizada.
          </p>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section id="faq" className="mx-auto max-w-[1200px] px-6 py-10">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E7E2DA] pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#5E1914] uppercase">
              Orientação ao Futuro Discente
            </p>
            <h2 className="font-display mt-1 text-3xl font-semibold text-[#1F2937]">
              Perguntas Frequentes
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-[#4B5563]">
              Esclareça dúvidas práticas sobre o conteúdo programático, o público indicado e o formato de certificação antes de concluir sua matrícula.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#E7E2DA] bg-white p-1">
            {(['Todas', 'Cristologia', 'Direito Eclesiástico', 'Matrícula e Certificação'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setFaqCategory(cat);
                  const firstMatch = CATALOG_FAQ_ITEMS.find((item) => cat === 'Todas' || item.category === cat);
                  setOpenFaqId(firstMatch ? firstMatch.id : null);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  faqCategory === cat
                    ? 'bg-[#5E1914] text-white'
                    : 'text-[#4B5563] hover:bg-[#F9F8F6] hover:text-[#1F2937]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {CATALOG_FAQ_ITEMS.filter((item) => faqCategory === 'Todas' || item.category === faqCategory).map(
            (item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div
                  key={item.id}
                  className={`overflow-hidden rounded-xl border bg-white transition-colors ${
                    isOpen ? 'border-[#C5A059]' : 'border-[#E7E2DA] hover:border-[#D6CFC4]'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold tracking-wider text-[#5E1914] uppercase">
                        {item.category}
                      </p>
                      <h3 className="mt-0.5 text-sm font-semibold text-[#1F2937] sm:text-base">
                        {item.question}
                      </h3>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-[#5E1914]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#6B7280]" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="border-t border-[#F1EDE6] bg-[#FCFBF9] px-6 py-4 text-sm leading-relaxed text-[#4B5563]">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            }
          )}
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#E7E2DA] bg-white px-6 py-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-[#1F2937]">
              Pronto para iniciar sua formação em Teologia ou Direito Eclesiástico?
            </p>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Selecione sua turma na matriz acima e conclua a matrícula digital em menos de 3 minutos.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="#catalogo"
              className="rounded-lg border border-[#D6CFC4] bg-white px-4 py-2 text-xs font-semibold text-[#1F2937] hover:border-[#5E1914] hover:text-[#5E1914]"
            >
              Comparar Cursos
            </a>
            <button
              type="button"
              disabled={courses.length === 0}
              onClick={() => courses[0] && openEnrollModal(courses[0])}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#45110D] disabled:opacity-50"
            >
              <span>Fazer Matrícula</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Public Document Authenticity Verifier */}
      <section id="validar" className="mx-auto max-w-[1200px] px-6 py-12">
        <div className="rounded-xl border border-[#E7E2DA] bg-white p-8">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="flex items-center gap-3">
                <IvedLogo size="sm" framed />
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#5E1914] uppercase">
                  <ShieldCheck className="h-4 w-4 text-[#C5A059]" />
                  <span>Secretaria Digital Pública</span>
                </div>
              </div>
              <h2 className="font-display mt-3 text-3xl font-semibold text-[#1F2937]">
                Validar Autenticidade de Documento
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">
                Informe o código hash impresso na Declaração de Matrícula, Histórico Escolar ou Certificado de Conclusão emitido pelo IVED para confirmar sua legitimidade.
              </p>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleVerifyDocument();
                }}
                className="flex flex-col gap-3 sm:flex-row"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
                  <input
                    type="text"
                    value={verifyHash}
                    onChange={(e) => setVerifyHash(e.target.value)}
                    placeholder="Ex: IVED-A1B2C3D4..."
                    className="w-full rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] py-2.5 pr-4 pl-10 font-mono text-sm text-[#1F2937] focus:border-[#5E1914] focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={verifying}
                  className="shrink-0 rounded-lg bg-[#5E1914] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap hover:bg-[#45110D] disabled:opacity-60"
                >
                  {verifying ? 'Verificando...' : 'Verificar Código'}
                </button>
              </form>

              {verifyError && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {verifyError}
                </div>
              )}

              {verifyResult && (
                <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-[#1F2937]">
                  <div className="flex items-center gap-2 font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Documento Autêntico — Registro Confirmado</span>
                  </div>
                  <div className="mt-2 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                    <p>
                      <span className="text-[#6B7280]">Discente:</span>{' '}
                      <span className="font-semibold">{verifyResult.snapshot?.studentName}</span>
                    </p>
                    <p>
                      <span className="text-[#6B7280]">Código:</span>{' '}
                      <span className="font-mono font-semibold">{verifyResult.verification_hash}</span>
                    </p>
                    <p>
                      <span className="text-[#6B7280]">Programa:</span>{' '}
                      <span className="font-medium">{verifyResult.snapshot?.courseTitle}</span>
                    </p>
                    <p>
                      <span className="text-[#6B7280]">Emissão:</span>{' '}
                      <span className="font-mono tabular-nums">{formatDateBR(verifyResult.issued_at)}</span>
                    </p>
                    <p className="sm:col-span-2">
                      <span className="text-[#6B7280]">Assinatura Acadêmica:</span>{' '}
                      <span className="font-semibold text-[#5E1914]">
                        {verifyResult.snapshot?.directorName &&
                        verifyResult.snapshot.directorName !== 'Prof. Dr. Henrique Valadares'
                          ? verifyResult.snapshot.directorName
                          : 'Dr. Prof. Elias dos Santos Castro'}
                      </span>{' '}
                      <span className="text-[#4B5563]">
                        ({verifyResult.snapshot?.directorTitle || 'Diretor Acadêmico — IVED'})
                      </span>
                    </p>
                    {verifyResult.snapshot?.completionDate && (
                      <p>
                        <span className="text-[#6B7280]">Data de Conclusão:</span>{' '}
                        <span className="font-mono font-semibold tabular-nums">
                          {formatDateBR(verifyResult.snapshot.completionDate)}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Public Contact Form (Fale Conosco) */}
      <section id="fale-conosco" className="mx-auto max-w-[1200px] px-6 pb-14">
        <div className="rounded-xl border border-[#E7E2DA] bg-white p-8">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#5E1914] uppercase">
                <Mail className="h-4 w-4 text-[#C5A059]" />
                <span>Atendimento Institucional</span>
              </div>
              <h2 className="font-display text-3xl font-semibold text-[#1F2937]">Fale Conosco</h2>
              <p className="text-sm leading-relaxed text-[#4B5563]">
                Tem dúvidas sobre os cursos livres de Cristologia ou Direito Eclesiástico, formas de pagamento, grupos de igreja ou documentação? Envie sua mensagem diretamente para a Secretaria Acadêmica do IVED.
              </p>

              <div className="space-y-2.5 border-t border-[#F1EDE6] pt-4 text-xs text-[#4B5563]">
                <p>
                  <strong className="text-[#1F2937]">Secretaria Acadêmica:</strong>{' '}
                  <span className="font-mono">secretaria@ived.edu.br</span>
                </p>
                <p>
                  <strong className="text-[#1F2937]">Atendimento Digital:</strong> Segunda a sexta-feira, das 09h às 18h
                </p>
                <p>
                  <strong className="text-[#1F2937]">Já é aluno ou docente?</strong> Acesse o{' '}
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="font-semibold text-[#5E1914] hover:underline"
                  >
                    Portal Acadêmico
                  </button>{' '}
                  para abrir chamados com histórico completo no seu painel.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              {contactSuccess ? (
                <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-6">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                    <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                    <span>Mensagem Enviada com Sucesso</span>
                  </div>
                  <p className="text-sm text-[#1F2937]">{contactSuccess.message}</p>
                  <p className="font-mono text-xs font-semibold text-[#5E1914] tabular-nums">
                    Protocolo de Atendimento: {contactSuccess.protocolCode}
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactSuccess(null)}
                    className="rounded-lg border border-[#5E1914] bg-white px-4 py-2 text-xs font-semibold text-[#5E1914] hover:bg-[#5E1914] hover:text-white"
                  >
                    Enviar Nova Mensagem
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitPublicContact} className="space-y-4">
                  {contactError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                      {contactError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">Nome Completo</label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={120}
                        value={contactForm.name}
                        onChange={(e) => setContactForm((prev) => ({ ...prev, name: e.target.value }))}
                        placeholder="Seu nome completo"
                        className="w-full rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#5E1914] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">E-mail para Resposta</label>
                      <input
                        type="email"
                        required
                        maxLength={160}
                        value={contactForm.email}
                        onChange={(e) => setContactForm((prev) => ({ ...prev, email: e.target.value }))}
                        placeholder="voce@exemplo.com"
                        className="w-full rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#5E1914] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">
                        WhatsApp / Telefone (opcional)
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={contactForm.phone}
                        onChange={(e) =>
                          setContactForm((prev) => ({ ...prev, phone: formatPhoneInput(e.target.value) }))
                        }
                        placeholder="(11) 99999-9999"
                        className="w-full rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#5E1914] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">Assunto</label>
                      <select
                        value={contactForm.subjectCategory}
                        onChange={(e) =>
                          setContactForm((prev) => ({ ...prev, subjectCategory: e.target.value }))
                        }
                        className="w-full rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#5E1914] focus:bg-white focus:outline-none"
                      >
                        <option value="Dúvidas sobre Cursos">Dúvidas sobre Cursos</option>
                        <option value="Matrícula e Pagamento">Matrícula e Pagamento</option>
                        <option value="Secretaria Acadêmica">Secretaria Acadêmica</option>
                        <option value="Parcerias / Igrejas">Parcerias / Igrejas</option>
                        <option value="Outros">Outros</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">Curso de Interesse</label>
                      <select
                        value={contactForm.courseInterest}
                        onChange={(e) =>
                          setContactForm((prev) => ({ ...prev, courseInterest: e.target.value }))
                        }
                        className="w-full rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#5E1914] focus:bg-white focus:outline-none"
                      >
                        <option value="">Não especificado</option>
                        {courses.map((c) => (
                          <option key={c.id} value={c.title}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">Mensagem</label>
                    <textarea
                      rows={4}
                      required
                      minLength={10}
                      maxLength={2000}
                      value={contactForm.message}
                      onChange={(e) => setContactForm((prev) => ({ ...prev, message: e.target.value }))}
                      placeholder="Escreva sua dúvida sobre o curso, matrícula em grupo ou atendimento acadêmico..."
                      className="w-full rounded-lg border border-[#D6CFC4] bg-[#F9F8F6] px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#5E1914] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={contactSending}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#5E1914] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#45110D] disabled:opacity-60"
                    >
                      <Send className="h-4 w-4" />
                      <span>{contactSending ? 'Enviando...' : 'Enviar Mensagem'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E7E2DA] bg-white py-8">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-6 text-xs text-[#6B7280] sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <IvedLogo size="xs" />
            <p>© {new Date().getFullYear()} IVED — Instituto Vocare de Educação e Desenvolvimento · Marca Editorial Escriba.</p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#institucional" className="hover:text-[#5E1914]">Institucional</a>
            <a href="#catalogo" className="hover:text-[#5E1914]">Catálogo</a>
            <a href="#faq" className="hover:text-[#5E1914]">Perguntas Frequentes</a>
            <a href="#validar" className="hover:text-[#5E1914]">Secretaria Digital</a>
            <a href="#fale-conosco" className="hover:text-[#5E1914]">Fale Conosco</a>
            <button type="button" onClick={onOpenAuth} className="font-semibold text-[#5E1914] hover:underline">
              Portal Acadêmico
            </button>
          </div>
        </div>
      </footer>

      {/* Multi-step Enrollment & Integrated Asaas Payment Modal */}
      {enrollCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div
            ref={enrollModalRef}
            className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#E7E2DA] bg-white shadow-xl"
          >
            {/* Modal Header + Stepper */}
            <div className="sticky top-0 z-10 border-b border-[#E7E2DA] bg-white px-6 py-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <IvedLogo size="xs" framed />
                  <div>
                    <p className="text-xs font-semibold text-[#5E1914]">
                      Matrícula Digital · Área {enrollCourse.area} · {enrollCourse.modality}
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-[#1F2937]">{enrollCourse.title}</h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEnrollCourse(null)}
                  className="rounded-lg p-2 text-[#6B7280] hover:bg-[#F9F8F6] hover:text-[#1F2937]"
                  aria-label="Fechar"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* 3-Step Indicator */}
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  { step: 1 as const, title: '01. Curso e Dados' },
                  { step: 2 as const, title: '02. Endereço e Acesso' },
                  { step: 3 as const, title: '03. Pagamento Asaas' }
                ].map((s) => (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => {
                      if (s.step < enrollStep) setEnrollStep(s.step);
                    }}
                    className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                      enrollStep === s.step
                        ? 'border-[#5E1914] bg-[#5E1914] text-white'
                        : enrollStep > s.step
                          ? 'border-[#C5A059] bg-[#F9F8F6] text-[#5E1914]'
                          : 'border-[#E7E2DA] bg-[#F9F8F6] text-[#6B7280]'
                    }`}
                  >
                    {s.title}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleEnrollSubmit} className="space-y-5 p-6">
              {enrollError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                  {enrollError}
                </div>
              )}

              {/* STEP 1: Course, Cohort & Personal Data */}
              {enrollStep === 1 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#374151]">Curso Livre Selecionado</label>
                      <select
                        value={enrollCourse.id}
                        onChange={(e) => handleSelectCourseInsideModal(Number(e.target.value))}
                        className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3.5 py-2.5 text-sm text-[#1F2937]"
                      >
                        {courses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title} — Área {c.area} ({c.workload_hours}h)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#374151]">Turma Disponível</label>
                      <select
                        value={selectedCohortId}
                        onChange={(e) => setSelectedCohortId(Number(e.target.value))}
                        className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3.5 py-2.5 text-sm text-[#1F2937]"
                      >
                        {enrollCourse.cohorts?.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            {ch.name} ({formatDateBR(ch.start_date)} a {formatDateBR(ch.end_date)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">Nome Completo</label>
                      <input
                        type="text"
                        required
                        placeholder="Nome completo conforme documento"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className="w-full rounded-lg border border-[#D6CFC4] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">CPF</label>
                      <input
                        type="text"
                        required
                        inputMode="numeric"
                        placeholder="000.000.000-00"
                        value={form.cpf}
                        onChange={(e) => setForm({ ...form, cpf: formatCpfInput(e.target.value) })}
                        className="w-full rounded-lg border border-[#D6CFC4] px-3.5 py-2.5 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">RG</label>
                      <input
                        type="text"
                        required
                        placeholder="Número e órgão emissor"
                        value={form.rg}
                        onChange={(e) => setForm({ ...form, rg: e.target.value })}
                        className="w-full rounded-lg border border-[#D6CFC4] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">Data de Nascimento</label>
                      <input
                        type="date"
                        required
                        value={form.birthDate}
                        onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                        className="w-full rounded-lg border border-[#D6CFC4] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">Telefone / WhatsApp</label>
                      <input
                        type="text"
                        required
                        inputMode="tel"
                        placeholder="(00) 90000-0000"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: formatPhoneInput(e.target.value) })}
                        className="w-full rounded-lg border border-[#D6CFC4] px-3.5 py-2.5 font-mono text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Address, Document Upload & Portal Credentials */}
              {enrollStep === 2 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
                    <div className="sm:col-span-2">
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#374151]">CEP</label>
                        {lookingUpCep && <span className="text-[11px] text-[#5E1914]">Buscando...</span>}
                      </div>
                      <input
                        type="text"
                        required
                        inputMode="numeric"
                        autoComplete="postal-code"
                        placeholder="00000-000"
                        value={form.cep}
                        onChange={(e) => handleCepChange(e.target.value)}
                        className="w-full rounded-lg border border-[#D6CFC4] px-3.5 py-2.5 font-mono text-sm"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">Logradouro (Rua / Av.)</label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Rua da Bahia"
                        value={form.street}
                        onChange={(e) => setForm({ ...form, street: e.target.value })}
                        className="w-full rounded-lg border border-[#D6CFC4] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">Número</label>
                      <input
                        type="text"
                        required
                        placeholder="100"
                        value={form.addressNumber}
                        onChange={(e) => setForm({ ...form, addressNumber: e.target.value })}
                        className="w-full rounded-lg border border-[#D6CFC4] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-6">
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">Bairro, Cidade e UF</label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Centro — Belo Horizonte/MG"
                        value={form.neighborhoodCity}
                        onChange={(e) => setForm({ ...form, neighborhoodCity: e.target.value })}
                        className="w-full rounded-lg border border-[#D6CFC4] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 border-t border-[#E7E2DA] pt-4 sm:grid-cols-3">
                    <div className="sm:col-span-1">
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">E-mail para Acesso ao AVA</label>
                      <input
                        type="email"
                        required
                        placeholder="seu@email.com"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className="w-full rounded-lg border border-[#D6CFC4] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">Senha (mín. 6 caracteres)</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        className="w-full rounded-lg border border-[#D6CFC4] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">Confirmar Senha</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={form.confirmPassword}
                        onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                        className="w-full rounded-lg border border-[#D6CFC4] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#374151]">
                      Documento de Identidade / Comprovante (PDF ou Imagem)
                    </label>
                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-[#D6CFC4] bg-[#F9F8F6] px-4 py-2.5 text-xs text-[#4B5563] hover:border-[#5E1914]">
                      <span className="flex items-center gap-2">
                        <Upload className="h-4 w-4 text-[#5E1914]" />
                        <span>{form.documentFileName}</span>
                      </span>
                      <span className="font-semibold text-[#5E1914]">Selecionar arquivo</span>
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setForm({ ...form, documentFileName: file.name });
                        }}
                      />
                    </label>
                  </div>

                  <label className="flex items-start gap-2.5 rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-3 text-xs text-[#374151]">
                    <input
                      type="checkbox"
                      checked={form.acceptedTerms}
                      onChange={(e) => setForm({ ...form, acceptedTerms: e.target.checked })}
                      className="mt-0.5 accent-[#5E1914]"
                    />
                    <span>
                      Declaro que os dados informados são verdadeiros e concordo com o regulamento acadêmico dos Cursos Livres do IVED.
                    </span>
                  </label>
                </div>
              )}

              {/* STEP 3: Integrated Asaas Payment (PIX, Débito, Crédito à Vista & Crédito Parcelado) */}
              {enrollStep === 3 && (
                <div className="space-y-4">
                  {/* Order Summary Strip */}
                  <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#C5A059]/60 bg-[#F9F8F6] p-4 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-xs font-semibold text-[#5E1914]">Resumo da Matrícula · {enrollCourse.title}</p>
                      <p className="mt-0.5 text-xs text-[#4B5563]">
                        {checkoutSummary.label} · {checkoutSummary.detail}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="font-mono text-xl font-semibold text-[#5E1914] tabular-nums">
                        {checkoutSummary.totalLabel}
                      </p>
                    </div>
                  </div>

                  {/* 4 Payment Method Selectors */}
                  <div>
                    <p className="mb-2 text-xs font-semibold text-[#1F2937]">Escolha a Forma de Pagamento (Asaas)</p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      {[
                        {
                          id: 'PIX' as const,
                          title: 'Pix QR Code',
                          sub: `À vista ou ${enrollCourse.installment_count}x mensal`,
                          icon: QrCode
                        },
                        {
                          id: 'DEBIT_CARD' as const,
                          title: 'Cartão de Débito',
                          sub: 'À vista imediato',
                          icon: Landmark
                        },
                        {
                          id: 'CREDIT_CARD_AVISTA' as const,
                          title: 'Crédito à Vista',
                          sub: '1x ou mensalidade',
                          icon: CreditCard
                        },
                        {
                          id: 'CREDIT_CARD_PARCELADO' as const,
                          title: 'Crédito Parcelado',
                          sub: '2x a 5x sem juros',
                          icon: CreditCard
                        }
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const active = paymentChoice === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setPaymentChoice(opt.id)}
                            className={`flex flex-col items-start rounded-lg border p-3 text-left transition-colors ${
                              active
                                ? 'border-[#5E1914] bg-[#5E1914] text-white'
                                : 'border-[#D6CFC4] bg-white text-[#1F2937] hover:border-[#5E1914]'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 text-xs font-semibold">
                              <Icon className="h-3.5 w-3.5 shrink-0" />
                              <span>{opt.title}</span>
                            </div>
                            <span className={`mt-1 text-[11px] ${active ? 'text-white/85' : 'text-[#6B7280]'}`}>
                              {opt.sub}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* PIX Options */}
                  {paymentChoice === 'PIX' && (
                    <div className="rounded-xl border border-[#E7E2DA] bg-[#F9F8F6] p-4 space-y-3">
                      <p className="text-xs font-semibold text-[#1F2937]">Modalidade de Cobrança Pix</p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => setPixPlanMode('recorrente')}
                          className={`rounded-lg border p-3 text-left transition-colors ${
                            pixPlanMode === 'recorrente'
                              ? 'border-[#5E1914] bg-white text-[#1F2937]'
                              : 'border-[#E7E2DA] bg-transparent text-[#6B7280]'
                          }`}
                        >
                          <p className="text-xs font-semibold">
                            Mensalidade Recorrente ({enrollCourse.installment_count}x)
                          </p>
                          <p className="mt-0.5 font-mono text-sm font-semibold text-[#5E1914] tabular-nums">
                            {formatBRL(Math.round(enrollCourse.total_price_cents / enrollCourse.installment_count))}/mês
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPixPlanMode('unico')}
                          className={`rounded-lg border p-3 text-left transition-colors ${
                            pixPlanMode === 'unico'
                              ? 'border-[#5E1914] bg-white text-[#1F2937]'
                              : 'border-[#E7E2DA] bg-transparent text-[#6B7280]'
                          }`}
                        >
                          <p className="text-xs font-semibold">Pix à Vista (Pagamento Único)</p>
                          <p className="mt-0.5 font-mono text-sm font-semibold text-[#5E1914] tabular-nums">
                            {formatBRL(enrollCourse.total_price_cents)}
                          </p>
                        </button>
                      </div>
                      <p className="text-xs text-[#6B7280]">
                        Ao confirmar, o QR Code Pix e o código Copia e Cola serão gerados instantaneamente para pagamento.
                      </p>
                    </div>
                  )}

                  {/* CREDIT CARD À VISTA vs RECORRENTE SUB-OPTION */}
                  {paymentChoice === 'CREDIT_CARD_AVISTA' && (
                    <div className="rounded-xl border border-[#E7E2DA] bg-[#F9F8F6] p-4 space-y-2">
                      <p className="text-xs font-semibold text-[#1F2937]">Tipo de Cobrança no Cartão</p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => setCreditSinglePlan('unico')}
                          className={`rounded-lg border p-3 text-left text-xs font-semibold ${
                            creditSinglePlan === 'unico'
                              ? 'border-[#5E1914] bg-white text-[#5E1914]'
                              : 'border-[#E7E2DA] text-[#6B7280]'
                          }`}
                        >
                          Crédito à Vista (1x) — {formatBRL(enrollCourse.total_price_cents)}
                        </button>
                        <button
                          type="button"
                          onClick={() => setCreditSinglePlan('recorrente')}
                          className={`rounded-lg border p-3 text-left text-xs font-semibold ${
                            creditSinglePlan === 'recorrente'
                              ? 'border-[#5E1914] bg-white text-[#5E1914]'
                              : 'border-[#E7E2DA] text-[#6B7280]'
                          }`}
                        >
                          Assinatura Mensal ({enrollCourse.installment_count}x) —{' '}
                          {formatBRL(Math.round(enrollCourse.total_price_cents / enrollCourse.installment_count))}/mês
                        </button>
                      </div>
                    </div>
                  )}

                  {/* CREDIT CARD PARCELADO SELECTOR */}
                  {paymentChoice === 'CREDIT_CARD_PARCELADO' && (
                    <div className="rounded-xl border border-[#E7E2DA] bg-[#F9F8F6] p-4">
                      <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]">
                        Quantidade de Parcelas no Cartão de Crédito (Sem Juros)
                      </label>
                      <select
                        value={cardInstallments}
                        onChange={(e) => setCardInstallments(Number(e.target.value))}
                        className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3.5 py-2.5 font-mono text-xs font-semibold text-[#1F2937]"
                      >
                        {[2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n}x de {formatBRL(Math.round(enrollCourse.total_price_cents / n))} (Total{' '}
                            {formatBRL(enrollCourse.total_price_cents)} sem juros)
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* CARD DETAILS FORM (DEBIT_CARD, CREDIT_CARD_AVISTA, CREDIT_CARD_PARCELADO) */}
                  {paymentChoice !== 'PIX' && (
                    <div className="space-y-4 rounded-xl border border-[#E7E2DA] bg-[#F9F8F6] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1F2937]">
                          <Lock className="h-3.5 w-3.5 text-[#5E1914]" />
                          <span>
                            {paymentChoice === 'DEBIT_CARD'
                              ? 'Dados do Cartão de Débito (Gateway Asaas)'
                              : 'Dados do Cartão de Crédito (Gateway Asaas)'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 rounded-md border border-[#D6CFC4] bg-white p-0.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => setCardCheckoutMode('transparent')}
                            className={`rounded px-2.5 py-1 font-semibold ${
                              cardCheckoutMode === 'transparent' ? 'bg-[#5E1914] text-white' : 'text-[#4B5563]'
                            }`}
                          >
                            Pagar Agora
                          </button>
                          <button
                            type="button"
                            onClick={() => setCardCheckoutMode('link')}
                            className={`rounded px-2.5 py-1 font-semibold ${
                              cardCheckoutMode === 'link' ? 'bg-[#5E1914] text-white' : 'text-[#4B5563]'
                            }`}
                          >
                            Gerar Link Asaas
                          </button>
                        </div>
                      </div>

                      {cardCheckoutMode === 'transparent' ? (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-xs font-medium text-[#374151]">
                              Nome Impresso no Cartão
                            </label>
                            <input
                              type="text"
                              placeholder="NOME DO TITULAR"
                              value={cardForm.holderName}
                              onChange={(e) => setCardForm({ ...cardForm, holderName: e.target.value.toUpperCase() })}
                              className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3.5 py-2 text-xs uppercase"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <div className="mb-1 flex items-center justify-between">
                              <label className="text-xs font-medium text-[#374151]">Número do Cartão</label>
                              {cardBrand && (
                                <span className="font-mono text-[11px] font-semibold text-[#5E1914]">{cardBrand}</span>
                              )}
                            </div>
                            <input
                              type="text"
                              inputMode="numeric"
                              placeholder="0000 0000 0000 0000"
                              value={cardForm.number}
                              onChange={(e) => setCardForm({ ...cardForm, number: formatCardNumberInput(e.target.value) })}
                              className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3.5 py-2 font-mono text-xs"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-medium text-[#374151]">Validade (MM/AA)</label>
                            <input
                              type="text"
                              inputMode="numeric"
                              placeholder="MM/AA"
                              value={cardForm.expiry}
                              onChange={(e) => setCardForm({ ...cardForm, expiry: formatCardExpiryInput(e.target.value) })}
                              className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3.5 py-2 font-mono text-xs"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-medium text-[#374151]">CVV</label>
                            <input
                              type="password"
                              inputMode="numeric"
                              maxLength={4}
                              placeholder="000"
                              value={cardForm.ccv}
                              onChange={(e) =>
                                setCardForm({ ...cardForm, ccv: e.target.value.replace(/\D/g, '').slice(0, 4) })
                              }
                              className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3.5 py-2 font-mono text-xs"
                            />
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs leading-relaxed text-[#4B5563]">
                          Será gerado um link seguro de checkout hospedado no Asaas para inserção posterior do cartão e liberação da fatura.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Modal Footer Navigation */}
              <div className="flex items-center justify-between border-t border-[#E7E2DA] pt-4">
                {enrollStep > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEnrollError(null);
                      setEnrollStep((prev) => (prev === 3 ? 2 : 1));
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CFC4] px-4 py-2.5 text-xs font-semibold text-[#374151] hover:bg-[#F9F8F6]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Voltar</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEnrollCourse(null)}
                    className="rounded-lg border border-[#D6CFC4] px-4 py-2.5 text-xs font-semibold text-[#374151] hover:bg-[#F9F8F6]"
                  >
                    Cancelar
                  </button>
                )}

                {enrollStep < 3 ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (enrollStep === 1 && validateStep1()) setEnrollStep(2);
                      else if (enrollStep === 2 && validateStep2()) setEnrollStep(3);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1914] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#45110D]"
                  >
                    <span>Próxima Etapa</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={enrolling}
                    className="rounded-lg bg-[#5E1914] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#45110D] disabled:opacity-60"
                  >
                    {enrolling
                      ? 'Processando Matrícula no Asaas...'
                      : paymentChoice === 'PIX'
                        ? 'Finalizar Matrícula e Gerar Pix'
                        : cardCheckoutMode === 'transparent'
                          ? 'Finalizar Matrícula e Pagar Agora'
                          : 'Finalizar Matrícula e Gerar Link Asaas'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Checkout / Receipt Modal immediately after enrollment */}
      <PixCheckoutModal
        fatura={createdFatura}
        onClose={() => {
          setCreatedFatura(null);
          if (enrolledUser) {
            onEnrolledAndAuthenticated(enrolledUser);
          }
        }}
        onUpdated={(updated) => setCreatedFatura(updated)}
      />
    </div>
  );
};
