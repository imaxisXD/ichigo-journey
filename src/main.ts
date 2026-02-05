import { Color, DisplayMode, Engine, FadeInOut } from 'excalibur';
import { TestScene } from './scenes/test-scene';
import { CharacterSelectScene } from './scenes/character-select-scene';
import { LoadingScene } from './scenes/base/loading-scene';
import { KarakuraTownScene } from './scenes/karakura-town-scene';
import { GAME_CONFIG } from './config/constants';
import { gameState } from './core/state/game-state';
import { eventBus } from './core/events/event-bus';

interface SceneWithGameText {
  renderGameToText?: () => string;
}

interface DebugGameWindow extends Window {
  game: Engine;
  render_game_to_text: () => string;
  advanceTime: (ms: number) => Promise<void>;
}

// Bleach RPG - Scalable Architecture
// Built with Excalibur.js + Component-based design

// Initialize game state manager
gameState.initialize({
  debugMode: true, // Enable debug logging
  autoSave: false, // Disable auto-save for development
});

// Create the game engine
const game = new Engine({
  width: GAME_CONFIG.WIDTH,
  height: GAME_CONFIG.HEIGHT,
  // FitScreenAndFill - fills entire window, maintains aspect ratio
  displayMode: DisplayMode.FitScreenAndFill,
  // Smooth HD rendering
  pixelArt: false,
  antialiasing: true,
  // Suppress the play button for instant start
  suppressPlayButton: true,
  // Fixed update for physics (60 updates per second)
  fixedUpdateFps: 60,
  // Use WebGL for better performance
  configurePerformanceCanvas2DFallback: {
    allow: false, // Force WebGL, don't fall back to Canvas2D
  },
  scenes: {
    'character-select': CharacterSelectScene,
    'karakura-town': KarakuraTownScene,
    test: TestScene,
    loading: LoadingScene,
  },
});

// Set up global event handlers
eventBus.on('game:over', (payload) => {
  console.log(`[Game] Game Over - Reason: ${payload.reason}`);
  // TODO: Show game over screen
});

eventBus.on('scene:loaded', (payload) => {
  console.log(`[Game] Scene loaded: ${payload.sceneId}`);
});

// Start the game with the test scene
game.start('character-select', {
  inTransition: new FadeInOut({
    duration: 300,
    direction: 'in',
    color: Color.Black,
  }),
}).then(() => {
  console.log('=== Bleach RPG Started ===');
  console.log(`Resolution: ${GAME_CONFIG.WIDTH}x${GAME_CONFIG.HEIGHT}`);
  console.log('Architecture: Event-driven + Component-based');
  console.log('');
  console.log('New Features:');
  console.log('  - Event Bus for cross-system communication');
  console.log('  - Component system (Health, Stats, Abilities)');
  console.log('  - Character factory for easy character creation');
  console.log('  - Ability system with projectiles');
  console.log('  - Scene base class with transitions');
  console.log('  - UI components (Health bar, Ability bar)');

  // Emit game started event
  eventBus.emit('game:started', {});
}).catch((error) => {
  console.error('Failed to start game:', error);
});

// Export deterministic hooks for automation/debugging.
const debugWindow = window as unknown as DebugGameWindow;
debugWindow.game = game;
debugWindow.render_game_to_text = () => {
  const scene = game.currentScene as SceneWithGameText;
  if (scene && typeof scene.renderGameToText === 'function') {
    return scene.renderGameToText();
  }

  return JSON.stringify({
    mode: game.currentSceneName,
    coordinateSystem: 'origin top-left, +x right, +y down',
    actors: game.currentScene?.actors.length ?? 0,
  });
};

debugWindow.advanceTime = async (ms: number): Promise<void> => {
  const targetMs = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  // Keep browser-driven update flow for reliable keyboard/mouse integration
  // with automation clients that synthesize DOM input events.
  await new Promise<void>((resolve) => {
    setTimeout(resolve, targetMs);
  });
};
