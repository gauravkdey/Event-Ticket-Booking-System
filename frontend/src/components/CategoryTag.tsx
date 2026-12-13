import type { Category } from '../types';

export const CATEGORY_LABEL: Record<Category, string> = {
  CONCERT: 'Concert',
  CONFERENCE: 'Conference',
  SPORTS: 'Sports',
  THEATRE: 'Theatre',
};

// Each category has its own tint; all text/background pairs are above 4.5:1 contrast.
const STYLES: Record<Category, string> = {
  CONCERT: 'bg-[#fce3da] text-[#8a2a10]',
  CONFERENCE: 'bg-[#dcebe4] text-forest',
  SPORTS: 'bg-[#fbe8b8] text-[#6b4a00]',
  THEATRE: 'bg-[#dfe4f7] text-[#2d3a7a]',
};

export function CategoryTag({ category }: { category: Category }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${STYLES[category]}`}>
      {CATEGORY_LABEL[category]}
    </span>
  );
}
