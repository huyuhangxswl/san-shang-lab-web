import {
  BrainCircuit,
  BriefcaseBusiness,
  CalendarClock,
  CloudRain,
  Coins,
  Compass,
  Fence,
  Fingerprint,
  Focus,
  HeartHandshake,
  HeartPulse,
  Lightbulb,
  MessagesSquare,
  Mountain,
  NotebookTabs,
  Palette,
  Radar,
  Rocket,
  Scale,
  Swords,
  Target,
  Wind,
  type LucideIcon,
} from 'lucide-react';

/**
 * 同一套 22px 网格、圆角线端、1.75 线宽的矢量图标，
 * 替换原小程序 28×28 的位图表情，缩放时保持清晰。
 */
const GLYPHS: Record<string, LucideIcon> = {
  iq: BrainCircuit,
  eq: HeartHandshake,
  fq: Coins,
  aq: Mountain,
  hq: HeartPulse,
  de: Scale,
  da: Rocket,
  mq: Wind,
  sq: Lightbulb,
  wq: Target,
  mbti: Fingerprint,
  bigfive: Radar,
  disc: Compass,
  holland: BriefcaseBusiness,
  learnstyle: NotebookTabs,
  timemanage: CalendarClock,
  focus: Focus,
  creativity: Palette,
  communicate: MessagesSquare,
  boundary: Fence,
  conflict: Swords,
  burnout: CloudRain,
};

export function assessmentGlyphKey(kind: 'quotient' | 'assess' | 'training', id: string): string {
  if (kind === 'quotient') return id;
  if (kind === 'assess' && id === 'bigfive') return 'bigfive';
  return id;
}

export default function AssessmentGlyph({
  id,
  kind = 'assess',
  size = 24,
  strokeWidth = 1.75,
  className,
}: {
  id: string;
  kind?: 'quotient' | 'assess' | 'training';
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  const key = assessmentGlyphKey(kind, id);
  const Icon = GLYPHS[key] || GLYPHS[id] || Lightbulb;
  return <Icon size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
}
