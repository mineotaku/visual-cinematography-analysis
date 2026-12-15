import type { CameraShotCategory } from '../types/cinematography';

export interface CuratedFrame {
  id: string;
  title: string;
  fileName: string;
  imageUrl: string;
  shotHint: CameraShotCategory;
  colourHint: string;
  lightingHint: string;
  expressionHint: string;
  mood: string;
  caption: string;
  samplePalette: string[];
}

export const CURATED_FRAMES: CuratedFrame[] = [
  {
    id: 'midnight-alley',
    title: 'Midnight Rain Alley',
    fileName: 'midnight_rain_wide.jpg',
    imageUrl: '/src/assets/images/hero_cinematic_wide_1796705032615.jpg',
    shotHint: 'Long Shot',
    colourHint: 'Teal & Orange',
    lightingHint: 'Low-Key Lighting',
    expressionHint: 'Facial expression unavailable',
    mood: 'Isolation',
    caption:
      'Symmetrical urban framing pits cool teal mist against warm tungsten street reflections, emphasizing solitude.',
    samplePalette: ['#0B171D', '#184752', '#C96D29', '#2B363C', '#E8A85B'],
  },
  {
    id: 'golden-train',
    title: 'Golden Hour Window',
    fileName: 'golden_hour_closeup.jpg',
    imageUrl: '/src/assets/images/sample_closeup_warm_1796705031846.jpg',
    shotHint: 'Close-Up',
    colourHint: 'Warm Tone',
    lightingHint: 'Low-Key Lighting',
    expressionHint: 'Sadness / Contemplation',
    mood: 'Nostalgia',
    caption:
      'Tight facial framing paired with directional sunset amber invites the audience directly into quiet reflection.',
    samplePalette: ['#1B140E', '#4F3624', '#C47E3E', '#7A593E', '#E3B071'],
  },
  {
    id: 'canyon-twilight',
    title: 'Canyon Horizon Ridge',
    fileName: 'canyon_silhouette_ews.jpg',
    imageUrl: '/src/assets/images/sample_silhouette_desert_1796705028248.jpg',
    shotHint: 'Extreme Wide Shot',
    colourHint: 'Teal & Orange',
    lightingHint: 'Silhouette Lighting',
    expressionHint: 'Facial expression unavailable',
    mood: 'Scale & Solitude',
    caption:
      'An unlit human outline against an expansive glowing horizon prioritizes environmental scale over individual detail.',
    samplePalette: ['#110F0F', '#293948', '#4A3628', '#C67B39', '#F0B660'],
  },
  {
    id: 'venetian-noir',
    title: 'Venetian Blinds Noir',
    fileName: 'detective_noir_bw.jpg',
    imageUrl: '/src/assets/images/sample_noir_bw_1796705031800.jpg',
    shotHint: 'Medium Shot',
    colourHint: 'Black & White',
    lightingHint: 'Low-Key Lighting',
    expressionHint: 'Neutral / Guarded',
    mood: 'Suspense',
    caption:
      'Hard directional light sliced through window blinds builds classic film-noir geometry and psychological tension.',
    samplePalette: ['#0D0D0D', '#282828', '#525252', '#949494', '#D9D9D9'],
  },
  {
    id: 'sunlit-loft',
    title: 'Sunlit Studio Loft',
    fileName: 'filmmaker_loft_highkey.jpg',
    imageUrl: '/src/assets/images/sample_highkey_studio_1796705033297.jpg',
    shotHint: 'Medium Shot',
    colourHint: 'Neutral Natural',
    lightingHint: 'High-Key Lighting',
    expressionHint: 'Happiness',
    mood: 'Optimism',
    caption:
      'Abundant diffused window light lifts shadows across the loft, pairing open body language with upbeat emotional clarity.',
    samplePalette: ['#D4D8DB', '#9FA4A3', '#685E53', '#2E2B29', '#E9ECEF'],
  },
];

export const FILMMAKER_ROLES = [
  'Film Student',
  'Beginner Director',
  'Cinematographer',
  'Film Editor',
  'Colour Grading Artist',
  'Photographer',
  'Content Creator',
  'Cinema Enthusiast',
];

export interface LearnItem {
  code?: string;
  name: string;
  summary: string;
  storytellingRole: string;
  visualCues: string[];
  swatches?: string[];
  sampleFrameId?: string;
}

export const LEARN_SECTIONS: Record<
  'shots' | 'colour' | 'lighting' | 'expression',
  {
    title: string;
    subtitle: string;
    items: LearnItem[];
  }
