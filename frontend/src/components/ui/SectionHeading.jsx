export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  className = "",
  as: Heading = "h2",
}) {
  const alignment = align === "left" ? "text-left" : "mx-auto text-center";

  return (
    <div className={`max-w-2xl ${alignment} ${className}`}>
      {eyebrow && (
        <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-teal-600">
          {eyebrow}
        </p>
      )}
      <Heading className="text-balance font-display text-3xl font-extrabold tracking-tight text-navy-800 sm:text-4xl">
        {title}
      </Heading>
      {description && (
        <p className="mt-4 text-base leading-7 text-muted">{description}</p>
      )}
    </div>
  );
}
