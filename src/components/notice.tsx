export function Notice({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <section className="border-t border-line py-20 text-center">
      <h2 className="font-semibold">{title}</h2>
      {children && <div className="mt-1 text-sm text-muted">{children}</div>}
    </section>
  );
}
