const channels = ["Speed", "Throttle", "Brake", "Gear"];

export default function Home() {
  return (
    <div className="site-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="masthead">
        <p className="masthead-label">Lap comparison</p>
        <p className="project-status">Unofficial project</p>
      </header>

      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <h1 id="hero-title">
              F1
              <br />
              Lap Duel
            </h1>
            <p className="hero-description">
              Compare two drivers&apos; fastest valid laps. See where the gap
              changes around the circuit.
            </p>
          </div>

          <aside className="channel-panel" aria-label="Telemetry channels">
            <ul className="channel-list">
              {channels.map((channel) => (
                <li className="channel-item" key={channel}>
                  <span className="channel-rule" aria-hidden="true" />
                  <span>{channel}</span>
                </li>
              ))}
            </ul>
          </aside>
        </section>
      </main>

      <footer className="site-footer">
        <p>This is an unofficial project, not affiliated with Formula 1.</p>
      </footer>
    </div>
  );
}
