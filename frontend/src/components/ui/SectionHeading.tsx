interface SectionHeadingProps {
  title: string;
  description?: string;
}

export function SectionHeading({ title, description }: SectionHeadingProps) {
  return (
    <div className="max-w-2xl">
      <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl text-balance">
        {title}
      </h2>
      {description && (
        <p className="mt-3 text-base text-[var(--ink-secondary)] text-pretty">
          {description}
        </p>
      )}
    </div>
  );
}
