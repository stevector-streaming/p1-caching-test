import { useId } from "react";
import { Icon } from "@/lib/icons";
import { TextLink } from "@/lib/btn";
import { SearchBox } from "@/lib/search-box";
import "./header.css";

export interface HeaderLink {
  label: string;
  href: string;
}
export interface HeaderMegaItem {
  title: string;
  text: string;
  href: string;
}
export interface HeaderProps {
  logo: string;
  links: HeaderLink[];
  navAlign: "left" | "center" | "right";
  showSearch: "off" | "on";
  siteId?: string;
  searchBaseUrl?: string;
  resultsPage?: string;
  searchPlaceholder?: string;
  ctaLabel: string;
  ctaHref?: string;
  ctaTarget?: "_self" | "_blank";
  ctaStyle: "primary" | "yellow" | "purple" | "outline" | "none";
  tone: "white" | "light" | "dark";
  border: "on" | "off";
  sticky: "off" | "on";
  layout?: "logo left" | "centered" | "minimal" | "mega open";
  ctaSecondary?: string;
  ctaSecondaryHref?: string;
  ctaSecondaryTarget?: "_self" | "_blank";
  megaItems?: HeaderMegaItem[];
  puck?: { isEditing?: boolean };
}

const MEGA_ICONS = ["rocket", "shield", "globe", "branch", "layers", "clock"] as const;

export function HeaderRender({ logo, links, navAlign, showSearch, siteId = "", searchBaseUrl, resultsPage = "", searchPlaceholder = "Search", puck, ctaLabel, ctaHref, ctaTarget, ctaStyle, tone, border, sticky, layout = "logo left", ctaSecondary, ctaSecondaryHref, ctaSecondaryTarget, megaItems }: HeaderProps) {
  const minimal = layout === "minimal";
  const list = links || [];
  const mega = megaItems ?? [];

  const toggleId = useId();

  const logoEl = <span className="p1-header__logo">{logo}</span>;

  const nav = minimal ? null : (
    <nav className="p1-header__nav">
      {list.map((l, i) => (
        <TextLink key={i} href={l.href} className="p1-header__link">
          {l.label}
        </TextLink>
      ))}
    </nav>
  );

  const actions = (
    <div className="p1-header__actions">
      {showSearch === "on" && !minimal && (
        <SearchBox
          siteId={siteId}
          searchBaseUrl={searchBaseUrl}
          resultsPage={resultsPage}
          placeholder={searchPlaceholder}
          // Only the flag crosses to the client box: the rest of the puck prop holds functions.
          editing={Boolean(puck?.isEditing)}
        />
      )}
      {ctaSecondary && (
        <TextLink className="p1-header__cta-secondary" href={ctaSecondaryHref} target={ctaSecondaryTarget}>
          {ctaSecondary}
        </TextLink>
      )}
      {ctaStyle !== "none" && ctaLabel && (
        <TextLink className="p1-header__cta" href={ctaHref} target={ctaTarget} data-cta={ctaStyle}>
          {ctaLabel}
        </TextLink>
      )}
      {!minimal && (
        <label htmlFor={toggleId} aria-label="Menu" className="p1-header__burger">
          <Icon name="menu" className="p1-header__burger-icon" />
        </label>
      )}
    </div>
  );

  return (
    <header
      className="p1-header"
      data-layout={layout.toLowerCase().replace(/[^a-z0-9]+/g, "-")}
      data-tone={tone}
      data-border={border}
      data-sticky={sticky === "on" ? "on" : undefined}
      data-search={showSearch === "on" && !minimal ? "on" : undefined}
    >
      {/* Below 48rem this checkbox opens the nav with CSS alone, so the header stays a server component. */}
      {!minimal && <input type="checkbox" id={toggleId} className="p1-visually-hidden p1-header__toggle" aria-label="Open menu" />}
      <div className="p1-header__inner">
        {layout === "centered" && (
          <>
            <span className="p1-header__side">{nav}</span>
            {logoEl}
            <span className="p1-header__side p1-header__side--end">{actions}</span>
          </>
        )}
        {layout === "minimal" && (
          <>
            {logoEl}
            <span className="p1-header__spacer" />
            {actions}
          </>
        )}
        {layout !== "centered" && layout !== "minimal" && navAlign === "left" && (
          <>
            {logoEl}
            <span className="p1-header__gap-start">{nav}</span>
            <span className="p1-header__spacer" />
            {actions}
          </>
        )}
        {layout !== "centered" && layout !== "minimal" && navAlign === "right" && (
          <>
            {logoEl}
            <span className="p1-header__spacer" />
            {nav}
            <span className="p1-header__gap-end">{actions}</span>
          </>
        )}
        {layout !== "centered" && layout !== "minimal" && navAlign === "center" && (
          <>
            {logoEl}
            <span className="p1-header__spacer" />
            {nav}
            <span className="p1-header__spacer" />
            {actions}
          </>
        )}
      </div>
      {layout === "mega open" && mega.length > 0 && (
        <div className="p1-header__mega">
          <div className="p1-header__mega-grid">
            {mega.map((m, i) => (
              <TextLink key={i} href={m.href} className="p1-header__mega-item">
                <Icon name={MEGA_ICONS[i % MEGA_ICONS.length] ?? "rocket"} className="p1-header__mega-icon" />
                <div>
                  <div className="p1-header__mega-title">{m.title}</div>
                  <div className="p1-header__mega-text">{m.text}</div>
                </div>
              </TextLink>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
