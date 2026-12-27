---
name: Matthew Baroi
description: One Swiss poster on a visible 12 column grid. Paper, ink, one red.
colors:
  paper: "#f4f4f2"
  ink: "#121212"
  signal-red: "#e2231a"
  muted-graphite: "#5a5a58"
  grid-hairline: "rgba(18, 18, 18, 0.06)"
  divider: "rgba(18, 18, 18, 0.16)"
  on-ink-label: "#bdbdba"
  on-red: "#ffffff"
typography:
  display:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(64px, 12.2vw, 176px)"
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(44px, 6.1vw, 88px)"
    fontWeight: 700
    lineHeight: 0.98
    letterSpacing: "-0.036em"
  title:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(26px, 2.5vw, 36px)"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.028em"
  body-long:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.45
  display-long:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(34px, 6.8vw, 100px)"
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: "-0.04em"
  display-long-phone:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(28px, 8.4vw, 56px)"
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: "-0.04em"
  headline-phone:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(40px, 11.8vw, 56px)"
    fontWeight: 700
    lineHeight: 0.98
    letterSpacing: "-0.036em"
  pipeline-step:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(20px, 2vw, 28px)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  lead:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  masthead:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.45
  body-phone:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.35
  caption:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.35
rounded:
  none: "0px"
  thumb: "4px"
  device: "8px"
spacing:
  gutter: "24px"
  edge: "24px"
  column: "90px"
  section-top: "48px"
  section-bottom: "120px"
components:
  rule:
    backgroundColor: "{colors.ink}"
    height: "2px"
  text-link:
    textColor: "{colors.ink}"
    typography: "{typography.body}"
  pause-control:
    textColor: "{colors.on-red}"
    typography: "{typography.caption}"
    padding: "4px 0"
  red-stage:
    backgroundColor: "{colors.signal-red}"
    textColor: "{colors.on-red}"
    rounded: "{rounded.none}"
  progress-bar:
    backgroundColor: "{colors.signal-red}"
    width: "48px"
    height: "3px"
  thumb:
    textColor: "{colors.muted-graphite}"
    typography: "{typography.caption}"
    rounded: "{rounded.thumb}"
  thumb-active:
    textColor: "{colors.ink}"
  close-band:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-red}"
---

# Design System: Matthew Baroi

## Overview

**Creative North Star: "The Swiss Poster"**

The whole page is one continuous International Typographic Style poster laid on a visible 12 column grid. Paper ground, ink type, and a single signal red that does exactly one job: it is the field that real screenshots hang on, and the colour of the active state. Every project is set like a poster entry: a huge flush-left name, a short line saying what it is, a typographic spec table, the full description, and its screenshots on red.

Density is low around the work and high inside it. Type does the hierarchy through size and weight alone; there are no cards, panels, pills, badges or shadows. Structure is drawn with lines: hairline column guides at 6% ink behind everything, and a 2px ink rule that opens each section. Every element says literally what it is ("Language", "Built with", "Source code", "1 of 3", "Pause").

Motion is a single orchestrated idea: as a project arrives, its red field wipes in from the grid column edge and its screenshots start cycling in place with a filling progress bar. Everything stops for hover, focus, the Pause control or reduced motion.

Around that idea sit small, quiet moves, each 150 to 400ms on an ease-out curve: the opening lines rise 8px into place 60ms apart, project text fades up 12px once as it scrolls into view, the hero's counted facts count up once, a red bar glides under the active name in the section index, thumbnails lift 2px while their screenshot zooms 2% inside its frame, and the light and dark themes crossfade over 200ms. Under reduced motion all of them are off, and without JavaScript every word and number is already in place.

**Key Characteristics:**
- Paper, ink, one red; red only as full-height fields and the active state.
- Archivo throughout, 800 for project names with very tight tracking.
- A visible 12 column grid, with layout snapped to its lines and subgrids.
- 2px ink rules open sections; no containers, no shadows, square corners on everything except screenshot images.
- Real screenshots as the only imagery, cycling in place.

## Colors

A strict three-colour poster palette: warm-neutral paper, near-black ink, and one saturated signal red.

### Primary
- **Signal Red** (`signal-red`): The screenshot stage. Fills full-height fields that start one column in from a stage's left edge and run to the page edge, so the screenshot overlaps the field's left edge. Also the active state: link underline on hover, the active thumbnail outline, filled progress bars on paper, text selection, and the 12px strip that tops the close band from column 8 to the right edge.

