import { tileToWorldCenter } from '../../maps/karakura-town/landmarks';
import type { NpcConfig, NpcPatrolPoint } from '../../types/npc-types';

function point(tileX: number, tileY: number, waitMs = 1000): NpcPatrolPoint {
  const world = tileToWorldCenter(tileX, tileY);
  return {
    x: world.x,
    y: world.y,
    waitMs,
  };
}

function spawn(tileX: number, tileY: number) {
  return tileToWorldCenter(tileX, tileY);
}

export const KARAKURA_TOWN_NPCS: ReadonlyArray<NpcConfig> = [
  {
    id: 'kisuke-urahara',
    name: 'Kisuke Urahara',
    role: 'shopkeeper',
    spawn: spawn(16, 25),
    interactionRadius: 230,
    patrol: {
      speed: 72,
      loop: true,
      points: [point(16, 25, 1400), point(18, 25, 800), point(14, 25, 800)],
    },
    dialogue: [
      { text: 'Business is calm today. Karakura has that peaceful afternoon glow.' },
      { text: 'If anything strange appears near the river, come find me first.' },
    ],
    palette: {
      outfit: '#2f5b4b',
      accent: '#8dceb7',
      hair: '#f0d7a7',
    },
  },
  {
    id: 'orihime-inoue',
    name: 'Orihime Inoue',
    role: 'friend',
    spawn: spawn(43, 36),
    interactionRadius: 210,
    patrol: {
      speed: 84,
      loop: true,
      points: [point(43, 36, 900), point(47, 36, 900), point(41, 38, 1100)],
    },
    dialogue: [
      { text: 'Shopping Street smells amazing today. I almost forgot what I came for.' },
      { text: 'It feels like one of those normal days from before everything got intense.' },
    ],
    palette: {
      outfit: '#f9d8cc',
      accent: '#e2876f',
      hair: '#f0a15a',
    },
  },
  {
    id: 'yasutora-sado',
    name: 'Yasutora Sado',
    role: 'friend',
    spawn: spawn(37, 30),
    interactionRadius: 210,
    patrol: {
      speed: 68,
      loop: true,
      points: [point(37, 30, 1400), point(41, 30, 1200)],
    },
    dialogue: [
      { text: 'The square is quiet. Good place to keep watch over everyone.' },
      { text: 'If trouble starts, call me.' },
    ],
    palette: {
      outfit: '#2b3548',
      accent: '#4f7aa5',
      hair: '#1a1a1a',
    },
  },
  {
    id: 'tatsuki-arisawa',
    name: 'Tatsuki Arisawa',
    role: 'friend',
    spawn: spawn(52, 22),
    interactionRadius: 200,
    patrol: {
      speed: 88,
      loop: true,
      points: [point(52, 22, 900), point(55, 22, 900), point(49, 22, 900)],
    },
    dialogue: [
      { text: 'After classes, this whole road turns into a race track.' },
      { text: 'Try keeping up without using shunpo.' },
    ],
    palette: {
      outfit: '#315a91',
      accent: '#8fb8ff',
      hair: '#1f1f24',
    },
  },
  {
    id: 'keigo-asano',
    name: 'Keigo Asano',
    role: 'student',
    spawn: spawn(54, 24),
    interactionRadius: 210,
    patrol: {
      speed: 92,
      loop: true,
      points: [point(54, 24, 500), point(58, 24, 500), point(54, 26, 500)],
    },
    dialogue: [
      { text: 'I heard rumors about ghosts near the riverside again!' },
      { text: 'I am definitely not checking that out after sunset.' },
    ],
    palette: {
      outfit: '#4f7f3a',
      accent: '#9fd37c',
      hair: '#6b4d2e',
    },
  },
  {
    id: 'mizuiro-kojima',
    name: 'Mizuiro Kojima',
    role: 'student',
    spawn: spawn(50, 24),
    interactionRadius: 210,
    patrol: {
      speed: 74,
      loop: true,
      points: [point(50, 24, 1200), point(48, 24, 1000), point(50, 26, 1200)],
    },
    dialogue: [
      { text: 'Karakura looks ordinary from here. That is exactly why people miss things.' },
      { text: 'Calm streets can hide complicated stories.' },
    ],
    palette: {
      outfit: '#5a4d7f',
      accent: '#b29cff',
      hair: '#2f2c2a',
    },
  },
  {
    id: 'clinic-patient',
    name: 'Clinic Patient',
    role: 'resident',
    spawn: spawn(12, 41),
    interactionRadius: 190,
    patrol: {
      speed: 64,
      loop: true,
      points: [point(12, 41, 1300), point(15, 41, 900)],
    },
    dialogue: [
      { text: 'Dr. Kurosaki said I should avoid overworking today.' },
      { text: 'At least the neighborhood is peaceful enough for a slow walk.' },
    ],
    palette: {
      outfit: '#7a8a90',
      accent: '#d4dee2',
      hair: '#3a3f44',
    },
  },
  {
    id: 'stationery-owner',
    name: 'Stationery Owner',
    role: 'vendor',
    spawn: spawn(31, 37),
    interactionRadius: 210,
    patrol: {
      speed: 70,
      loop: true,
      points: [point(31, 37, 900), point(34, 37, 1200), point(31, 39, 900)],
    },
    dialogue: [
      { text: 'Students keep buying notebooks and forgetting them at the cafe.' },
      { text: 'Still, this street has more heart than any big city mall.' },
    ],
    palette: {
      outfit: '#8d5a3e',
      accent: '#f5c796',
      hair: '#3d2c1f',
    },
  },
  {
    id: 'riverside-vendor',
    name: 'Riverside Vendor',
    role: 'vendor',
    spawn: spawn(62, 46),
    interactionRadius: 220,
    patrol: {
      speed: 66,
      loop: true,
      points: [point(62, 46, 1000), point(66, 46, 900), point(70, 46, 1100)],
    },
    dialogue: [
      { text: 'The river breeze keeps the whole stand cool.' },
      { text: 'When the sun sets, this place looks straight out of an old postcard.' },
    ],
    palette: {
      outfit: '#4f707a',
      accent: '#a8d7e2',
      hair: '#312a24',
    },
  },
  {
    id: 'school-guard',
    name: 'School Guard',
    role: 'civilian',
    spawn: spawn(53, 23),
    interactionRadius: 220,
    patrol: {
      speed: 76,
      loop: true,
      points: [point(53, 23, 1000), point(57, 23, 1000), point(53, 21, 1200)],
    },
    dialogue: [
      { text: 'Keep the gate clear. Club activity crowds start soon.' },
      { text: 'Karakura High may look relaxed, but rules are rules.' },
    ],
    palette: {
      outfit: '#2f4863',
      accent: '#8cb5d6',
      hair: '#2a2a2a',
    },
  },
  {
    id: 'bike-messenger',
    name: 'Bike Messenger',
    role: 'civilian',
    spawn: spawn(41, 29),
    interactionRadius: 190,
    patrol: {
      speed: 102,
      loop: true,
      points: [point(41, 29, 600), point(48, 29, 600), point(35, 29, 600)],
    },
    dialogue: [
      { text: 'I cut through this intersection ten times a day.' },
      { text: 'If you hear brakes squealing, that is probably me.' },
    ],
    palette: {
      outfit: '#5f4444',
      accent: '#d8a4a4',
      hair: '#1f1a1a',
    },
  },
  {
    id: 'town-elder',
    name: 'Town Elder',
    role: 'resident',
    spawn: spawn(35, 26),
    interactionRadius: 220,
    patrol: {
      speed: 56,
      loop: true,
      points: [point(35, 26, 1600), point(39, 26, 1400)],
    },
    dialogue: [
      { text: 'The town has changed, but these streets still feel familiar.' },
      { text: 'Take care of Karakura and it will take care of you.' },
    ],
    palette: {
      outfit: '#6e6b5a',
      accent: '#c8c3a2',
      hair: '#d0d0d0',
    },
  },
];
