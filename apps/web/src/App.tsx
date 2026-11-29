const features = [
  { icon: "▤", title: "Meus cursos", detail: "Acesse suas formações e acompanhe seu progresso." },
  { icon: "▣", title: "Sala virtual", detail: "Encontre aulas, materiais e conteúdos de aprendizagem." },
  { icon: "✓", title: "Atividades", detail: "Consulte tarefas, avaliações e prazos." },
  { icon: "▧", title: "Vida acadêmica", detail: "Acompanhe notas, frequência e documentos." },
];

export default function App() {
  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="IVED página inicial">
          <span className="brand-mark">V</span>
          <span><strong>IVED</strong><small>INSTITUTO VOCARE</small></span>
        </a>
        <nav aria-label="Navegação principal">
          <a href="#sobre">O Instituto</a><a href="#recursos">Ambiente acadêmico</a>
        </nav>
        <a className="login-link" href="#acesso">Acessar portal <span>↗</span></a>
      </header>

      <section className="hero" id="sobre">
        <div className="hero-copy">
          <span className="eyebrow"><i /> EDUCAÇÃO • DESENVOLVIMENTO • EXCELÊNCIA</span>
          <h1>Seu conhecimento.<br /><em>Novos caminhos.</em></h1>
          <p>Um ambiente de aprendizagem pensado para conectar você ao conhecimento, acompanhar sua jornada acadêmica e ampliar suas possibilidades.</p>
          <div className="hero-actions">
            <a className="button button-primary" href="#acesso">Entrar no ambiente <span>→</span></a>
            <a className="text-link" href="#recursos">Conheça o portal</a>
          </div>
        </div>
        <div className="hero-art" aria-label="Elemento gráfico abstrato institucional">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="monogram">V<span>.</span></div>
          <div className="art-caption">CONHECIMENTO QUE<br />TRANSFORMA</div>
          <div className="art-index">01 / IVED</div>
        </div>
      </section>

      <section className="access-section" id="acesso">
        <div><span className="eyebrow">ÁREA ACADÊMICA</span><h2>Uma jornada de aprendizagem<br />em um só lugar.</h2></div>
        <div className="access-card">
          <div className="card-icon">↗</div>
          <div><strong>Portal do aluno</strong><p>Entre para acessar seus cursos, aulas e atividades.</p></div>
          <span className="coming-soon">ACESSO EM CONFIGURAÇÃO</span>
        </div>
      </section>

      <section className="features" id="recursos">
        <div className="section-heading"><span className="eyebrow">SUA EXPERIÊNCIA</span><h2>Recursos para avançar.</h2></div>
        <div className="feature-grid">{features.map((item) => <article className="feature-card" key={item.title}><span>{item.icon}</span><h3>{item.title}</h3><p>{item.detail}</p></article>)}</div>
      </section>

      <footer><a className="brand footer-brand" href="/"><span className="brand-mark">V</span><span><strong>IVED</strong><small>INSTITUTO VOCARE</small></span></a><p>Instituto Vocare de Educação e Desenvolvimento</p><small>© {new Date().getFullYear()} IVED. Todos os direitos reservados.</small></footer>
    </main>
  );
}