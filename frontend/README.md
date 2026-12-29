# Solidify: the front end

React and Vite, plain JavaScript, hand-written CSS. See the root README for
how to run it and for the tests.

| Folder | What is in it |
|---|---|
| `src/App.jsx` | decides: demo, or the notes of a signed-in person |
| `src/DemoApp.jsx`, `src/demo/` | the demo with sample notes, only in the browser |
| `src/SignedInApp.jsx`, `src/signedIn/` | the notes from the API: loading, saving one after the other, problems |
| `src/pages/` | one file per page, the same for both |
| `src/components/` | parts used by more than one page |
| `src/review/` | what an answer changes: the state of the app and the date rules |
| `src/api.js` | every request to the API, and the renewal of the sign-in |
| `src/styles/solidify.css` | the whole look, described in `docs/design-system.md` |
| `e2e/` | browser tests |
