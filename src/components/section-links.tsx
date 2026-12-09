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
            <a href={'#' + section.id} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline-offset-4 hover:underline">
              {section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
