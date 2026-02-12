# AGENTS.md

This file contains essential information for AI agents working on the Neon Pong 80s codebase.

## Project Overview

Neon Pong 80s is a retro-styled Pong arcade game built with Astro 4.0 and Sass. It's a static site with neon visual effects and classic gameplay.

## Build Commands

```bash
# Development server (runs on port 3000)
npm run dev
npm start              # alias for dev

# Production build
npm run build

# Preview production build
npm run preview

# Direct Astro CLI access
npm run astro
```

**Note:** No test framework or linting is currently configured.

## Type Checking

```bash
# Run TypeScript check (project extends astro/tsconfigs/strict)
npx tsc --noEmit
```

## Project Structure

```
src/
├── components/          # Astro components (empty currently)
├── layouts/
│   └── Layout.astro     # Base HTML layout with global styles
├── pages/
│   └── index.astro      # Main game page
├── scripts/
│   └── pong.js          # Game logic (~480 lines)
└── styles/
    └── main.scss        # Neon styling (~440 lines)

public/                  # Static assets
```

## Code Style Guidelines

### JavaScript/TypeScript

**Naming Conventions:**
- Variables/functions: `camelCase` (e.g., `gameState`, `startGame`)
- Classes: `PascalCase` (e.g., `Particle`)
- Constants: `UPPER_SNAKE_CASE` (e.g., `GAME_CONFIG`, `WINNING_SCORE`)

**Formatting:**
- No semicolons at end of statements
- Use single quotes for strings
- Use template literals for string interpolation
- 2-space indentation
- No trailing commas in objects/arrays

**Language Features:**
- ES6+ features encouraged: `const`/`let`, arrow functions, destructuring
- ES Modules: `"type": "module"` in package.json
- Modern DOM APIs: `requestAnimationFrame`, `devicePixelRatio`

**Error Handling:**
- Use optional chaining and nullish coalescing where appropriate
- Check for null/undefined before accessing properties
- Use early returns to avoid deep nesting

### Astro Components

**Frontmatter Pattern:**
```astro
---
export interface Props {
  title: string;
}
const { title } = Astro.props;
---
```

**Style Integration:**
- Use `<style lang="scss">` for Sass
- Import shared styles with `@use '../styles/filename.scss';`
- Use `<style is:global>` sparingly for global styles
- Place shared SCSS in `src/styles/`

**Props:**
- Always define TypeScript interfaces for component props
- Destructure props from `Astro.props`

### Sass/SCSS

**Syntax:**
- Use modern `@use` instead of deprecated `@import`
- Organize with CSS custom properties in `:root` for theming
- Use BEM-like naming: `.game-container`, `.player-score`, `.neon-text-pink`
- Use nesting but avoid excessive depth (max 3 levels)

**Conventions:**
```scss
// Section headers
// ============================================

// CSS custom properties
:root {
  --neon-pink: #ff00ff;
}

// Class naming
.component-name {
  &__element { }
  &--modifier { }
}
```

### Language Mixing

This codebase uses mixed languages intentionally:
- **Code (JS/TS):** English variable/function names
- **Comments:** Spanish preferred (existing convention)
- **UI Text:** Spanish (target audience)
- **Documentation:** Either language acceptable

Maintain existing patterns when modifying files.

## Import Guidelines

**JavaScript:**
- Use relative imports for local modules
- Group imports: built-ins first, then third-party, then local

**Sass:**
- Use `@use` with relative paths
- Place `@use` statements at the top of style blocks

**Astro:**
- Component imports are automatic based on file location
- Script imports use standard `<script src="/path">` tags

## Canvas & Game Development

**Patterns Used:**
- HiDPI support: Scale canvas using `devicePixelRatio`
- Use `ctx.save()` and `ctx.restore()` for state management
- Animation loop with `requestAnimationFrame`
- Object pooling for particles (filter dead particles from array)

## Audio Guidelines

**Web Audio API:**
- Lazily initialize `AudioContext` on first user interaction
- Always check for AudioContext availability before use
- Clean up oscillators with `stop()` to prevent memory leaks

## Testing

**Current Status:** No testing framework is configured.

To add tests, consider:
- **Vitest** for unit testing JavaScript logic
- **Playwright** for end-to-end game testing

## Dependencies

**Production:**
- `astro: ^4.0.0` - Static site generator

**Development:**
- `sass: ^1.69.0` - CSS preprocessor

## Configuration Files

- `astro.config.mjs` - Server config (port 3000)
- `tsconfig.json` - Extends `astro/tsconfigs/strict`
- No ESLint, Prettier, or other linting configured

## Common Tasks

**Adding a new component:**
1. Create `.astro` file in `src/components/`
2. Define Props interface in frontmatter
3. Add styles with `lang="scss"` if needed

**Adding a new page:**
1. Create `.astro` file in `src/pages/`
2. Use Layout component if needed
3. Access via URL path matching filename

**Modifying game logic:**
1. Edit `src/scripts/pong.js`
2. Maintain game loop structure
3. Use existing particle system patterns

## Performance Notes

- Canvas is double-buffered via `devicePixelRatio` scaling
- Particle system auto-cleans dead particles
- Use `requestAnimationFrame` for all animations
- Avoid layout thrashing in game loop

## Browser Support

- Modern browsers with ES6+ support
- Requires Canvas 2D context
- Web Audio API for sound (gracefully degrades)
