'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="navbar-header" role="banner">
      <nav className="navbar-container" aria-label="Navegación principal">
        {/* Logo y título */}
        <Link href="/" className="navbar-brand" aria-label="Inicio - Alerta Sismo Venezuela">
          <span className="navbar-icon" aria-hidden="true">🆘</span>
          <div className="navbar-title-group">
            <span className="navbar-title">Alerta Sismo</span>
            <span className="navbar-subtitle">Venezuela · Registro de Afectados</span>
          </div>
        </Link>

        {/* Estado de emergencia - Badge */}
        <div className="navbar-status" role="status" aria-live="polite">
          <span className="status-dot" aria-hidden="true"></span>
          <span className="status-text">Emergencia Activa</span>
        </div>

        {/* Links de navegación - Desktop */}
        <ul className="navbar-links" role="list">
          <li>
            <Link href="/reportar" className="nav-link nav-link-primary" id="nav-reportar">
              Reportar Persona
            </Link>
          </li>
          <li>
            <Link href="/buscar" className="nav-link" id="nav-buscar">
              Buscar
            </Link>
          </li>
          <li>
            <Link href="/refugios" className="nav-link" id="nav-refugios">
              Refugios
            </Link>
          </li>
          <li>
            <Link href="/ayuda" className="nav-link" id="nav-ayuda">
              Ayuda
            </Link>
          </li>
        </ul>

        {/* Botón hamburguesa - Mobile */}
        <button
          className="navbar-hamburger"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          id="hamburger-btn"
        >
          <span className={`hamburger-line ${menuOpen ? 'line-open-1' : ''}`}></span>
          <span className={`hamburger-line ${menuOpen ? 'line-open-2' : ''}`}></span>
          <span className={`hamburger-line ${menuOpen ? 'line-open-3' : ''}`}></span>
        </button>
      </nav>

      {/* Menú móvil */}
      {menuOpen && (
        <div id="mobile-menu" className="mobile-menu" role="navigation" aria-label="Menú móvil">
          <ul role="list" className="mobile-menu-list">
            <li>
              <Link
                href="/reportar"
                className="mobile-nav-link mobile-nav-primary"
                onClick={() => setMenuOpen(false)}
                id="mobile-nav-reportar"
              >
                🆘 Reportar Persona Desaparecida
              </Link>
            </li>
            <li>
              <Link
                href="/buscar"
                className="mobile-nav-link"
                onClick={() => setMenuOpen(false)}
                id="mobile-nav-buscar"
              >
                🔍 Buscar Persona
              </Link>
            </li>
            <li>
              <Link
                href="/refugios"
                className="mobile-nav-link"
                onClick={() => setMenuOpen(false)}
                id="mobile-nav-refugios"
              >
                🏠 Ver Refugios
              </Link>
            </li>
            <li>
              <Link
                href="/ayuda"
                className="mobile-nav-link"
                onClick={() => setMenuOpen(false)}
                id="mobile-nav-ayuda"
              >
                ℹ️ Cómo Ayudar
              </Link>
            </li>
          </ul>
          {/* Línea de emergencia en menú móvil */}
          <div className="mobile-emergency-bar">
            <a href="tel:911" className="emergency-call-btn" id="emergency-call-mobile">
              📞 Línea de emergencias: <strong>911</strong>
            </a>
          </div>
        </div>
      )}
    </header>
  )
}
