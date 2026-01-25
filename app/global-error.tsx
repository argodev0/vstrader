'use client';

/**
 * Global Error Handler for Next.js App Router
 * This catches errors in the root layout and provides a recovery mechanism
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Use inline styles to avoid any CSS-in-JS issues during prerendering
  const containerStyle = {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0f172a',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    color: '#cbd5e1',
  } as const;

  const boxStyle = {
    textAlign: 'center' as const,
    padding: '32px',
    maxWidth: '448px',
  };

  const iconBoxStyle = {
    width: '80px',
    height: '80px',
    margin: '0 auto 24px',
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  };

  const titleStyle = {
    fontSize: '24px',
    fontWeight: 'bold' as const,
    color: 'white',
    marginBottom: '8px',
  };

  const messageStyle = {
    color: '#94a3b8',
    marginBottom: '24px',
  };

  const digestStyle = {
    fontSize: '12px',
    color: '#64748b',
    marginBottom: '16px',
    fontFamily: 'monospace',
  };

  const buttonsStyle = {
    display: 'flex',
    gap: '12px',
    justifyContent: 'center',
  };

  const buttonStyle = {
    padding: '12px 24px',
    backgroundColor: '#2563eb',
    color: 'white',
    borderRadius: '8px',
    border: 'none',
    cursor: 'pointer',
    fontWeight: '500' as const,
    fontSize: '14px',
  };

  const secondaryButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#475569',
  };

  return (
    <html suppressHydrationWarning lang="en">
      <head>
        <title>Application Error</title>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body style={{ margin: 0, padding: 0, backgroundColor: '#0f172a' }}>
        <div style={containerStyle}>
          <div style={boxStyle}>
            <div style={iconBoxStyle}>
              <svg
                style={{ width: '40px', height: '40px', color: '#ef4444' }}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>

            <h1 style={titleStyle}>Application Error</h1>

            <p style={messageStyle}>
              A critical error occurred. Please try to recover by reloading the application.
            </p>

            {error.digest && (
              <p style={digestStyle}>
                Error ID: {error.digest}
              </p>
            )}

            <div style={buttonsStyle}>
              <button
                onClick={reset}
                style={buttonStyle}
                onMouseEnter={(e) => {
                  (e.target as HTMLButtonElement).style.backgroundColor = '#1d4ed8';
                }}
                onMouseLeave={(e) => {
                  (e.target as HTMLButtonElement).style.backgroundColor = '#2563eb';
                }}
              >
                Try Again
              </button>

              <button
                onClick={() => window.location.href = '/'}
                style={secondaryButtonStyle}
                onMouseEnter={(e) => {
                  (e.target as HTMLButtonElement).style.backgroundColor = '#334155';
                }}
                onMouseLeave={(e) => {
                  (e.target as HTMLButtonElement).style.backgroundColor = '#475569';
                }}
              >
                Go Home
              </button>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
