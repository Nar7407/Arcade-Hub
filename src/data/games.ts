import type { Game } from '../types/game';
import {
  BREACH_PROTOCOL_DEMO_HTML,
  HELLCELL_DEMO_HTML,
  SPORE_LINE_DEMO_HTML,
} from './demoGames';

export const GAMES_REGISTRY: Game[] = [
  {
    id: 'hellcell',
    slug: 'hellcell',
    title: 'Hellcell',
    tagline: 'High-tempo subterranean arena shooter with escalations every wave.',
    description:
      'Drop into a sealed brutalist furnace bay overrun by rogue security drones, telegraphed chargers, and orbiting rail turrets. Chain dashes across steel grates, manage your hull integrity, and push your high score across escalating containment waves.',
    category: 'FPS',
    tags: ['Arena', '3D', 'Wave Survival', 'Sci-Fi'],
    badges: ['NEW', '3D'],
    inputs: ['Desktop', 'Gamepad'],
    version: '1.2.0',
    releaseDate: '2026-12-20',
    thumbnail: '/src/assets/images/hellcell_cover_1798435541448.jpg',
    fallbackGradient:
      'linear-gradient(135deg, #09090b 0%, #27150d 48%, #7c2d12 100%)',
    embedUrl: '/games/hellcell/index.html',
    featured: true,
    controls: [
      { key: 'WASD / Arrows', action: 'Move across the bay' },
      { key: 'Mouse', action: 'Aim reticle' },
      { key: 'Click / Space', action: 'Fire pulse rifle' },
      { key: 'Shift', action: 'Evasive dash' },
      { key: 'ESC / P', action: 'Pause containment' },
      { key: 'R', action: 'Instant restart' },
    ],
    demoHtml: HELLCELL_DEMO_HTML,
  },
  {
    id: 'breach-protocol',
    slug: 'breach-protocol',
    title: 'Breach Protocol',
    tagline: 'Slip past sweeping searchlights and compromise every rooftop relay.',
    description:
      'A tight, minimalist stealth-tactics prototype set on a rain-slicked compound at midnight. Time your movement behind concrete bulkheads, burst across amber cone gaps with tactical dashes, and breach all three relay terminals before exposure hits 100%.',
    category: 'Tactical',
    tags: ['Stealth', 'Top-Down', 'Grid', 'Nocturnal'],
    badges: ['NEW'],
    inputs: ['Desktop', 'Mobile Touch'],
    version: '0.9.4',
    releaseDate: '2026-12-12',
    thumbnail: '/src/assets/images/breach_protocol_cover_1798435542105.jpg',
    fallbackGradient:
      'linear-gradient(135deg, #090b10 0%, #1e293b 55%, #78350f 100%)',
    embedUrl: '/games/breach-protocol/index.html',
    controls: [
      { key: 'WASD / Arrows', action: 'Move operative' },
      { key: 'Space', action: 'Sprint dash across cones' },
      { key: 'ESC / P', action: 'Suspend operation' },
      { key: 'R', action: 'Restart floor' },
    ],
    demoHtml: BREACH_PROTOCOL_DEMO_HTML,
  },
  {
    id: 'spore-line',
    slug: 'spore-line',
    title: 'Spore Line',
    tagline: 'Perspective transit runner threading a bioluminescent basalt cavern.',
    description:
      'Switch between three suspended cavern rails at escalating speed while harvesting volatile amber spore cores. Vault collapsed pylons before impact, chain clean stretches for higher velocity multipliers, and survive the deep line.',
    category: 'Action',
    tags: ['Runner', '3D', 'Arcade', 'Endless'],
    badges: ['3D'],
    inputs: ['Desktop', 'Mobile Touch', 'Gamepad'],
    version: '1.0.2',
    releaseDate: '2026-11-30',
    thumbnail: '/src/assets/images/spore_line_cover_1798435542552.jpg',
    fallbackGradient:
      'linear-gradient(135deg, #070b0b 0%, #134e4a 52%, #18181b 100%)',
    embedUrl: '/games/spore-line/index.html',
    controls: [
      { key: 'A / D or Arrows', action: 'Switch rail track' },
      { key: 'Space / W / Up', action: 'Jump over pylon barrier' },
      { key: 'Touch Buttons', action: 'Mobile rail steering & jump' },
      { key: 'ESC / P', action: 'Pause transit' },
      { key: 'R', action: 'Restart run' },
    ],
    demoHtml: SPORE_LINE_DEMO_HTML,
  },
];
