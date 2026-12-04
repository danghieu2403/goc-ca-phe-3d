import type {
  ActivityType,
  AvatarConfig,
  DrinkType,
  EmoteType,
  HairStyle,
  WeatherMode,
} from './types.js';

export interface DrinkInfo {
  id: DrinkType;
  name: string;
  shortName: string;
  emoji: string;
  cupColor: string;
  liquidColor: string;
  strawColor: string;
  isHot: boolean;
}

export const DRINK_CATALOG: Record<DrinkType, DrinkInfo> = {
  iced_milk_coffee: {
    id: 'iced_milk_coffee',
    name: 'Cà Phê Sữa Đá',
    shortName: 'Sữa đá',
    emoji: '☕',
    cupColor: '#f5efe6',
    liquidColor: '#8d5524',
    strawColor: '#e07a5f',
    isHot: false,
  },
  matcha_latte: {
    id: 'matcha_latte',
    name: 'Matcha Latte',
    shortName: 'Matcha',
    emoji: '🍵',
    cupColor: '#f7f3e9',
    liquidColor: '#76a05a',
    strawColor: '#f2cc8f',
    isHot: false,
  },
  cold_brew: {
    id: 'cold_brew',
    name: 'Cold Brew Cam Sả',
    shortName: 'Cold Brew',
    emoji: '🧊',
    cupColor: '#efe7da',
    liquidColor: '#3d2111',
    strawColor: '#f4a261',
    isHot: false,
  },
  peach_tea: {
    id: 'peach_tea',
    name: 'Trà Đào Cam Sả',
    shortName: 'Trà đào',
    emoji: '🍑',
    cupColor: '#fff6ea',
    liquidColor: '#e78b48',
    strawColor: '#e63946',
    isHot: true,
  },
};

export interface ActivityInfo {
  id: ActivityType;
  label: string;
  shortLabel: string;
  description: string;
  emoji: string;
}

export const ACTIVITY_CATALOG: Record<ActivityType, ActivityInfo> = {
  chill: {
    id: 'chill',
    label: 'Thư giãn',
    shortLabel: 'Thư giãn',
    description: 'Nhâm nhi đồ uống & trò chuyện tự do',
    emoji: '☕',
  },
  laptop: {
    id: 'laptop',
    label: 'Dùng máy tính',
    shortLabel: 'Máy tính',
    description: 'Mở laptop làm việc / chạy deadline',
    emoji: '💻',
  },
  book: {
    id: 'book',
    label: 'Đọc sách',
    shortLabel: 'Đọc sách',
    description: 'Mở sách đọc thư thái bên tách cà phê',
    emoji: '📖',
  },
  writing: {
    id: 'writing',
    label: 'Viết bài',
    shortLabel: 'Viết bài',
    description: 'Mở sổ tay & cầm bút ghi chép sáng tác',
    emoji: '✏️',
  },
};

export const ACTIVITY_LIST: ActivityInfo[] = [
  ACTIVITY_CATALOG.chill,
  ACTIVITY_CATALOG.laptop,
  ACTIVITY_CATALOG.book,
  ACTIVITY_CATALOG.writing,
];

export interface EmoteInfo {
  id: EmoteType;
  label: string;
  emoji: string;
  shortcut: string;
  durationMs: number;
}

export const EMOTE_LIST: EmoteInfo[] = [
  { id: 'wave', label: 'Vẫy tay', emoji: '👋', shortcut: '1', durationMs: 2800 },
  { id: 'heart', label: 'Thả tim', emoji: '❤️', shortcut: '2', durationMs: 2800 },
  { id: 'cheers', label: 'Cụng ly', emoji: '🥂', shortcut: '3', durationMs: 2800 },
  { id: 'coffee_sip', label: 'Nhấp cà phê', emoji: '☕', shortcut: '4', durationMs: 2800 },
  { id: 'working', label: 'Chạy deadline', emoji: '💻', shortcut: '5', durationMs: 3200 },
];

export const WEATHER_CATALOG: Record<
  WeatherMode,
  { id: WeatherMode; label: string; description: string }