### Neutral
- **Poster Paper** (`paper`): The page ground everywhere except the close band.
- **Press Ink** (`ink`): All type, the 2px section rules, focus outlines on paper, and the full-bleed close band.
- **Muted Graphite** (`muted-graphite`): Secondary metadata only: thumbnail captions at rest and the language column in "Also built".
- **Grid Hairline** (`grid-hairline`): The fixed column guides drawn behind the whole page.
- **Divider** (`divider`): The 1px top border between rows of the "Also built" list.
- **Label Grey on Ink** (`on-ink-label`): Labels (`GitHub`, `YouTube`, `CV`) inside the black close band.
- **White** (`on-red`): Text, captions, progress bars and focus outlines when they sit on red or ink.

### Named Rules
**The One Red Rule.** Red appears only as a field that stages work or as an active/hover state. Never as a text colour for body copy, never as a decorative swatch, never as a button fill.

**The Field, Not the Frame Rule.** Screenshots are never boxed. They hang on the red field, overlapping its inner edge; the field carries them.

**The Alternating Field Rule.** Project entries alternate sides. Odd entries (optine, ponnoKhoj, eaternity, AutomatioAgentica, cart2heavy) bleed the red field off the right edge with the text on the left; even entries (`.is-mirror`: jessDek, Iris, Teacup Arcade, Scriptcast) bleed it off the left edge, move the description and thumbnails to the right, start the field level with the description and drop the screenshots 40px onto it. The title and spec table never move, and the field always wipes in from its grid-column edge outward.

### Dark Theme
The same poster printed in reverse: paper becomes `#121212`, ink becomes `#f1f1ee`, muted graphite `#a2a29f`, hairlines and dividers keep their opacity in light ink, and the close band and phone viewer drop to `#000`. Signal red and white-on-red are unchanged. The page follows the system setting until the visitor presses the theme switch; the choice is saved and applied before first paint.

## Typography

**Display Font:** Archivo (variable, 400 to 800, self-hosted latin subset) with Helvetica Neue, Arial, sans-serif
**Body Font:** Archivo, same file

**Character:** One grotesque family carries everything. Heavy weights with negative tracking make the poster voice; the same face at 400 keeps descriptions quiet and readable.

### Hierarchy
- **Display** (800, clamp 64 to 176px; 48 to 96px on phones; line-height 0.9, -0.04em): The project name, flush left across columns 1 to 9. A long name (AutomatioAgentica, Teacup Arcade) steps down to clamp 34 to 112px and keeps the display row height so the spec table stays aligned.
- **Headline** (700, clamp 44 to 88px, line-height 0.98, -0.036em, balanced wrap): The opening statement. The closing "Email" uses the same size at 800, with the address directly beneath it; this pairing is deliberate.
- **Title** (500, clamp 26 to 36px, line-height 1.15, -0.028em): The one-line "what it is" under each project name, and the "Also built" heading.
- **Body Long** (400, 19px, line-height 1.55, max 62ch): Project descriptions, set at full length.
- **Body** (400, 17px, 16px on phones, line-height 1.45): Default text, the Now/Before lines, "Also built" descriptions.
- **Label** (700, 15px): Spec table terms (Language, Built with, Source code), CV terms, caption counters. Values below sit at 400.
- **Caption** (400, 14 to 15px): Screenshot captions, thumbnail captions, the Pause control (at 700), the copyright line.

### Named Rules
**The Literal Label Rule.** Labels are plain words in sentence case at weight 700, never uppercase, letter-spaced eyebrows or decorative kickers. A counter reads "1 of 3", a step reads "Step 1 of 6".

**The Weight Carries It Rule.** Hierarchy comes from size and weight only. Colour is not used to rank type, apart from muted graphite on secondary metadata.

## Layout

A 14 track grid: a flexible page-edge track (minimum 24px), twelve columns of up to 90px, and a matching edge track, with 24px gutters. Columns 1 to 12 are the content area; stages and the close band's red strip extend into the right edge track to the viewport edge. Sections use `subgrid` so every block snaps to the same column lines, and the same twelve lines are drawn as fixed hairlines behind the page.

