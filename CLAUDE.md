# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Ichigo Journey** is a 2D action RPG built with the Excalibur.js game engine (v0.32.0), TypeScript, and Vite. It features a Bleach anime-inspired combat system with shinigami, hollows, and other factions.

## Common Commands

```bash
npm run dev          # Start development server (http://localhost:5173)
npm run build        # TypeScript compile + Vite production build
npm run serve        # Preview production build (http://localhost:4173)
npm run test         # Build and run Playwright visual regression tests
npm run test:integration-update  # Update test snapshots
```

Node version: 22.22.0 (see .nvmrc)

## Architecture

### Core Systems (src/core/)

**Event Bus** (`src/core/events/event-bus.ts`): Singleton event emitter for decoupled cross-system communication. Type-safe with `GameEventName` and `GameEventPayload` types.

**Game State** (`src/core/state/game-state.ts`): Centralized state manager with localStorage persistence. Manages PlayerState, GameSessionState, and CombatState. Supports auto-save and state change listeners.

### Actor System (src/actors/)

**CombatActor** (`src/actors/base/combat-actor.ts`): Base class for all combat-enabled characters. Manages health, stats, abilities, movement, and dash mechanics. Uses faction-based combat (shinigami, hollow, quincy, neutral).

**CharacterFactory** (`src/actors/factories/character-factory.ts`): Data-driven character creation from config files in `src/config/characters/`.

**ECS Components** (`src/actors/components/`): HealthComponent, StatsComponent, AbilityComponent following Excalibur's component pattern.

### Animation System (src/systems/animation/)

**AnimationController**: Manages state transitions with directional animations (idle, walk) and non-directional animations (attack1-3, dash, hurt, death, special). Features animation locking and combo progression.

### Scene Management (src/scenes/)

**GameScene** (`src/scenes/base/game-scene.ts`): Base class with lifecycle hooks, transition effects, and automatic event subscription cleanup.

### Key Configuration (src/config/constants.ts)

- Resolution: 960x540 (16:9, scales to 1080p/4K)
- Player speed: 200, Dash speed: 450, Dash duration: 180ms
- Combo system: 3 max hits, 500ms combo window
- Input: WASD/arrows (move), J/Z (attack), K/X (dash), L/C (special)

## Project Structure

```
src/
├── abilities/       # Ability implementations (MeleeAbility, ProjectileAbility)
├── actors/          # Actor classes, components, and factories
├── config/          # Game constants and character configs
├── core/            # EventBus and GameState singletons
├── resources/       # Asset loading (sprites, tilesets)
├── scenes/          # Scene implementations
├── systems/         # Animation system
├── types/           # TypeScript interfaces
├── ui/              # UI components (HealthBar, AbilityBar)
└── main.ts          # Engine initialization
```

## Key Patterns

- **Stat Modifiers**: Flat bonuses and multipliers with optional duration (`StatModifier` in combat-actor.ts)
- **Faction Combat**: Characters only damage actors from different factions
- **Animation Locking**: Non-looping animations block input until complete
- **Scene Data Passing**: Scenes can receive transition data (spawn positions, etc.)
- **Debug Mode**: Enable via `GameState.getInstance().setDebugMode(true)` for event tracing

## Testing

Playwright visual regression tests run against the Vite preview server (port 4173). Snapshots stored in `tests/main.spec.ts-snapshots/`.

## Build Notes

- Vite plugin handles Tiled .tsx files (prevents React JSX interpretation)
- Excalibur excluded from Vite's dependency optimization
- Assets not inlined (Excalibur requirement)
- Relative base path for itch.io deployment
