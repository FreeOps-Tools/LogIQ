function Footer() {
  return (
    <footer className="app-footer">
      <a className="app-footer__brand" href="/">
        <img src="/logiq.svg" alt="" width={24} height={24} />
        <span>LogIQ</span>
      </a>
      <p>Open-source GenAI observability, built on OpenTelemetry.</p>
      <nav aria-label="Project repositories">
        <a href="https://github.com/FreeOps-Tools/LogIQ" target="_blank" rel="noreferrer">Frontend</a>
        <a href="https://github.com/FreeOps-Tools/api" target="_blank" rel="noreferrer">API</a>
      </nav>
    </footer>
  );
}

export default Footer;
