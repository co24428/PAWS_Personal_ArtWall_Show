export function Notice({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <section className="px-6 py-12 text-center">
      <h2 className="font-semibold">{title}</h2>
      {children && <div className="mt-1 text-base text-muted">{children}</div>}
    </section>
  );
}
