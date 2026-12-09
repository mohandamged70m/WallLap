import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Home from "../app/page";

describe("home page", () => {
  it("renders the project identity, telemetry channels, and disclaimer", () => {
    const markup = renderToStaticMarkup(createElement(Home));

    expect(markup).toContain('<main id="main">');
    expect(markup).toContain('<h1 id="hero-title">');
    expect(markup).toContain("F1");
    expect(markup).toContain("Lap Duel");
    expect(markup).toContain('aria-label="Telemetry channels"');
    expect(markup).toContain("not affiliated with Formula 1");
  });
});
