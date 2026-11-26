import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, DM_Sans, Yatra_One } from 'next/font/google'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import './globals.css'

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display' })
const body = DM_Sans({ subsets: ['latin'], variable: '--font-body' })
const hindi = Yatra_One({ subsets: ['devanagari', 'latin'], weight: '400', variable: '--font-hindi' })

export const metadata: Metadata = {
  title: 'Adda — Apna Adda',
  description:
    'Find the chai tapris, thele and nukkad stalls too small for Google Maps. Add them, rate them, become King or Queen of the Streets.',
}

export const viewport: Viewport = {
  themeColor: '#FFC93C',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${hindi.variable}`}>
      <body className="flex min-h-screen flex-col font-body antialiased">
        <Navbar />
        <div className="flex-1">{children}</div>
        <Footer />
      </body>
    </html>
  )
}
