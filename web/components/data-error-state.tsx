import Link from "next/link";

export function DataErrorState({
  message,
  headingLevel = "h2",
}: {
  message: string;
  headingLevel?: "h1" | "h2";
}) {
  const Heading = headingLevel;

  return (
    <section className="state-panel" role="alert" aria-labelledby="error-title">
      <p className="section-kicker">Prepared data</p>
      <Heading id="error-title">Comparison data unavailable</Heading>
      <p>{message}</p>
      <p>
        The website only reads project-owned JSON. Run{" "}
        <code>npm run process</code> in the pipeline, then reload this page.
      </p>
      <p>
        <Link className="text-link" href="/">
          Back to prepared sessions
        </Link>
      </p>
    </section>
  );
}
