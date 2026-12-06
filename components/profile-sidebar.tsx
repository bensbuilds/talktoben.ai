"use client";

import Image from "next/image";
import { type CSSProperties, type ComponentType } from "react";
import { Download, FileText, Globe, Mail, MapPin, Phone } from "lucide-react";
import { cn } from "cn";
import type { Profile } from "@/lib/profile";

type ProfileSidebarProps = {
  profile: Profile;
  /** `rail` = compact column beside chat; `page` = wider stacked layout. */
  variant?: "rail" | "page";
};

type IconProps = {
  className?: string;
  style?: CSSProperties;
  "aria-hidden"?: boolean | "true" | "false";
};

type ChipLink = {
  key: string;
  label: string;
  title: string;
  href: string;
  icon: ComponentType<IconProps>;
  /** False when the profile has no value for this link yet; the chip shows "(soon)" and is not a link. */
  enabled: boolean;
  color: string;
  /** Set for file downloads: the name the browser saves the file under. */
  downloadName?: string;
};

// Assumes US numbers: a bare 10-digit number gets a +1 prefix.
function phoneHref(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) {
    return "";
  }
  return digits.startsWith("1") ? `tel:+${digits}` : `tel:+1${digits}`;
}

function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const local = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (local.length !== 10) {
    return phone;
  }
  return `(${local.slice(0, 3)}) ${local.slice(3, 6)}-${local.slice(6)}`;
}

function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function pathTail(url: string): string {
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean);
    return parts[parts.length - 1] || hostLabel(url);
  } catch {
    return url;
  }
}

function LinkedInLogo({ className, style, ...rest }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} style={style} {...rest}>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