Each project is a poster entry: 2px rule across all twelve columns, display name on columns 1 to 9 with the spec table on 10 to 12, the title line under the name, the description on columns 1 to 5, and the red stage from column 7 to the page edge. Thumbnails of the remaining screenshots sit under the description. Sections open with 48px above the rule and close with 120px (88px on phones).

The hero fills the viewport (clamp 720 to 960px): name and role on the left of the nav row, three contact links on the right, 2px rule, the statement on columns 1 to 6, Now/Before lines below it, a "Projects" link with a drawn down arrow at the bottom left, and the red stage from column 7 to the edge, running from under the rule to the bottom of the hero.

**Responsive.** At 1099px and below gutters drop to 20px and edges to 12px; the spec table moves under the title as three columns. At 719px and below the grid becomes four columns with 8px edges and 12px gutters (four hairlines shown), the statement drops to clamp 40 to 56px, the hero stage moves below the text, side screenshots are hidden so each project shows one stage image, and the "Projects" link is hidden. The page scrollbar is hidden at the user's request; scrolling is unaffected.

## Elevation & Depth

Flat. There are no shadows anywhere. Depth is made by overlap on the grid: a screenshot sits one column to the left of its red field so it crosses the field's edge, and the red stands forward of paper by colour alone. Layering is z-index only (gridlines behind content, active slide above outgoing slide).

### Named Rules
**The Print Rule.** Nothing floats. If an element needs separation, use a rule, a grid line, or the red field; never a shadow, blur or tinted panel.

## Shapes

Square by default: rules, red fields, the close band, the pipeline, progress bars and controls have no radius. The only rounding belongs to the screenshots themselves: phone and side screenshots at a device radius (8px) and thumbnails at a small radius (4px), echoing the screens they show rather than styling the page. Drawn arrows (down arrow on "Projects", step arrows in the pipeline) are inline SVG strokes at 2px in `currentColor`; they are the only pictograms.

## Components

### Section Rule
A 2px ink bar across content columns 1 to 12. It opens every project, the "Also built" section, and the hero below the nav row. It is the system's only divider at section level.

### Links
- **Style:** Inherit text colour, underlined at 1.5px with a 0.2em offset. Nav, spec values and "Also built" names are all plain underlined text.
- **Hover:** The underline turns signal red (160ms). Underlines never disappear.
- **Focus:** 2px ink outline, 3px offset; white on red and on ink.
- **Projects link:** No underline, 700 weight, with a drawn 16 x 36 down arrow that drops 6px on hover (400ms, poster ease).
- **Live site:** The live URLs of optine, jessDek, ponnoKhoj, Iris, eaternity and Teacup Arcade sit beside their names on the title baseline, with a 10px signal-red square and the literal word "Live" before each. The square is the active-state red; the URL keeps the standard underline and turns red on hover.

### Section Index
A slim row of every project name, "Also built" and "Contact", sticky to the top once the hero scrolls away: paper ground, 15px names at 500 with no underline (red underline on hover), a 1px divider below. The section in view gets a 3px signal-red bar under its name that glides between names; square, like the progress bars, never a rounded pill. On narrow screens the row scrolls sideways and keeps the active name in view. Without JavaScript it is a plain row of links.

### Theme Switch
The fourth item in the top row after Email, GitHub and YouTube: a text button reading "Dark" or "Light" (the theme it switches to), underlined like a link. Hidden without JavaScript, where the system setting decides.

### Counted Facts
Three facts under Now, Before and CV: "4+ Years programming", "9 Featured projects", "6 Live sites". The number at 800 weight and 40 to 64px with tabular figures, the label beneath it as a 15px Label. Each counts up from 0 once when seen.

### Pause Control
A text button, not a pill: 14px, weight 700, underlined like a link, no border or fill. Toggles between "Pause" and "Play" with `aria-pressed`. Hidden without JavaScript and under reduced motion.

### Spec Table
A definition list. Terms at 700, values at 400 beneath them with 4px between, groups 16px apart, 15px text at 1.35 line-height. Used for Language, Built with, Source code, and in the hero for Now, Before and CV (terms in column 1, values across 2 to 6).

