import { describe, expect, it } from "vitest";
import {
  embedMetadata,
  homeMetadata,
  SITE_CANONICAL_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_ORIGIN,
  SITE_PORTRAIT,
  SITE_TITLE,
  siteMetadata,
} from "@/lib/site-metadata";

describe("site metadata", () => {
  it("keeps the current title and description on share cards", () => {
    expect(siteMetadata.metadataBase).toEqual(new URL(SITE_ORIGIN));
    expect(siteMetadata.title).toEqual({
      default: SITE_TITLE,
      template: `%s · ${SITE_NAME}`,
    });
    expect(siteMetadata.description).toBe(SITE_DESCRIPTION);
    expect(siteMetadata.openGraph).toMatchObject({
      type: "website",
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      url: SITE_CANONICAL_URL,
      images: [SITE_PORTRAIT],
    });
    expect(siteMetadata.twitter).toMatchObject({
      card: "summary",
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      images: [SITE_PORTRAIT.url],
    });
  });

  it("canonicalizes the home page and noindexes the embed", () => {
    expect(homeMetadata.alternates).toEqual({ canonical: SITE_CANONICAL_URL });
    expect(embedMetadata.robots).toEqual({ index: false, follow: false });
  });
});
