import {
  Briefcase,
  Car,
  FileText,
  GraduationCap,
  HeartPulse,
  Home,
  IdCard,
  Landmark,
  Plane,
  SteeringWheel,
} from 'lucide-react';
import type { DocumentCategory } from '../types/document';

// Fallback safe icon in case lucide-react version differs on SteeringWheel
import { BadgeCheck } from 'lucide-react';

interface CategoryIconProps {
  category: DocumentCategory;
  size?: number;
}

const _hasSteering = typeof SteeringWheel === 'function' || typeof SteeringWheel === 'object';

export function CategoryIcon({ category, size = 20 }: CategoryIconProps) {
  switch (category) {
    case 'id':
      return <IdCard size={size} strokeWidth={1.85} />;
    case 'travel':
      return <Plane size={size} strokeWidth={1.85} />;
    case 'driving':
      return _hasSteering ? <SteeringWheel size={size} strokeWidth={1.85} /> : <BadgeCheck size={size} strokeWidth={1.85} />;
    case 'bank':
      return <Landmark size={size} strokeWidth={1.85} />;
    case 'tax':
      return <Briefcase size={size} strokeWidth={1.85} />;
    case 'vehicle':
      return <Car size={size} strokeWidth={1.85} />;
    case 'health':
      return <HeartPulse size={size} strokeWidth={1.85} />;
    case 'education':
      return <GraduationCap size={size} strokeWidth={1.85} />;
    case 'housing':
      return <Home size={size} strokeWidth={1.85} />;
    default:
      return <FileText size={size} strokeWidth={1.85} />;
  }
}