function GithubLogo({ className, style, ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      {...rest}
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

export function ProfileSidebar({ profile, variant = "rail" }: ProfileSidebarProps) {
  const rail = variant === "rail";
  // The API may omit the website link; the résumé site is the default.
  const websiteHost = profile.links.website ? hostLabel(profile.links.website) : "whoisben.dev";

  const contactLinks: ChipLink[] = [
    {
      key: "email",
      label: profile.links.email || "Email",
      title: profile.links.email || "Email",
      href: profile.links.email ? `mailto:${profile.links.email}` : "",
      icon: Mail,
      enabled: Boolean(profile.links.email),
      color: "var(--icon-email)",
    },
    {
      key: "phone",
      label: profile.links.phone ? formatPhone(profile.links.phone) : "Phone",
      title: profile.links.phone ? formatPhone(profile.links.phone) : "Phone",
      href: profile.links.phone ? phoneHref(profile.links.phone) : "",
      icon: Phone,
      enabled: Boolean(profile.links.phone),
      color: "var(--icon-phone)",
    },
    {
      key: "website",
      label: websiteHost,
      title: `${websiteHost} — web résumé`,
      href: profile.links.website,
      icon: Globe,
      enabled: Boolean(profile.links.website),
      color: "var(--icon-website)",
    },
    {
      key: "linkedin",
      label: profile.links.linkedin ? pathTail(profile.links.linkedin) : "LinkedIn",
      title: profile.links.linkedin || "LinkedIn",
      href: profile.links.linkedin,
      icon: LinkedInLogo,
      enabled: Boolean(profile.links.linkedin),
      color: "var(--icon-linkedin)",
    },
    {
      key: "github",
      label: profile.links.github ? pathTail(profile.links.github) : "GitHub",
      title: profile.links.github || "GitHub",
      href: profile.links.github,
      icon: GithubLogo,
      enabled: Boolean(profile.links.github),
      color: "var(--icon-github)",
    },
  ];

  const resumeLinks: ChipLink[] = [
    {
      key: "pdf",
      label: rail ? "PDF résumé" : "Download résumé (PDF)",
      title: "Download résumé (PDF)",
      href: "/files/Benjamin_Gregg_Resume.pdf",
      icon: FileText,
      enabled: true,
      color: "var(--icon-pdf)",
      downloadName: "Benjamin_Gregg_Resume.pdf",
    },
    {
      key: "docx",
      label: rail ? "Word résumé" : "Download résumé (Word)",
      title: "Download résumé (Word)",
      href: "/files/Benjamin_Gregg_Resume.docx",
      icon: FileText,
      enabled: true,
      color: "var(--icon-word)",
      downloadName: "Benjamin_Gregg_Resume.docx",
    },
  ];

  const chipClass = cn(
    "inline-flex w-full min-w-0 items-center rounded-xl border border-border bg-background/30 transition-colors hover:bg-muted",
    rail
      ? "gap-2 justify-start px-2.5 py-2 text-[0.8125rem] leading-4"
      : "gap-1.5 justify-start px-3 py-2.5 text-sm",
  );

  return (
    <aside className={cn("pb-1", rail && "flex flex-col gap-2.5")}>
      <div
        className={cn(
          rail
            ? "flex flex-col gap-2.5"
            : "grid items-stretch gap-8 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-12 xl:gap-14",
        )}
      >
        <div
          className={cn(
            "flex flex-col gap-2",
            rail ? "w-full shrink-0" : "mx-auto h-full w-44 lg:mx-0 lg:w-full",
          )}
        >
          <div
            data-region="portrait"
            className={cn(
              "portrait-frame relative overflow-hidden bg-muted",
              rail ? "mx-auto w-[88%] rounded-full" : "rounded-xl",
            )}
          >
            {profile.photoUrl ? (
              <Image
                src={profile.photoUrl}
                alt={`Portrait of ${profile.name}`}
                width={rail ? 200 : 400}
                height={rail ? 200 : 400}
                priority
                className="aspect-square h-auto w-full object-cover"
              />
            ) : (
              <div className="flex aspect-square w-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,oklch(0.4_0.08_255),oklch(0.22_0.03_255))]">
                <span
                  className={cn(
                    "font-semibold tracking-tight text-white/90",
                    rail ? "text-3xl" : "text-4xl",
                  )}
                >
                  {profile.displayName.slice(0, 1)}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className={cn("flex min-w-0 flex-col", rail ? "gap-2.5" : "h-full gap-5")}>
          <div className={cn("flex flex-col", rail ? "gap-1.5 text-left" : "gap-2")}>
            <h2
              data-region="profile-name"
              className={cn(
                "font-semibold tracking-tight",
                rail ? "text-2xl leading-tight" : "text-4xl sm:text-5xl",
              )}
            >
              {profile.displayName}
            </h2>
            <p
              data-region="headline"
              className={cn(
                "font-medium text-brand",
                rail ? "text-[0.95rem] leading-snug" : "text-lg",
              )}
            >
              {profile.headline}
            </p>
            <p
              data-region="location"
              className={cn(
                "inline-flex items-center gap-1.5 text-muted-foreground",
                rail ? "mt-0.5 text-sm leading-snug" : "text-sm",
              )}
            >
              <MapPin className="size-3.5 shrink-0 text-brand" aria-hidden />
              {profile.location}
            </p>
          </div>

          {!rail && profile.summary ? (
            <p className="max-w-2xl text-sm leading-7 text-muted-foreground sm:text-[0.95rem]">
              {profile.summary}
            </p>
          ) : null}

          <div className="flex flex-col gap-1.5">
            {contactLinks.map((link) => (
              <ChipLinkRow key={link.key} link={link} rail={rail} chipClass={chipClass} />
            ))}

            <ResumeBar links={resumeLinks} rail={rail} />
          </div>
        </div>
      </div>
    </aside>
  );
}

/** Downloads stay in the bar so the sidebar does not hide them behind a toggle. */
function ResumeBar({ links, rail }: { links: ChipLink[]; rail: boolean }) {
  return (
    <div
      role="group"
      aria-label="Résumé downloads"
      data-region="chip-resume"
      className={cn(
        "flex w-full min-w-0 items-stretch rounded-full border border-border bg-background/30",
        rail ? "text-[0.8125rem] leading-4" : "text-sm",
      )}
    >
      <span className="inline-flex min-w-0 shrink items-center gap-1.5 px-2.5 py-2 font-semibold">
        <FileText
          className={cn("shrink-0", rail ? "size-4" : "size-3.5")}
          style={{ color: "var(--icon-pdf)" }}
          aria-hidden
        />
        <span className="truncate">Résumé</span>
      </span>
      {links.map((link) => (
        <span key={link.key} className="flex shrink-0 items-stretch">
          <span className="my-2 w-px bg-foreground/25" aria-hidden />
          <a
            data-region={`chip-${link.key}`}
            href={link.href}
            title={link.title}
            download={link.downloadName}
            aria-label={link.key === "pdf" ? "PDF résumé" : "Word résumé"}
            className="inline-flex items-center gap-1 px-2 py-2 font-semibold whitespace-nowrap transition-colors hover:bg-muted"
            style={{ color: link.color }}
          >
            <Download className="size-3.5 shrink-0" aria-hidden="true" />
            {link.key === "pdf" ? "PDF" : "Word"}
          </a>
        </span>
      ))}
    </div>
  );
}

function ChipLinkRow({
  link,
  rail,
  chipClass,
}: {
  link: ChipLink;
  rail: boolean;
  chipClass: string;
}) {
  const Icon = link.icon;
  const content = (
    <>
      <Icon
        className={cn("shrink-0", rail ? "size-4" : "size-3.5")}
        style={{ color: link.color }}
        aria-hidden
      />
      <span className="min-w-0 truncate select-text">
        {link.enabled ? link.label : `${link.label} (soon)`}
      </span>
    </>
  );
  if (!link.enabled) {
    return (
      <span
        data-region={`chip-${link.key}`}
        title={link.title}
        className={cn(chipClass, "text-muted-foreground")}
      >
        {content}
      </span>
    );
  }
  return (
    <a
      data-region={`chip-${link.key}`}
      href={link.href}
      title={link.title}
      download={link.downloadName}
      target={!link.downloadName && link.href.startsWith("http") ? "_blank" : undefined}
      rel={!link.downloadName && link.href.startsWith("http") ? "noopener noreferrer" : undefined}
      className={chipClass}
    >
      {content}
    </a>
  );
}