### Red Stage (signature)
The field a project's screenshots hang on. A red block begins one column in from the stage's left edge and runs to the page edge; on projects it starts 40px above the screenshot and stops 70px short of the screenshot's bottom, so the image hangs off the field. The main screenshot (contained, anchored top left) spans the stage's first six columns so it overlaps the field. Beneath it the loop meta: a caption ("1 of 3" in 700, then the caption text) and the loop control (progress bars and Pause). In the hero the caption and bars sit on red in white; on projects they sit on paper with red bars. Stages with a phone or side screenshot split into a main frame on columns 1 to 4 and a side frame on 5 and 6, each with its own counter caption. AutomatioAgentica, which has no screenshots, puts its pipeline steps on the red field as the artwork: white 600-weight steps joined by 2px vertical ticks and drawn arrows, the active step underlined at 3px.

### Progress Bars
One bar per slide, 48px x 3px, 8px apart, track at 22% of the current colour. The active bar fills left to right over the dwell time (4.6s) and finished bars stay full. On phones bars flex down to fit, capped at 48px.

### Screenshot Thumbnails
The remaining screenshots of each project, under its description: auto-sized images up to 150px tall (120px medium, 96px phones), 4px radius, captions in muted graphite at 14px with their counter. Hover or the active slide draws a 2px red outline at 4px offset and the caption turns ink. On hover or keyboard focus the thumbnail lifts 2px and the screenshot zooms 2% inside its rounded frame; no shadow, per the Print Rule. Clicking a thumbnail jumps the loop to that slide; on phones a thumbnail or the stage opens the viewer below instead.

### Phone Viewer
On phones, tapping a screenshot opens it in a full-screen ink viewer with "Close", "Previous" and "Next" text controls (arrow keys step too, Escape or the empty backdrop closes). The image is shown whole at contain, so the phone-shaped slides stay legible; larger screens keep the loop and the new-tab links.

### Also Built List
Rows on the subgrid separated by 1px dividers: name (22px, 700, -0.02em) on columns 1 to 3, language in muted graphite on 4 to 5, description at 17px on 6 to 11. On phones the row stacks.

### Close Band
A full-bleed ink band topped by a 12px red strip from column 8 to the page edge. "Email" at the headline size and 800 weight with the address beneath it at clamp 22 to 36px, 500 weight, 2px underline (red on hover). GitHub, YouTube and CV as a label-and-value list on columns 9 to 12, then the copyright line.

### Motion
- **Field wipe:** each stage's red field reveals left to right with `clip-path` over 1.1s on the poster ease (`cubic-bezier(0.16, 1, 0.3, 1)`) when 20% of the stage enters view.
- **Content arrives:** screenshot, pipeline and captions fade in and slide 32px from the right after a 0.18s delay; the side frame follows at 0.3s and captions at 0.42s.
- **Slide change:** the next screenshot wipes in left to right over 0.9s on the poster ease while the outgoing one fades out underneath in 0.4s, so screenshots of different shapes never pop or linger; the outgoing image resets after 450ms.
- **Loop:** advances when the active progress bar finishes; pauses while the stage is out of view, hovered, focused, or paused.
- **Reduced motion:** no wipes, no loop, bars shown full, Pause hidden; the first screenshot of each project shows statically.

## Do's and Don'ts

### Do:
- **Do** snap every block to the 12 column grid lines, using subgrid, and let stages run to the page edge.
- **Do** open each section with the 2px ink rule.
- **Do** keep red to stage fields and active/hover states (The One Red Rule).
- **Do** set project names at the display size, weight 800, flush left, -0.04em tracking.
- **Do** use real screenshots only, contained on the red field and overlapping its left edge, with a literal counter caption ("1 of 3").
- **Do** give every looping element a Pause control, stop on hover and focus, and render statically under reduced motion.
- **Do** keep project descriptions verbatim and full length at 19px with a 62ch measure.
- **Do** draw arrows as 2px inline SVG strokes in `currentColor`.

### Don't:
- **Don't** add cards, panels, pills, badges or tinted containers; separation comes from rules, grid lines and the red field.
- **Don't** use shadows, blurs or glows of any kind (The Print Rule).
- **Don't** round anything except screenshot images (8px device, 4px thumbnails).
- **Don't** use icon sets or glyph icons; the only pictograms are drawn arrows.
- **Don't** use uppercase letter-spaced eyebrows or kickers above headings; labels are plain sentence-case words at 700.
- **Don't** use em dashes or en dashes anywhere in copy.
- **Don't** introduce a second accent colour or a dark theme.
- **Don't** centre the hero or the project entries; everything hangs flush left on the grid.
