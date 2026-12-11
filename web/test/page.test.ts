import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DataErrorState } from "../components/data-error-state";
import { SessionList } from "../components/session-list";
import type { SessionIndex } from "../lib/contract";

const index: SessionIndex = {
  schemaVersion: 1,
  sessions: [
    {
      year: 2024,
      event: "monaco",
      eventName: "Monaco Grand Prix",
      type: "Q",
      sessionName: "Qualifying",
      drivers: ["NOR", "VER"],
      duelPath: "2024/monaco/duel/NOR-VER-Q.json",
    },
  ],
};

describe("prepared session list", () => {
  it("links a published session to its duel page", () => {
    const markup = renderToStaticMarkup(
      createElement(SessionList, { index }),
    );

    expect(markup).toContain("Monaco Grand Prix");
    expect(markup).toContain("Qualifying");
    expect(markup).toContain("NOR vs VER");
    expect(markup).toContain('href="/duel/2024-monaco-q"');
  });

  it("shows an empty state instead of a broken link", () => {
    const markup = renderToStaticMarkup(
      createElement(SessionList, {
        index: { schemaVersion: 1, sessions: [] },
      }),
    );

    expect(markup).toContain("No sessions yet");
    expect(markup).toContain("npm run process");
  });
});

describe("data error state", () => {
  it("announces the failure and explains how to recover", () => {
    const markup = renderToStaticMarkup(
      createElement(DataErrorState, {
        message: "The prepared session index does not match the expected shape.",
      }),
    );

    expect(markup).toContain('role="alert"');
    expect(markup).toContain("does not match the expected shape");
    expect(markup).toContain("npm run process");
    expect(markup).toContain("Back to prepared sessions");
  });
});
