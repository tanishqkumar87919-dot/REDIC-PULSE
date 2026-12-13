import type { Metadata } from 'next';
import { DesignSystemLab } from '@/components/design-system/DesignSystemLab';

export const metadata: Metadata = {
  title: 'Brand & Visual Design System',
  description:
    'REDIC PULSE Phase 02 visual identity, light/dark themes, typography, color palette, cards, forms, and loading states.',
};

export default function DesignSystemPage() {
  return <DesignSystemLab />;
}
