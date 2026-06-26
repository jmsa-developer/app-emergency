import Link from "next/link";

export default function Home() {
  return (
    <div className="main-container">
      {/* === SECCIÓN HÉROE === */}
      <section className="hero-section animate-fade-in-up" aria-labelledby="hero-heading">
        <div className="hero-badge" role="alert" aria-live="assertive">
          <span aria-hidden="true">🔴</span>
          Alerta de Emergencia Nacional
        </div>

        <h1 className="hero-title" id="hero-heading">
          Coordinación de{" "}
          <span className="hero-title-highlight">Afectados</span>
          <br />
          por el Sismo
        </h1>

        <p className="hero-description">
          Plataforma unificada para reportar personas desaparecidas, buscar
          familiares y encontrar refugios disponibles en tiempo real.
        </p>

        <div className="hero-actions">
          <Link
            href="/reportar"
            className="btn-primary"
            id="cta-reportar-persona"
            aria-label="Reportar una persona desaparecida o afectada"
          >
            <span aria-hidden="true">🆘</span>
            Reportar Persona
          </Link>
          <Link
            href="/buscar"
            className="btn-secondary"
            id="cta-buscar-persona"
            aria-label="Buscar una persona afectada en la base de datos"
          >
            <span aria-hidden="true">🔍</span>
            Buscar Persona
          </Link>
        </div>
      </section>

      {/* === BANNER DE EMERGENCIA === */}
      <section className="emergency-banner animate-fade-in-up delay-100" aria-label="Información de emergencia">
        <span className="emergency-banner-icon" aria-hidden="true">⚠️</span>
        <div className="emergency-banner-content">
          <p className="emergency-banner-title">Si estás en peligro inmediato</p>
          <p className="emergency-banner-text">
            Llama a los servicios de emergencia:{" "}
            <a href="tel:911" className="emergency-call-link" id="emergency-phone-hero">
              📞 911
            </a>
            {" · "}
            <a href="tel:0800CICPC" className="emergency-call-link" id="emergency-cicpc-hero">
              CICPC
            </a>
          </p>
        </div>
      </section>

      {/* === ESTADÍSTICAS EN TIEMPO REAL === */}
      <section
        className="animate-fade-in-up delay-200"
        aria-label="Estadísticas de afectados"
        aria-live="polite"
      >
        <div className="stats-grid" role="list">
          <div className="stat-card" role="listitem">
            <div className="stat-value" id="stat-reportados">—</div>
            <div className="stat-label">Reportados</div>
          </div>
          <div className="stat-card" role="listitem">
            <div className="stat-value" id="stat-encontrados">—</div>
            <div className="stat-label">Encontrados</div>
          </div>
          <div className="stat-card" role="listitem">
            <div className="stat-value" id="stat-refugios">—</div>
            <div className="stat-label">Refugios</div>
          </div>
        </div>
      </section>

      {/* === ACCIONES PRINCIPALES === */}
      <section className="features-section animate-fade-in-up delay-300" aria-labelledby="features-heading">
        <h2 className="section-title" id="features-heading">¿Qué necesitas hacer?</h2>

        <nav className="features-grid" aria-label="Acciones disponibles">
          <Link href="/reportar" className="feature-card" id="feature-card-reportar">
            <span className="feature-icon" aria-hidden="true">📋</span>
            <div className="feature-content">
              <h3 className="feature-title">Reportar Desaparecido</h3>
              <p className="feature-desc">
                Registra datos de una persona de la que no tienes noticias
                desde el sismo.
              </p>
            </div>
            <span className="feature-arrow" aria-hidden="true">›</span>
          </Link>

          <Link href="/buscar" className="feature-card" id="feature-card-buscar">
            <span className="feature-icon" aria-hidden="true">🔍</span>
            <div className="feature-content">
              <h3 className="feature-title">Buscar en el Registro</h3>
              <p className="feature-desc">
                Consulta si un familiar o conocido fue reportado o trasladado.
              </p>
            </div>
            <span className="feature-arrow" aria-hidden="true">›</span>
          </Link>

          <Link href="/refugios" className="feature-card" id="feature-card-refugios">
            <span className="feature-icon" aria-hidden="true">🏠</span>
            <div className="feature-content">
              <h3 className="feature-title">Ver Refugios</h3>
              <p className="feature-desc">
                Localiza centros de atención y refugios habilitados cerca de ti.
              </p>
            </div>
            <span className="feature-arrow" aria-hidden="true">›</span>
          </Link>

          <Link href="/ayuda" className="feature-card" id="feature-card-ayuda">
            <span className="feature-icon" aria-hidden="true">🤝</span>
            <div className="feature-content">
              <h3 className="feature-title">Cómo Ayudar</h3>
              <p className="feature-desc">
                Información para voluntarios y donaciones de ayuda humanitaria.
              </p>
            </div>
            <span className="feature-arrow" aria-hidden="true">›</span>
          </Link>
        </nav>
      </section>
    </div>
  );
}
