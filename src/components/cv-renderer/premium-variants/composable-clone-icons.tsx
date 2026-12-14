import {
  Anchor,
  Award,
  Bike,
  BookOpen,
  Briefcase,
  Camera,
  Code2,
  Coffee,
  Compass,
  Dumbbell,
  FolderKanban,
  Gamepad2,
  GraduationCap,
  Languages,
  Music,
  Palette,
  Plane,
  Users,
} from 'lucide-react';

/** Maps CV section keys to consistent outline icons inside solid section bars. */
export function pickSectionIcon(sectionKey: string, color: string) {
  const props = { width: 13, height: 13, strokeWidth: 1.9, color, 'aria-hidden': true as const };
  switch (sectionKey) {
    case 'workExperience': return <Briefcase {...props} />;
    case 'education': return <GraduationCap {...props} />;
    case 'languages': return <Languages {...props} />;
    case 'recommendations': return <Users {...props} />;
    case 'projects': return <FolderKanban {...props} />;
    case 'certifications': return <Award {...props} />;
    default: return <Compass {...props} />;
  }
}

/** Maps user interests to editorial warm-accent outline icons inside the 2x2 grid. */
export function pickInterestOutlineIcon(label: string, color: string) {
  const l = label.toLowerCase();
  const props = { width: 20, height: 20, strokeWidth: 1.6, color, 'aria-hidden': true as const };
  if (/travel|flight|world|trip|viaj|reizen/.test(l)) return <Plane {...props} />;
  if (/gam|esport|play|console/.test(l)) return <Gamepad2 {...props} />;
  if (/music|piano|guitar|audio|sing|música/.test(l)) return <Music {...props} />;
  if (/gym|fit|workout|lift|sport|crossfit|training/.test(l)) return <Dumbbell {...props} />;
  if (/photo|camera|film|cinema|foto/.test(l)) return <Camera {...props} />;
  if (/read|book|write|literat|typo|font/.test(l)) return <BookOpen {...props} />;
  if (/bike|cycl|run|hike|fiet/.test(l)) return <Bike {...props} />;
  if (/sail|sea|ocean|maritime|boat/.test(l)) return <Anchor {...props} />;
  if (/art|paint|design|ui|craft|sketch/.test(l)) return <Palette {...props} />;
  if (/code|tech|dev|ai|hack|web/.test(l)) return <Code2 {...props} />;
  if (/coffee|cook|food|culinar|bake/.test(l)) return <Coffee {...props} />;
  return <Compass {...props} />;
}

/** Computes relative luminance [0..1] for a 6-digit hex color string. */
export function hexLuminance(hex: string): number {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-f]{6}$/i.test(clean)) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Mixes a 6-digit hex color toward white by weight [0..1]. */
export function mixHexWithWhite(hex: string, weightWhite: number): string {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-f]{6}$/i.test(clean)) return hex;
  const mix = (idx: number) => {
    const ch = parseInt(clean.slice(idx, idx + 2), 16);
    return Math.round(ch * (1 - weightWhite) + 255 * weightWhite).toString(16).padStart(2, '0');
  };
  return `#${mix(0)}${mix(2)}${mix(4)}`;
}
