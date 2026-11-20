import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-items-center bg-[#edf1eb] px-5">
      <div className="max-w-2xl text-center">
        <p className="font-display text-8xl text-[#c2b28f]">404</p>
        <h1 className="font-display mt-3 text-5xl text-[#153b36]">
          This route isn&apos;t on the map.
        </h1>
        <p className="mt-5 leading-7 text-[#60706c]">
          The page may have moved, or this journey hasn&apos;t been planned yet.
        </p>
        <Link href="/" className="btn-primary mt-8">
          Return to Escapde
        </Link>
      </div>
    </main>
  )
}
