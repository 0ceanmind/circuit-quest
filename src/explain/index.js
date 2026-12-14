// Every file in ./parts/ default-exports one explainer: { id, title, tagline, chapters: [{ title, caption, build(ctx) }] }
const mods = import.meta.glob('./parts/*.js', { eager: true });

export const REGISTRY = {};
for (const m of Object.values(mods)) {
  const ex = m.default;
  if (ex && ex.id) REGISTRY[ex.id] = ex;
}
