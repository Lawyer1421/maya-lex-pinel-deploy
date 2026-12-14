import type { Metadata, Viewport } from 'next';
import './globals.css';
import Script from 'next/script';

export const metadata: Metadata = {
  metadataBase: new URL('https://mayalexhn.com'),
  alternates: { canonical: '/' },
  title: 'Maya Lex',
  description:
    'Plataforma de inteligencia artificial legal para Honduras. Análisis jurídico, redacción de documentos, derecho civil, penal, notarial y laboral. Powered by Claude AI.',
  keywords: [
    'abogado Honduras',
    'inteligencia artificial legal',
    'derecho hondureño',
    'MAYA LEX',
    'asistente jurídico IA',
    'Código Procesal Civil Honduras',
    'notario Honduras',
  ],
  authors: [{ name: 'MAYA LEX GLOBAL LLC', url: 'https://mayalexhn.com' }],
  publisher: 'MAYA LEX GLOBAL LLC',
  openGraph: {
    title: 'Maya Lex',
    description: 'Asistente jurídico inteligente para Honduras',
    type: 'website',
    locale: 'es_HN',
    url: 'https://mayalexhn.com',
    siteName: 'MAYA LEX',
  },
  twitter: { card: 'summary_large_image', title: 'Maya Lex', description: 'Asistente jurídico inteligente para Honduras' },
  icons: {
    icon: '/favicon.ico',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0D1B3E',
};

const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://mayalexhn.com/#organization',
      name: 'MAYA LEX GLOBAL LLC',
      url: 'https://mayalexhn.com',
    },
    {
      '@type': 'SoftwareApplication',
      name: 'Maya Lex',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: 'https://mayalexhn.com',
      description: 'Software de investigación jurídica. No presta servicios legales.',
      publisher: { '@id': 'https://mayalexhn.com/#organization' },
      provider: { '@id': 'https://mayalexhn.com/#organization' },
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Merriweather:wght@400;700&display=swap"
          rel="stylesheet"
        /><Script
        src="https://www.googletagmanager.com/gtag/js?id=G-50RFB5FLXB" 
        strategy="afterInteractive" 
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'G-50RFB5FLXB');
        `}
      </Script>
      </head>
      <body className="min-h-screen bg-navy">{children}</body>
    </html>
  );
}
