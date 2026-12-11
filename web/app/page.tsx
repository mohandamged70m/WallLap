import { DataErrorState } from "../components/data-error-state";
import { PageShell } from "../components/page-shell";
import { SessionList } from "../components/session-list";
import { DataError, loadSessionIndex } from "../lib/data";
import type { SessionIndex } from "../lib/contract";

const channels = ["Speed", "Throttle", "Brake", "Gear"];

export default async function Home() {
  let index: SessionIndex | null = null;
  let errorMessage: string | null = null;

  try {
    index = await loadSessionIndex();
  } catch (error) {
    errorMessage =
      error instanceof DataError
        ? error.message
        : "An unexpected error stopped the prepared data from loading.";
  }

  return (
    <PageShell>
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

      <section className="prepared-sessions" aria-labelledby="sessions-title">
        <div className="section-heading">
          <p className="section-kicker">Project-owned data</p>
          <h2 id="sessions-title">Prepared sessions</h2>
          <p>
            Each comparison is generated and validated by the pipeline before it
            appears here.
          </p>
        </div>

        {errorMessage !== null ? (
          <DataErrorState message={errorMessage} />
        ) : index !== null ? (
          <SessionList index={index} />
        ) : null}
      </section>
    </PageShell>
  );
}
