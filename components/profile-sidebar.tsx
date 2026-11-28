"use client";

import Image from "next/image";
import { useState, type CSSProperties, type ComponentType } from "react";
import {
  ChevronDown,
  Code2,
  FileText,
  Globe,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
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
  value: string;
  color: string;
  download?: boolean;
};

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
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      style={style}
      {...rest}
    >
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

export function ProfileSidebar({
  profile,
  variant = "rail",
}: ProfileSidebarProps) {
  const rail = variant === "rail";
  const [resumeOpen, setResumeOpen] = useState(false);
  const websiteHost = profile.links.website
    ? hostLabel(profile.links.website)
    : "whoisben.dev";

  const contactLinks: ChipLink[] = [
    {
      key: "email",
      label: profile.links.email || "Email",
      title: profile.links.email || "Email",
      href: profile.links.email ? `mailto:${profile.links.email}` : "",
      icon: Mail,
      value: profile.links.email,
      color: "var(--icon-email)",
    },
    {
      key: "linkedin",
      label: profile.links.linkedin
        ? pathTail(profile.links.linkedin)
        : "LinkedIn",
      title: profile.links.linkedin || "LinkedIn",
      href: profile.links.linkedin,
      icon: LinkedInLogo,
      value: profile.links.linkedin,
      color: "var(--icon-linkedin)",
    },
    {
      key: "github",
      label: profile.links.github ? pathTail(profile.links.github) : "GitHub",
      title: profile.links.github || "GitHub",
      href: profile.links.github,
      icon: Code2,
      value: profile.links.github,
      color: "var(--icon-github)",
    },
    {
      key: "phone",
      label: profile.links.phone ? formatPhone(profile.links.phone) : "Phone",
      title: profile.links.phone ? formatPhone(profile.links.phone) : "Phone",
      href: profile.links.phone ? phoneHref(profile.links.phone) : "",
      icon: Phone,
      value: profile.links.phone,
      color: "var(--icon-phone)",
    },
  ];

  const resumeLinks: ChipLink[] = [
    {
      key: "website",
      label: websiteHost,
      title: `${websiteHost} — web résumé`,
      href: profile.links.website,
      icon: Globe,
      value: profile.links.website,
      color: "var(--icon-website)",
    },
    {
      key: "pdf",
      label: rail ? "PDF résumé" : "Download résumé (PDF)",
      title: "Download résumé (PDF)",
      href: "/files/Benjamin_Gregg_Resume.pdf",
      icon: FileText,
      value: "pdf",
      color: "var(--icon-pdf)",
      download: true,
    },
    {
      key: "docx",
      label: rail ? "Word résumé" : "Download résumé (Word)",
      title: "Download résumé (Word)",
      href: "/files/Benjamin_Gregg_Resume.docx",
      icon: FileText,
      value: "docx",
      color: "var(--icon-word)",
      download: true,
    },
  ];

  const chipClass = cn(
    "inline-flex w-full min-w-0 items-center rounded-xl border border-border bg-background/30 transition-colors hover:bg-muted",
    rail
      ? "gap-2 justify-start px-2.5 py-2 text-[0.8125rem] leading-4"
      : "gap-1.5 justify-start px-3 py-2.5 text-sm",
  );

  return (
    <aside className={cn("py-1", rail && "flex flex-col gap-2.5")}>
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
          {/* Outer frame keeps the soft glow; inner clips the photo so the glow isn’t cut off. */}
          <div
            className={cn(
              "portrait-frame bg-transparent",
              rail ? "mx-auto w-[88%] rounded-full" : "rounded-xl",
            )}
          >
            <div
              className={cn(
                "portrait-frame-media relative overflow-hidden bg-muted",
                rail ? "rounded-full" : "rounded-xl",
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
        </div>

        <div
          className={cn(
            "flex min-w-0 flex-col",
            rail ? "gap-2.5" : "h-full gap-5",
          )}
        >
          <div className={cn("flex flex-col", rail ? "gap-0.5 text-left" : "gap-1.5")}>
            <h2
              className={cn(
                "font-semibold tracking-tight",
                rail ? "text-xl" : "text-4xl sm:text-5xl",
              )}
            >
              {profile.displayName}
            </h2>
            <p
              className={cn(
                "font-medium text-brand",
                rail ? "text-sm leading-5" : "text-lg",
              )}
            >
              {profile.headline}
            </p>
            <p
              className={cn(
                "inline-flex items-center gap-1.5 text-foreground/90",
                rail ? "text-xs" : "text-sm",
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

            {rail ? (
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  aria-expanded={resumeOpen}
                  onClick={() => setResumeOpen((open) => !open)}
                  className={cn(chipClass, "cursor-pointer")}
                >
                  <FileText
                    className="size-4 shrink-0"
                    style={{ color: "var(--icon-pdf)" }}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1 truncate text-left">Résumé</span>
                  <ChevronDown
                    className={cn(
                      "size-3.5 shrink-0 text-muted-foreground transition-transform",
                      resumeOpen && "rotate-180",
                    )}
                    aria-hidden
                  />
                </button>
                {resumeOpen
                  ? resumeLinks.map((link) => (
                      <ChipLinkRow
                        key={link.key}
                        link={link}
                        rail={rail}
                        chipClass={chipClass}
                      />
                    ))
                  : null}
              </div>
            ) : (
              resumeLinks.map((link) => (
                <ChipLinkRow key={link.key} link={link} rail={rail} chipClass={chipClass} />
              ))
            )}
          </div>
        </div>
      </div>
    </aside>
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
  const enabled = Boolean(link.value);
  const content = (
    <>
      <Icon
        className={cn("shrink-0", rail ? "size-4" : "size-3.5")}
        style={{ color: link.color }}
        aria-hidden
      />
      <span className="min-w-0 truncate select-text">
        {enabled ? link.label : `${link.label} (soon)`}
      </span>
    </>
  );
  if (!enabled) {
    return (
      <span title={link.title} className={cn(chipClass, "text-muted-foreground")}>
        {content}
      </span>
    );
  }
  return (
    <a
      href={link.href}
      title={link.title}
      download={
        link.download
          ? link.key === "pdf"
            ? "Benjamin_Gregg_Resume.pdf"
            : "Benjamin_Gregg_Resume.docx"
          : undefined
      }
      target={
        !link.download && link.href.startsWith("http") ? "_blank" : undefined
      }
      rel={
        !link.download && link.href.startsWith("http")
          ? "noopener noreferrer"
          : undefined
      }
      className={chipClass}
    >
      {content}
    </a>
  );
}
