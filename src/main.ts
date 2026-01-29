import { Color, DisplayMode, Engine, FadeInOut } from 'excalibur';
import { TestScene } from './scenes/test-scene';
import { LoadingScene } from './scenes/base/loading-scene';
import { GAME_CONFIG } from './config/constants';
import { gameState } from './core/state/game-state';
import { eventBus } from './core/events/event-bus';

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
game.start('test', {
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

// Export game instance for debugging
(window as unknown as { game: Engine }).game = game;
