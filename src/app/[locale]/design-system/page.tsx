import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Section } from "@/features/design-system/section";
import { ThemeToggle } from "@/features/theme/theme-toggle";
import { getCurrentThemePref } from "@/lib/theme/server";
import type { ThemePref } from "@/lib/theme/theme";
import { BadgesChipsDemo, ButtonsDemo, SkeletonsDemo, TabsAccordionDemo } from "@/features/design-system/demos-core";
import { FormControlsDemo, OverlaysDemo } from "@/features/design-system/demos-forms";
import { DialogSheetDemo, EmptyStateDemo, ToastsDemo } from "@/features/design-system/demos-overlays";
import { CommerceDemo, NavDemo, ShoeDemo, TableDemo } from "@/features/design-system/demos-data";
import { ColorTokens, ScaleTokens, TypeTokens } from "@/features/design-system/demos-tokens";

export const metadata: Metadata = {
  title: "Design system — Juta Ghor",
  robots: { index: false, follow: false },
};

/**
 * DEV-ONLY component gallery. Rendered as 404 in production builds
 * (see the wrapper below) so it never ships.
 */
function DesignSystemContent({ themePref }: { themePref: ThemePref }) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-14 px-4 py-10">
      <header className="flex flex-col gap-4 border-b border-border pb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-overline text-muted-c uppercase">Juta Ghor · internal</p>
          <h1 className="mt-2 text-h1 text-text">Design system</h1>
          <p className="mt-3 max-w-xl text-body-sm text-muted-c">
            Every component, every state. Flat by law — depth comes from 1px
            borders, tonal surfaces, spacing and contrast. Toggle the theme;
            resize the viewport to see mobile layouts.
          </p>
        </div>
        <ThemeToggle
          initial={themePref}
          labels={{ toDark: "Dark mode", toLight: "Light mode" }}
        />
      </header>

      <Section
        id="tokens-color"
        title="1 · Color tokens"
        description="Neutral scale, brand accent, semantic colors, surfaces and borders. Both themes swap automatically."
      >
        <ColorTokens />
      </Section>

      <Section
        id="tokens-type"
        title="2 · Type scale"
        description="Fluid clamp() sizes; Bangla samples use script-aware line-heights. Headings track tight."
      >
        <TypeTokens />
      </Section>

      <Section
        id="tokens-scale"
        title="3 · Spacing, radius, z-index"
        description="4px spacing grid; radius sm/md/lg/full; z-index scale for stacking contexts."
      >
        <ScaleTokens />
      </Section>

      <Section id="buttons" title="4 · Buttons & IconButton" description="Five variants, three sizes, loading, disabled, block.">
        <ButtonsDemo />
      </Section>

      <Section id="badges" title="5 · Badge & Chip" description="Semantic badges with optional status dot; toggleable and removable chips.">
        <BadgesChipsDemo />
      </Section>

      <Section id="forms" title="6 · Form controls" description="Field pattern (label → control → hint/error), inputs with adornments, select, radio, checkbox, switch.">
        <FormControlsDemo />
      </Section>

      <Section id="tabs" title="7 · Tabs & Accordion" description="Tab list with disabled trigger; single-collapse accordion.">
        <TabsAccordionDemo />
      </Section>

      <Section id="overlays" title="8 · Tooltip & Dropdown" description="Tooltips (hover), dropdown menu with checkbox/radio groups, shortcuts and a submenu.">
        <OverlaysDemo />
      </Section>

      <Section id="dialogs" title="9 · Dialog & Drawer" description="Centered confirm dialog; bottom sheet on mobile; right-side cart panel.">
        <DialogSheetDemo />
      </Section>

      <Section id="toasts" title="10 · Toast" description="All five variants, static + live with dismiss.">
        <ToastsDemo />
      </Section>

      <Section id="table" title="11 · Table (responsive)" description="Real table ≥ sm; rows collapse to labelled cards on mobile. Includes empty state.">
        <TableDemo />
      </Section>

      <Section id="nav" title="12 · Pagination & Breadcrumb" description="Ellipsized pagination; breadcrumb with current-page state.">
        <NavDemo />
      </Section>

      <Section id="commerce" title="13 · Price, quantity, rating" description="Price with struck original + −% badge (Bangla & Latin digits); quantity stepper; interactive and display star ratings.">
        <CommerceDemo />
      </Section>

      <Section id="shoe" title="14 · Shoe-specific" description="ColorSwatchPicker (2px outline-offset selection, crossed unavailable swatches); SizeSelector with UK/EU/US toggle and low/out states; StockBadge.">
        <ShoeDemo />
      </Section>

      <Section id="skeletons" title="15 · Skeleton & Empty state" description="Pulsing tonal placeholders; empty state with icon, copy and action.">
        <SkeletonsDemo />
        <div className="mt-8">
          <EmptyStateDemo />
        </div>
      </Section>
    </div>
  );
}

/** Page entry: renders the gallery only in local development. */
export default async function DesignSystemPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  const themePref = await getCurrentThemePref();
  return <DesignSystemContent themePref={themePref} />;
}