> = {
  sunny: {
    id: 'sunny',
    label: 'Nắng sáng',
    description: 'Biển xanh nắng trong, ánh sáng tự nhiên & tắt đèn điện',
  },
  sunset: {
    id: 'sunset',
    label: 'Hoàng hôn',
    description: 'Ánh chiều cam tím & dây đèn vàng lung linh',
  },
  night: {
    id: 'night',
    label: 'Ban đêm',
    description: 'Trời sao lấp lánh, trăng sáng & hải đăng giữa biển đêm',
  },
  rain: {
    id: 'rain',
    label: 'Đêm mưa',
    description: 'Mưa rơi ngoài cửa kính & tiếng mưa dịu êm',
  },
};

export interface LofiTrackDef {
  id: string;
  title: string;
  subtitle: string;
  bpm: number;
  /** Chord progression: array of MIDI note numbers per bar (8 bars loop) */
  chords: number[][];
  bass: number[];
  melodyScale: number[];
  /** Optional hand-composed 8th-note melody motif (128 steps = 16 bars) */
  melodyPattern?: (number | null)[];
}

export const LOFI_TRACKS: LofiTrackDef[] = [
  {
    id: 'ocean_rhodes',
    title: 'Sóng Lặng & Phím Rhodes',
    subtitle: 'Jazz Piano Lofi · 72 BPM',
    bpm: 72,
    // 8-bar dreamy E♭ Major / C Minor Neo-Soul Café Jazz progression:
    // Fm9 -> Bb13 -> Ebmaj9 -> Cm9 -> Abmaj9 -> Gm7 -> Fm9 -> Bb9sus4
    chords: [
      [53, 56, 60, 63, 67], // Fm9
      [53, 56, 58, 62, 67], // Bb13 (smooth voice-leading)
      [55, 58, 62, 65, 67], // Ebmaj9
      [55, 58, 62, 63, 67], // Cm9
      [56, 60, 63, 67, 70], // Abmaj9
      [55, 58, 62, 65, 67], // Gm7
      [53, 56, 60, 63, 67], // Fm9
      [53, 56, 60, 62, 67], // Bb13 turnaround
    ],
    bass: [41, 46, 39, 36, 44, 43, 41, 34],
    melodyScale: [67, 70, 72, 74, 75, 77, 79, 80, 82],
    melodyPattern: [
      // Section A (Bars 0-7): Warm intimate Rhodes motif
      null, 72, null, 75, 77, null, 75, null,
      74, null, 72, null, 70, null, 67, null,
      70, null, 72, 74, null, 75, null, null,
      74, null, 72, null, 70, null, null, 67,
      72, null, 75, null, 79, null, 77, 75,
      74, null, 70, null, 74, null, 72, null,
      70, null, 68, 70, 72, null, 75, null,
      74, null, 72, null, 70, null, null, null,
      // Section B (Bars 8-15): Expressive dreamy ocean-breeze lift
      null, 75, null, 79, 80, null, 79, null,
      77, null, 75, null, 74, null, 72, null,
      74, 75, null, 79, null, 75, null, null,
      72, null, 74, 75, null, 74, 72, null,
      75, null, 79, null, 82, null, 80, 79,
      77, null, 74, null, 75, null, 74, null,
      72, null, 75, null, 77, 75, 72, null,
      70, null, 72, null, 74, null, null, null,
    ],
  },
];

export const SKIN_COLORS = ['#f7d7c4', '#f1c29b', '#e0a97f', '#c68652', '#8d5524'];
export const SHIRT_COLORS = [
  '#d97757', // đất nung ấm
  '#6b8e78', // xanh sage
  '#5b7c99', // xanh denim
  '#c9a25e', // vàng mù tạt
  '#9c6b8e', // tím pastel trầm
  '#e6dfd3', // kem sữa
  '#3f424a', // than chì
  '#c95b5b', // đỏ rượu dịu
];
export const PANTS_COLORS = ['#3b4252', '#4a3f35', '#2e3440', '#5c5346', '#3d5a80'];
export const HAIR_COLORS = ['#2b211b', '#4a3222', '#7a4b2a', '#c9975b', '#d8cfd0', '#523440'];
export const HAIR_STYLES: { id: HairStyle; label: string }[] = [
  { id: 'short', label: 'Tóc ngắn' },
  { id: 'bun', label: 'Tóc búi' },
  { id: 'beanie', label: 'Mũ len' },
  { id: 'headphones', label: 'Tai nghe' },
];

