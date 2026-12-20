# React Native

Status: filled from the Spot pilot on 2026-12-14. Paths and names from Spot are examples: `src/alpha/controls.tsx`, `prototypes/SpotPrototype/photos` and `seedWorld()` stand for the product's own module, photos and demo data.

## Tools

| Tool | Version | Use |
|---|---|---|
| Storybook, `@storybook/react-native-web-vite` | 11.0.5 | Catalog. Renders React Native components through react-native-web, built with Vite. |
| Vite | 8.4.3 | Installed as a peer dependency of the Storybook framework. |
| Style Dictionary | 5.8.0 | Builds tokens from `design/tokens.json`. |
| ESLint, `eslint-plugin-react-native`, `@typescript-eslint/parser` | 9.39.5, 5.0.0, 8.76.0 | Token lint. The plugin supports ESLint 9 at most. The parser lets ESLint read TSX. |
| Playwright CLI, through `npx -y playwright@1`, with `--channel msedge` | latest 1.x | Images. Not a dependency. |

The stack is Expo SDK 54, React 19.1, React Native 0.81.5 and react-native-web 0.21. All peer ranges accept these versions.

## Commands

See `## Commands` in `DESIGN.md`. The catalog needs `.storybook/` (config, a phone frame and story content) and `design/capture-images.mjs`.

## Tokens

Source: `design/tokens.json`

`design/tokens.json` uses the W3C DTCG format: `$value`, `$type`, dimensions as `"16px"`.
`design/build-tokens.mjs` runs Style Dictionary with two steps: the built-in `name/kebab` transform, then a transform that turns `px` strings into numbers.
A custom format writes `src/design/tokens.ts`: one `tokens` object with camelCase keys, `as const`.
Do not edit `tokens.ts`. UI code imports only `tokens`. Run `npm run tokens` and check that `git diff src/design/tokens.ts` is empty after an unchanged build.
The name transform is needed: without it, `color.field`, `size.field` and `radius.field` collide.

## Components and display parts

A display part lives in `src/design/components/<role>/<Name>.tsx`. Roles: `actions`, `inputs`, `surfaces`, `text`, `navigation`, `map`.
It draws only from its props: no data loading, no app state, no navigation. A hook that reads the device, such as safe-area insets, stays outside: the screen reads it and passes the value as a prop (`PanelSheet` takes `insetTop` and `insetBottom`).
Every style value comes from `tokens` or from `src/design/styles.ts`, which holds the shared text and surface styles and the platform font family (`Platform.select` between `font.family.web` and `font.family.native`).
A part that reacts to a press takes a `pressed` prop (or `pressedKey`, `pressedOption`) that forces the pressed look, so the catalog can show it. Pressable keeps its own pressed state too.
On web a `TextInput` draws the browser focus ring, whose style `auto` ignores the width. Set `outlineWidth: 0` and `outlineStyle: 'solid'` in the shared field style, and show focus with the field border.
Icons come from `@expo/vector-icons/Feather`. Use the `Icon` type from `src/design/icon.ts`.
An app module that must keep its old API (`src/alpha/controls.tsx`) re-exports the display parts and keeps the old prop names.

## Catalog

One file per component: `<Name>.stories.tsx` next to it, in Component Story Format 3. The title names the role, for example `Actions/Button`.
Import types from `@storybook/react-native-web-vite`. Use `satisfies Meta<typeof Component>`.
Write a story for each variant and each state that exists in the component: empty, filled, loading, error, long text, disabled, focus (`autoFocus`).
Do not invent a state the component does not draw. A press cannot be captured in an image, so a pressable part has a `Pressed` story that uses the `pressed` prop.
A segmented control keeps one-line labels and truncates a longer label with an ellipsis. Use at most three options at 390 px.
Take content from the demo world: `.storybook/content.ts` reads `seedWorld()` from `src/server/world.ts`.
A story of a part that fills the screen (a sheet, a bar) sets `parameters: { frame: true }` and wraps itself in `Phone` from `.storybook/Phone.tsx`. All other stories get a padded paper background from `.storybook/preview.tsx`.
Interactive parts get a small wrapper component with `useState`.
Photos come from `prototypes/SpotPrototype/photos`, served at `/photos` by `.storybook/main.ts`. Map backdrops are the captures in `design/mockup/`, served at `/mockup`. An SVG data URI does not load in react-native-web `Image`.
Build with `npm run catalog:build`. The site in `design/catalog/` opens without the app but needs an HTTP server: Storybook does not run from `file://`.

## Images for review

`design/capture-images.mjs` starts a static server on `design/catalog/`, reads `index.json` for the story list, and calls `npx -y playwright@1 screenshot --channel msedge --viewport-size=390,844 --full-page` once per story.
Output: `design/images/<story-id>.png`, ignored by git. 98 stories take about 6 minutes.
The script starts each capture with an asynchronous process. A synchronous spawn blocks the server in the same process and hangs.
The viewport is 844 px high, so a short story shows white space below it. Judge only the area above.

## Token lint

`design/eslint.config.mjs`, run by `npm run lint:tokens` and by `npm run check` before the tests.
Scope: `src/design/**` and `src/alpha/controls.tsx`, except `src/design/tokens.ts`.
Rules: `react-native/no-color-literals`, and `no-restricted-syntax` selectors for hex strings, numeric literals in size, spacing, radius and opacity style keys (zero is allowed), negative sizes, `fontFamily`, `fontWeight`, and literal `size` or `color` attributes in JSX.
No custom rule code. Add a converted file to the `files` list when you convert it.
To check the lint: add `color: '#ff0000'` to a converted style and expect a failure.
