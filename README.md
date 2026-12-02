# Giant Support Portal

Design prototype for the Giant After Sales Services portal. Desktop layout at 1440px. There is no backend. Records, people, and dates are sample data.

Sign in by choosing a role. The shell then opens the first module that role can see. Service operations covers Service BOM and Service Tickets (Quality Claim and Spare part swap). Inventory and documents covers Spare Part Management, Technical Documents, and Firmware Library. AI assistant opens from the top bar. Unknown paths show Not found. A signed-in role without that module sees Not authorized.

The screen-by-screen flow, status transitions, and R1–R9 permissions are in [docs/navigation-flow.md](docs/navigation-flow.md).

## Develop

```bash
npm install
npm run dev
```

Dev server: <http://127.0.0.1:43123>

Shareable preview: <https://ginny-chang.github.io/support-portal/>

## Storybook

```bash
npm run storybook
npm run build-storybook
```

Storybook includes color, type, spacing, radius, and the button, input, tab, status tag, table, and filter components.

## Logo

The sidebar wordmark paths come from the header SVG on <https://www.giant-bicycles.com/tw> (`main-navigation-logo`, retrieved 2026-11-25). The path data is unchanged and the fill is black. The favicon is the official file <https://static.giant-bicycles.com/Icons/Giant/v8/favicon.svg>. `src/assets/giant-logo-blue.jpg` is the logo file from the site schema, <https://static.giant-bicycles.com/Images/Giant/Giant-Logo-Blue.jpg>. The UI uses the vector wordmark. Primary `#06038D` is the fill from that favicon.
