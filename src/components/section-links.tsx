'use client';

export function SectionLinks({
  label,
  sections,
}: {
  label: string;
  sections: { id: string; label: string }[];
}) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 border-b border-line">
        {sections.map((section) => (
          <li key={section.id}>
            <a href={'#' + section.id} onClick={(event) => {
              const target = document.getElementById(section.id);
              const details = target instanceof HTMLDetailsElement ? target : target?.querySelector(':scope > details');
              if (details instanceof HTMLDetailsElement) {
                details.open = true;
                if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                  event.preventDefault();
                  details.querySelector('summary')?.focus({ preventScroll: true });
                  target?.scrollIntoView({ block: 'start' });
                }
              }
            }} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline-offset-4 hover:underline">
              {section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