> = {
  shots: {
    title: 'Camera Shot Scale & Framing',
    subtitle:
      'Shot distance controls how emotionally close or spatially detached the viewer feels from the subject.',
    items: [
      {
        code: 'ECU',
        name: 'Extreme Close-Up',
        summary:
          'Isolates a tiny detail such as eyes, lips, hands, or a critical story object across the entire frame.',
        storytellingRole:
          'Generates peak dramatic tension, reveals concealed anxiety, or alerts the viewer to an essential plot detail.',
        visualCues: [
          'Minimal or absent background context',
          'Very shallow depth of field',
          'Single micro-detail fills 70%+ of frame area',
        ],
      },
      {
        code: 'CU',
        name: 'Close-Up',
        summary:
          'Frames a character from the shoulders or collar up, making facial expressions the focal point.',
        storytellingRole:
          'Builds empathy and emotional intimacy, allowing subtle eye movements to carry dialogue-free storytelling.',
        visualCues: [
          'Head and shoulders occupy primary vertical axis',
          'Background softly compressed into bokeh',
          'Clear eye-line direction establishes focus',
        ],
        sampleFrameId: 'golden-train',
      },
      {
        code: 'MS',
        name: 'Medium Shot',
        summary:
          'Captures the subject roughly from the waist upward while keeping immediate surroundings legible.',
        storytellingRole:
          'The workhorse of narrative dialogue—balances facial expression with gesture, posture, and room geography.',
        visualCues: [
          'Subject framed from waist or mid-torso to head',
          'Gestures and props clearly visible',
          'Natural conversational perspective',
        ],
        sampleFrameId: 'venetian-noir',
      },
      {
        code: 'LS',
        name: 'Long Shot',
        summary:
          'Shows the subject head-to-toe within their architectural or natural environment.',
        storytellingRole:
          'Connects character movement to physical space, revealing how posture interacts with architecture or crowds.',
        visualCues: [
          'Full human figure visible head to feet',
          'Environment frames the subject with clear headroom',
          'Strong sense of spatial depth and perspective lines',
        ],
        sampleFrameId: 'midnight-alley',
      },
      {
        code: 'EWS',
        name: 'Extreme Wide Shot',
        summary:
          'Prioritizes sweeping landscape, cityscapes, or vast interiors where people appear tiny or absent.',
        storytellingRole:
          'Establishes setting, geographic scale, vulnerability, or isolation at the opening or closing of a sequence.',
        visualCues: [
          'Horizon or vast architecture dominates the composition',
          'Human subjects occupy less than 15% of frame height',
          'Deep focus across foreground, midground, and background',
        ],
        sampleFrameId: 'canyon-twilight',
      },
    ],
  },
  colour: {
    title: 'Colour Grading & Chromatic Mood',
    subtitle:
      'Colour palettes guide subconscious emotional response before a single line of dialogue is spoken.',
    items: [
      {
        name: 'Teal & Orange',
        summary:
          'Pairs cool cyan-teal shadows and environments against warm amber-orange highlights and skin tones.',
        storytellingRole:
          'Maximizes figure-ground separation using complementary colours on the colour wheel, lending sleek cinematic punch.',
        visualCues: [
          'Cool blue-green ambient shadows',
          'Warm tungsten highlights or natural skin contrast',
          'High perceived visual depth',
        ],
        swatches: ['#0B171D', '#184752', '#2E6F78', '#C96D29', '#E8A85B'],
        sampleFrameId: 'midnight-alley',
      },
      {
        name: 'Warm Tone',
        summary:
          'Dominated by golden amber, ochre, soft copper, and warm sunlit neutrals across midtones and highlights.',
        storytellingRole:
          'Evokes nostalgia, romance, safety, intimacy, or sun-baked heat depending on saturation and contrast.',
        visualCues: [
          'Positive red-to-blue channel balance',
          'Golden hour or tungsten practical illumination',
          'Soft shadow roll-off in warm browns',
        ],
        swatches: ['#2A1B12', '#5C3A21', '#A6632E', '#D4924A', '#F0C78A'],
        sampleFrameId: 'golden-train',
      },
      {
        name: 'Cool Tone',
        summary:
          'Shifts midtones and shadows toward steel blue, slate cyan, or crisp desaturated emerald.',
        storytellingRole:
          'Communicates isolation, clinical detachment, quiet calm, grief, or impending suspense.',
        visualCues: [
          'Negative red-to-blue balance',
          'Overcast daylight, moonlight, or fluorescent practicals',
          'Restrained skin warmth',
        ],
        swatches: ['#0D1621', '#1B2D42', '#355470', '#6B8CA6', '#B7CBD9'],
      },
      {
        name: 'Black & White',
        summary:
          'Removes chroma entirely so luminance, texture, shape, and tonal contrast carry 100% of the visual story.',
        storytellingRole:
          'Timeless documentary gravitas, classic noir tension, and heightened focus on light geometry and facial structure.',
        visualCues: [
          'Mean saturation near 0%',
          'Emphasis on micro-contrast and film grain',
          'Pure light-and-shadow composition',
        ],
        swatches: ['#0A0A0A', '#2E2E2E', '#5E5E5E', '#A1A1A1', '#E5E5E5'],
        sampleFrameId: 'venetian-noir',
      },
    ],
  },
  lighting: {
    title: 'Lighting Styles & Tonal Ratios',
    subtitle:
      'Where light falls—and where it is withheld—shapes depth, genre expectations, and psychological weight.',
    items: [
      {
        name: 'Low-Key Lighting',
        summary:
          'Deep, dominant shadows with selective, directional pools of key light and crisp falloff.',
        storytellingRole:
          'Core visual language of thrillers, neo-noir, and drama—signals mystery, danger, internal conflict, or secrecy.',
        visualCues: [
          'Histogram heavily weighted toward shadows (0–64)',
          'High contrast ratio between key side and fill side',
          'Rich black levels anchor the frame',
        ],
        sampleFrameId: 'venetian-noir',
      },
      {
        name: 'High-Key Lighting',
        summary:
          'Bright, even illumination with soft fill light that lifts dark shadows across the scene.',
        storytellingRole:
          'Common in comedies, commercial cinema, and hopeful sequences—communicates openness, clarity, and warmth.',
        visualCues: [
          'Histogram weighted toward upper midtones and highlights',
          'Minimal harsh shadow edges',
          'Clean, airy environmental readability',
        ],
        sampleFrameId: 'sunlit-loft',
      },
      {
        name: 'Silhouette Lighting',
        summary:
          'Strong illumination behind the subject leaves the foreground figure rendered as a dark graphic outline.',
        storytellingRole:
          'Creates mythic anonymity, dramatic reveal, or existential scale by stripping away facial detail.',
        visualCues: [
          'Bimodal histogram: bright sky/backdrop + crushed subject blacks',
          'High edge contrast around subject contour',
          'Subject facial features intentionally unlit',
        ],
        sampleFrameId: 'canyon-twilight',
      },
      {
        name: 'Balanced Lighting',
        summary:
          'Naturalistic exposure distributing detail evenly across shadows, midtones, and highlights.',
        storytellingRole:
          'Grounds realism and documentary immersion without calling overt stylistic attention to the lighting setup.',
        visualCues: [
          'Smooth bell-shaped luminance distribution',
          'Preserved highlight and shadow texture',
          'Motivated, true-to-life light direction',
        ],
      },
    ],
  },
  expression: {
    title: 'Visual Expression & Composition Principles',
    subtitle:
      'Study how expression, subject placement, and aspect ratio contribute to storytelling.',
    items: [
      {
        name: 'Visible Facial Expressions',
        summary:
          'Visible cues in the eyes, brow, and mouth can suggest an expression when the face is clearly shown.',
        storytellingRole:
          'Framing determines how much of a performance the audience can read. Wide shots and silhouettes rely more heavily on posture and movement.',
        visualCues: [
          'Requires legible eyes, brow, and mouth geometry',
          'Single-frame cues never replace dialogue, score, or editing context',
          'Pairs closely with Close-Up and Medium Shot framing',
        ],
        sampleFrameId: 'sunlit-loft',
      },
      {
        name: 'Rule of Thirds & Negative Space',
        summary:
          'Places focal anchors along intersecting third lines while leaving intentional open room in the direction of gaze.',
        storytellingRole:
          'Directs visual rhythm naturally; excess negative space above or beside a subject amplifies loneliness or anticipation.',
        visualCues: [
          'Eyes aligned near upper horizontal third',
          'Leading room opens in front of moving or looking subjects',
          'Asymmetric balance feels organic rather than static',
        ],
        sampleFrameId: 'golden-train',
      },
      {
        name: 'Cinema Aspect Ratios',
        summary:
          'Frame geometry (1.33:1 Academy, 1.85:1 Theatrical Flat, 16:9 HD, 2.39:1 Anamorphic Scope) alters visual tension.',
        storytellingRole:
          'Wider ratios excel at landscapes and multi-character staging; taller ratios heighten vertical intimacy and claustrophobia.',
        visualCues: [
          'Calculated deterministically from unmodified frame dimensions',
          '16:9 (1.78:1) is standard digital cinema/streaming',
          '2.39:1 creates sweeping horizontal immersion',
        ],
        sampleFrameId: 'canyon-twilight',
      },
    ],
  },
};
