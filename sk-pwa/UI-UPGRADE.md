# UI/UX upgrade notes

Rebuild to see the changes (the files in `pages-assets/` at the repo root are the OLD build):

    cd sk-pwa && npm install
    npm run build -- --base=/Sk-System/ --assetsDir=pages-assets
    # copy dist/* into the repo root, then push to main

What changed
- `src/theme.css` (new, loaded last): one design system (tokens, radii, shadows, focus ring) replacing the
  conflicting stacked overrides. Role colours drive buttons, links and focus (youth violet, SK green, admin steel blue).
- Type: Plus Jakarta Sans for the interface, Barlow Condensed (already bundled) for headings and big numbers.
- Welcome banner is the one expressive moment; greeting changes by time of day (Magandang umaga/tanghali/hapon/gabi).
- Shell: skip-to-content link, notification bell with count in the header, icon dark-mode toggle that follows the
  device setting on first visit, sign-out icon, quieter nav labels, active indicator.
- Search palette (Ctrl/Cmd+K): icons, section names, arrow-key + Enter navigation, helpful empty message.
- Loading skeletons on both home screens, stat tiles with icons, real empty states, tabs as pills, status badges with dots.
- Modals: blur backdrop, bottom-sheet handle on phones. Forms: 44px fields, clearer focus, custom select arrow.
- Sign-in: email autofocus, show/hide with icons, spinner on submit, clearer error.
- Dark mode rebuilt on CSS variables.
