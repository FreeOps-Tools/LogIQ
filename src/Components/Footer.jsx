import { FiHeart } from "react-icons/fi";

function Footer() {
  return (
    <footer className="app-footer">
      <a className="app-footer__brand" href="/" aria-label="LogIQ home">
        <img src="/logiq.svg" alt="" width={24} height={24} />
        <span>LogIQ</span>
      </a>

      <div className="app-footer__community">
        <p className="app-footer__credit">
          Made with <FiHeart aria-label="love" /> by{" "}
          <a href="https://github.com/FreeOps-Tools" target="_blank" rel="noreferrer">
            the FreeOps Tools community
          </a>
        </p>
        <span className="app-footer__tagline">Open-source GenAI observability, built on OpenTelemetry.</span>
      </div>

      <nav aria-label="Project repositories">
        <a href="https://github.com/FreeOps-Tools/LogIQ" target="_blank" rel="noreferrer">Frontend</a>
        <a href="https://github.com/FreeOps-Tools/api" target="_blank" rel="noreferrer">API</a>
      </nav>
    </footer>
  );
}

export default Footer;