export function createRandomAvatar(): AvatarConfig {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  return {
    skinColor: pick(SKIN_COLORS),
    shirtColor: pick(SHIRT_COLORS),
    pantsColor: pick(PANTS_COLORS),
    hairStyle: pick(HAIR_STYLES).id,
    hairColor: pick(HAIR_COLORS),
    hasGlasses: Math.random() > 0.65,
  };
}

export function sanitizeRoomId(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  return cleaned || 'chill-cafe';
}

export function generateRoomId(): string {
  const words = ['chill', 'latte', 'saigon', 'hanoi', 'lofi', 'mua', 'nang', 'matcha'];
  const word = words[Math.floor(Math.random() * words.length)];
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${word}-${num}`;
}

export interface ParsedExternalMusic {
  source: 'spotify' | 'youtube';
  embedId: string;
  canonicalUrl: string;
  defaultLabel: string;
}

/**
 * Strictly parses & whitelists Spotify (track/playlist/album) and YouTube video URLs
 * so only safe official embeds can be shared across a room.
 */
export function parseExternalMusicUrl(raw: string): ParsedExternalMusic | null {
  const input = raw.trim();
  if (!input) return null;

  // Support Spotify URI form: spotify:track:xxxx
  const uriMatch = input.match(/^spotify:(track|playlist|album):([A-Za-z0-9]{10,40})$/i);
  if (uriMatch) {
    const kind = uriMatch[1].toLowerCase();
    const id = uriMatch[2];
    const labelMap: Record<string, string> = {
      track: 'Nhạc Spotify',
      playlist: 'Playlist Spotify',
      album: 'Album Spotify',
    };
    return {
      source: 'spotify',
      embedId: `${kind}/${id}`,
      canonicalUrl: `https://open.spotify.com/${kind}/${id}`,
      defaultLabel: labelMap[kind] ?? 'Spotify',
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(input.startsWith('http') ? input : `https://${input}`);
  } catch {
    return null;
  }

  const host = parsedUrl.hostname.toLowerCase().replace(/^www\./, '');

  // Spotify Web URLs (including /intl-vi/track/..., /embed/track/...)
  if (host === 'open.spotify.com' || host === 'play.spotify.com') {
    const segments = parsedUrl.pathname
      .split('/')
      .filter(Boolean)
      .filter((s) => !s.toLowerCase().startsWith('intl-') && s.toLowerCase() !== 'embed');
    const kind = segments[0]?.toLowerCase();
    const id = segments[1];
    if (
      (kind === 'track' || kind === 'playlist' || kind === 'album') &&
      id &&
      /^[A-Za-z0-9]{10,40}$/.test(id)
    ) {
      const labelMap: Record<string, string> = {
        track: 'Nhạc Spotify',
        playlist: 'Playlist Spotify',
        album: 'Album Spotify',
      };
      return {
        source: 'spotify',
        embedId: `${kind}/${id}`,
        canonicalUrl: `https://open.spotify.com/${kind}/${id}`,
        defaultLabel: labelMap[kind] ?? 'Spotify',
      };
    }
    return null;
  }

  // YouTube URLs (youtube.com/watch?v=, youtu.be/, music.youtube.com, /live/, /shorts/)
  if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtu.be'
  ) {
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = parsedUrl.pathname.split('/').filter(Boolean)[0] ?? '';
    } else if (parsedUrl.searchParams.get('v')) {
      videoId = parsedUrl.searchParams.get('v') ?? '';
    } else {
      const segs = parsedUrl.pathname.split('/').filter(Boolean);
      if (segs[0] === 'live' || segs[0] === 'shorts' || segs[0] === 'embed') {
        videoId = segs[1] ?? '';
      }
    }

    if (/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      return {
        source: 'youtube',
        embedId: videoId,
        canonicalUrl: `https://www.youtube.com/watch?v=${videoId}`,
        defaultLabel: 'Nhạc YouTube',
      };
    }
  }

  return null;
}
