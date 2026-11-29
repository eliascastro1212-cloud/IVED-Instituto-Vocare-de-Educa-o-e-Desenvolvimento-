import React from 'react';
import { BookOpen, Compass, Eye, Feather, ScrollText, Target } from 'lucide-react';
import { IvedLogo } from './IvedLogo';

const DOCTRINAL_POINTS = [
  {
    title: 'Autoridade das Escrituras',
    text: 'Cremos nas Escrituras Sagradas (Antigo e Novo Testamento) como Palavra de Deus inspirada, inerrante em seus autógrafos e regra suprema de fé, doutrina e prática cristã.'
  },
  {
    title: 'Deus Triúno',
    text: 'Cremos em um só Deus eterno, criador e sustentador de todas as coisas, que subsiste eternamente em três pessoas distintas: Pai, Filho e Espírito Santo.'
  },
  {
    title: 'A Pessoa e a Obra de Cristo',
    text: 'Cremos na plena divindade e plena humanidade de Jesus Cristo, em Seu nascimento virginal, vida sem pecado, morte vicária e expiatória na cruz, ressurreição corporal, ascensão, senhorio presente e retorno glorioso.'
  },
  {
    title: 'Salvação pela Graça',
    text: 'Cremos que a salvação é dom gratuito de Deus pela graça, mediante a fé em Jesus Cristo, produzindo regeneração pelo Espírito Santo e vida transformada em obediência.'
  },
  {
    title: 'Igreja, Vocação e Serviço',
    text: 'Cremos na Igreja de Cristo como comunidade dos redimidos chamada à adoração, ao ensino fiel, à integridade institucional e ao serviço responsável no mundo.'
  }
];

export const InstitutionalSection: React.FC = () => {
  return (
    <section id="institucional" className="mx-auto max-w-[1200px] px-6 py-12">
      <div className="rounded-xl border border-[#E7E2DA] bg-white p-8 md:p-10">
        {/* Top Editorial Masthead */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#E7E2DA] pb-8 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-4">
              <IvedLogo size="sm" framed />
              <div>
                <p className="text-xs font-semibold tracking-wider text-[#5E1914] uppercase">
                  Identidade Institucional · Marca Editorial Escriba
                </p>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  Instituto Vocare de Educação e Desenvolvimento · Direção Acadêmica: Dr. Prof. Elias dos Santos Castro
                </p>
              </div>
            </div>

            <h2
              className="font-display mt-5 text-3xl leading-tight font-semibold text-[#1F2937] sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Conhecimento, formação e excelência a serviço da Igreja e da liderança cristã.
            </h2>
          </div>

          <div className="shrink-0 rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] px-5 py-3.5 text-left lg:text-right">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#5E1914] lg:justify-end">
              <Feather className="h-3.5 w-3.5 text-[#C5A059]" />
              <span>Selo Editorial Escriba</span>
            </div>
            <p className="mt-1 text-xs text-[#4B5563]">
              Apostilas autorais · Matriz em 8 módulos sequenciais
            </p>
          </div>
        </div>

        {/* Quem Somos & Filosofia */}
        <div className="mt-8 grid grid-cols-1 gap-8 border-b border-[#E7E2DA] pb-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-6">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#5E1914] uppercase">
              <BookOpen className="h-4 w-4 text-[#C5A059]" />
              <span>Quem Somos</span>
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#1F2937]">
              IVED — Instituto Vocare de Educação e Desenvolvimento
            </h3>
            <p className="text-sm leading-relaxed text-[#4B5563]">
              O IVED é uma instituição de ensino dedicada à formação teológica sólida e à capacitação jurídica aplicada para igrejas, ministérios e lideranças cristãs. Articulado à marca editorial <strong>Escriba</strong>, o instituto une pesquisa bíblico-teológica, rigor normativo e produção didática autoral em ambiente virtual estruturado.
            </p>
            <p className="text-sm leading-relaxed text-[#4B5563]">
              Sob a direção acadêmica do <strong>Dr. Prof. Elias dos Santos Castro</strong>, cada programa de 30 horas é organizado em oito módulos progressivos com apostilas digitais, videoaulas, fóruns temáticos e avaliações individuais por módulo.
            </p>
          </div>

          <div className="space-y-3 lg:col-span-6">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#5E1914] uppercase">
              <Compass className="h-4 w-4 text-[#C5A059]" />
              <span>Filosofia do IVED</span>
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#1F2937]">
              Rigor conceitual com aplicabilidade ministerial
            </h3>
            <p className="text-sm leading-relaxed text-[#4B5563]">
              Entendemos que fé e razão caminhando juntas fortalecem a igreja local. Por isso, nossa metodologia recusa tanto o academicismo distante da vida comunitária quanto o improviso sem fundamento bíblico ou administrativo.
            </p>
            <p className="text-sm leading-relaxed text-[#4B5563]">
              O avanço modular sequencial assegura que o discente leia o material didático, acompanhe as videoaulas, dialogue no fórum e comprove a assimilação em avaliação objetiva antes de prosseguir para o módulo seguinte.
            </p>
          </div>
        </div>

        {/* Visão & Missão */}
        <div className="mt-8 grid grid-cols-1 gap-6 border-b border-[#E7E2DA] pb-8 md:grid-cols-2">
          <div className="rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-6">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#5E1914] uppercase">
              <Eye className="h-4 w-4 text-[#C5A059]" />
              <span>Visão</span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#374151]">
              Ser referência nacional em educação continuada cristã e gestão eclesiástica responsável, formando líderes bíblica e tecnicamente preparados para servir com fidelidade, transparência e excelência em todo o Brasil e na lusofonia.
            </p>
          </div>

          <div className="rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-6">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#5E1914] uppercase">
              <Target className="h-4 w-4 text-[#C5A059]" />
              <span>Missão</span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#374151]">
              Oferecer cursos livres on-line com curadoria editorial Escriba, apostilas claras, acompanhamento docente e avaliação contínua por módulo, promovendo conhecimento acessível, formação integral e excelência prática na teologia e no direito aplicado às organizações religiosas.
            </p>
          </div>
        </div>

        {/* No que cremos */}
        <div className="mt-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#5E1914] uppercase">
                <ScrollText className="h-4 w-4 text-[#C5A059]" />
                <span>Confissão Institucional</span>
              </div>
              <h3 className="font-display mt-1 text-2xl font-semibold text-[#1F2937]">No que cremos</h3>
            </div>
            <p className="text-xs text-[#6B7280]">
              Princípios teológicos históricos que orientam nossa vocação educacional
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {DOCTRINAL_POINTS.map((point, idx) => (
              <div
                key={point.title}
                className="rounded-lg border border-[#E7E2DA] bg-[#FCFBF9] p-5"
              >
                <p className="font-mono text-[11px] font-semibold text-[#9A742B] tabular-nums">
                  {String(idx + 1).padStart(2, '0')} · PRINCÍPIO
                </p>
                <h4 className="mt-1 text-sm font-semibold text-[#1F2937]">{point.title}</h4>
                <p className="mt-2 text-xs leading-relaxed text-[#4B5563]">{point.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
