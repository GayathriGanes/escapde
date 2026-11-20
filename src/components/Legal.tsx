export function Legal({ children }: { children: React.ReactNode }) {
  return (
    <section className="section-shell">
      <article className="mx-auto max-w-3xl space-y-6 rounded-[1.5rem] bg-white p-7 leading-7 text-[#60706c] md:p-12 [&_h2]:font-display [&_h2]:pt-5 [&_h2]:text-3xl [&_h2]:text-[#153b36]">
        {children}
      </article>
    </section>
  )
}
