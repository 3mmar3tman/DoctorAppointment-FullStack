export default function PageHeader({ eyebrow, title, description, children }) {
  return (
    <header className="border-b border-navy-100 bg-white">
      <div className="page-shell flex flex-col gap-6 py-10 sm:py-14 md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl">
          {eyebrow && (
            <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-teal-600">
              {eyebrow}
            </p>
          )}
          <h1 className="text-balance text-3xl font-extrabold tracking-tight text-navy-800 sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          {description && <p className="mt-4 max-w-2xl leading-7 text-muted">{description}</p>}
        </div>
        {children && <div className="shrink-0">{children}</div>}
      </div>
    </header>
  );
}
