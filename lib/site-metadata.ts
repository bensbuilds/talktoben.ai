/** Share tags, the canonical home URL, and embed indexing for the public site. */

import type { Metadata } from "next";

/** Live origin used in canonical and Open Graph URLs. */
export const SITE_ORIGIN = "https://talktoben.ai";

/** Product name used in nested title templates and Open Graph site name. */
export const SITE_NAME = "TalkToBen";

/** Current document title. */
export const SITE_TITLE = "talktoben.ai - Chat with Ben’s AI";

/** Current search and share summary. */
export const SITE_DESCRIPTION =
  "Explore my engineering experience, projects, and technical background through an interactive AI-powered portfolio.";

/** Canonical URL for the indexable home page. Query variants collapse to this. */
export const SITE_CANONICAL_URL = `${SITE_ORIGIN}/`;

/** Portrait used as the Open Graph and Twitter preview image. */
export const SITE_PORTRAIT = {
  url: "/images/portraits/portrait.jpg",
  alt: "Portrait of Benjamin Gregg",
  width: 400,
  height: 400,
} as const;

/** Root metadata for the site chrome, share cards, and default title. */
export const siteMetadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: SITE_TITLE,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_CANONICAL_URL,
    siteName: SITE_NAME,
    images: [SITE_PORTRAIT],
  },
  twitter: {
    card: "summary",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [SITE_PORTRAIT.url],
  },
};

/** Home page metadata. Points crawlers at the clean `/` URL. */
export const homeMetadata: Metadata = {
  alternates: {
    canonical: SITE_CANONICAL_URL,
  },
};

/** Keep the iframe route out of search results. */
export const embedMetadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};
