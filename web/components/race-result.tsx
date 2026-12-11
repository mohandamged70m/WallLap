import type { RaceResultFile, RecapFile } from "../lib/contract";

function formatPoints(points: number): string {
  return Number.isInteger(points) ? String(points) : String(points);
}

export function RaceResult({
  result,
  recap,
}: {
  result: RaceResultFile;
  recap: RecapFile;
}) {
  const fastestHolder = result.results.find(
    (entry) => entry.fastestLap?.rank === 1,
  );

  return (
    <article className="race-report" aria-labelledby="race-title">
      <p className="section-kicker">
        {result.year} {result.eventName} · Round {result.round} · {result.date}
      </p>
      <h1 id="race-title">{result.eventName} race result</h1>
      <p className="comparison-summary">
        Final classification at {result.circuitName}, loaded from the
        validated project-owned result file. The Arabic recap below is
        generated in the pipeline from these facts only.
      </p>

      <section className="chart-card" aria-labelledby="classification-title">
        <div className="chart-heading">
          <h3 id="classification-title">Final classification</h3>
          {fastestHolder?.fastestLap ? (
            <p className="chart-unit">
              Fastest lap: {fastestHolder.driverName} ({fastestHolder.code}){" "}
              {fastestHolder.fastestLap.time} on lap{" "}
              {fastestHolder.fastestLap.lap}
            </p>
          ) : null}
        </div>
        <div className="table-wrap data-table" dir="ltr">
          <table>
            <caption>
              Race finishing order with grid position, laps completed, status,
              points, and gap to the winner. The winner row shows the total
              race time.
            </caption>
            <thead>
              <tr>
                <th scope="col">Pos</th>
                <th scope="col">Driver</th>
                <th scope="col">Constructor</th>
                <th scope="col">Grid</th>
                <th scope="col">Laps</th>
                <th scope="col">Status</th>
                <th scope="col">Points</th>
                <th scope="col">Gap / time</th>
                <th scope="col">Fastest lap</th>
              </tr>
            </thead>
            <tbody>
              {result.results.map((entry) => (
                <tr key={entry.code}>
                  <th scope="row">{entry.position}</th>
                  <td>
                    {entry.driverName} ({entry.code})
                  </td>
                  <td>{entry.constructorName}</td>
                  <td>{entry.grid === 0 ? "Pit lane" : entry.grid}</td>
                  <td>{entry.laps}</td>
                  <td>{entry.status}</td>
                  <td>{formatPoints(entry.points)}</td>
                  <td>{entry.timeText ?? "—"}</td>
                  <td>
                    {entry.fastestLap
                      ? `${entry.fastestLap.time} (lap ${entry.fastestLap.lap})`
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="chart-card recap-card" aria-labelledby="recap-title">
        <div className="chart-heading">
          <h2 id="recap-title" className="recap-heading">
            الخلاصة بالعربية
          </h2>
        </div>
        <div dir="rtl" lang="ar" className="recap-ar">
          {recap.paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
        <p className="recap-meta">
          Generated once in the pipeline from validated race facts · template
          v{recap.templateVersion} · {recap.eventName}
        </p>
      </section>
    </article>
  );
}
