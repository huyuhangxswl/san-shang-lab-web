import {
  Baby,
  Briefcase,
  CalendarDays,
  Clock3,
  Coins,
  Compass,
  Dices,
  Flower2,
  Gavel,
  GraduationCap,
  Hand,
  Heart,
  HeartHandshake,
  Hexagon,
  House,
  BriefcaseBusiness,
  MoonStar,
  Network,
  Orbit,
  PenLine,
  Plane,
  ScrollText,
  Search,
  Signature,
  Sparkles,
  Sprout,
  Star,
  Telescope,
  Tickets,
  UserSearch,
  Users,
  Wheat,
  Handshake,
  type LucideIcon,
} from 'lucide-react';

const ITEM_ICONS: Record<string, LucideIcon> = {
  marriage: Heart,
  career: Briefcase,
  wealth: Coins,
  compat: HeartHandshake,
  helper: Users,
  teamwork: Handshake,
  children: Baby,
  lost: Search,
  travel: Plane,
  exam: GraduationCap,
  job: BriefcaseBusiness,
  dispute: Gavel,
  seek: UserSearch,
  datepick: CalendarDays,
  dayun: Orbit,
  palm: Hand,
  home: House,
  solar: Sprout,
  harvest: Wheat,
  dream: MoonStar,
  glyph: PenLine,
  lot: ScrollText,
  jiaobei: Dices,
  tarot: Tickets,
  bazi: Network,
  hexagram: Hexagon,
  name: Signature,
  zodiac: Star,
  natal: Telescope,
  ziwei: Sparkles,
  meihua: Flower2,
  xiaoliuren: Clock3,
};

const GROUP_ICONS: Record<string, LucideIcon> = {
  life: Heart,
  relation: Users,
  matter: Compass,
  phase: Orbit,
  form: House,
  farm: Sprout,
  play: Dices,
  classic: Hexagon,
};

export default function FortuneGlyph({
  id,
  group,
  size = 22,
  strokeWidth = 1.7,
  className,
}: {
  id?: string;
  group?: string;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  const Icon = (id && ITEM_ICONS[id]) || (group && GROUP_ICONS[group]) || Sparkles;
  return <Icon size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
}
