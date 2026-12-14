import {
  Award,
  BookOpen,
  Briefcase,
  Code2,
  Compass,
  FolderGit2,
  Globe,
  GraduationCap,
  HeartHandshake,
  Languages,
  Linkedin,
  Mail,
  MapPin,
  MessageSquareQuote,
  Phone,
  PieChart,
  Quote,
  Sparkles,
  Trophy,
  User,
  Zap,
} from 'lucide-react';

export type ContactIconType =
  | 'email'
  | 'phone'
  | 'location'
  | 'linkedin'
  | 'github'
  | 'website';

export type IconBadgeShape = 'circle' | 'rounded' | 'leaf';

export function pickContactGlyph(type: ContactIconType, size: number) {
  const props = { width: size, height: size, strokeWidth: 2, 'aria-hidden': true as const };
  switch (type) {
    case 'email':
      return <Mail {...props} />;
    case 'phone':
      return <Phone {...props} />;
    case 'location':
      return <MapPin {...props} />;
    case 'linkedin':
      return <Linkedin {...props} />;
    case 'github':
      return <Code2 {...props} />;
    case 'website':
    default:
      return <Globe {...props} />;
  }
}

export function pickSectionGlyph(sectionKey: string, size: number) {
  const props = { width: size, height: size, strokeWidth: 2, 'aria-hidden': true as const };
  switch (sectionKey) {
    case 'summary':
      return <User {...props} />;
    case 'workExperience':
      return <Briefcase {...props} />;
    case 'education':
      return <GraduationCap {...props} />;
    case 'skills':
      return <Sparkles {...props} />;
    case 'projects':
      return <FolderGit2 {...props} />;
    case 'certifications':
      return <Award {...props} />;
    case 'languages':
      return <Languages {...props} />;
    case 'volunteer':
      return <HeartHandshake {...props} />;
    case 'recommendations':
      return <MessageSquareQuote {...props} />;
    case 'keyAchievements':
      return <Trophy {...props} />;
    case 'strengths':
      return <Zap {...props} />;
    case 'myTime':
      return <PieChart {...props} />;
    case 'lifePhilosophy':
      return <Quote {...props} />;
    case 'interests':
      return <Compass {...props} />;
    case 'additionalSections':
    default:
      return <BookOpen {...props} />;
  }
}

export function inferContactIconType(key: string, label: string): ContactIconType {
  if (key === 'email') return 'email';
  if (key === 'phone') return 'phone';
  if (key === 'location') return 'location';
  const lower = label.toLowerCase();
  if (lower.includes('linkedin.com')) return 'linkedin';
  if (lower.includes('github.com')) return 'github';
  return 'website';
}
