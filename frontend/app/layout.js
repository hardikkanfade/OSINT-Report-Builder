import './globals.css';

export const metadata = {
  title: 'OSINT Report Builder — Discover Your Digital Attack Surface',
  description:
    'Find out what information about you is publicly available online. Scan 25+ data sources including breach databases, social media, developer platforms, paste sites, and more. Get a full risk report with actionable remediation steps.',
  keywords: 'OSINT, data breach, privacy check, digital footprint, HaveIBeenPwned, username search, security audit',
  openGraph: {
    title: 'OSINT Report Builder',
    description: 'Discover your digital attack surface before attackers do.',
    type: 'website',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="icon"
          href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🔍</text></svg>"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
