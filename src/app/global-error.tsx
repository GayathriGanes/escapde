'use client'

export default function GlobalError({ unstable_retry }: { unstable_retry: () => void }) {
  return (
    <html lang="en">
      <body
        style={{ margin: 0, background: '#f8f5ee', color: '#153b36', fontFamily: 'sans-serif' }}
      >
        <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
          <div style={{ maxWidth: 560, textAlign: 'center' }}>
            <p style={{ textTransform: 'uppercase', letterSpacing: '.18em', fontSize: 12 }}>
              Escapde Travels
            </p>
            <h1 style={{ fontSize: 48, lineHeight: 1, margin: '20px 0' }}>
              We hit an unexpected detour.
            </h1>
            <p>Please try the route again. If the issue continues, contact our team directly.</p>
            <button
              onClick={() => unstable_retry()}
              style={{
                marginTop: 24,
                border: 0,
                borderRadius: 999,
                background: '#123a36',
                color: 'white',
                padding: '14px 22px',
                fontWeight: 700,
              }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  )
}
