import type { Metadata } from "next"
import Link from "next/link"
import type { ReactNode } from "react"
import "./globals.css"
import { appTitle, navigationItems } from "./shell-content"

export const metadata: Metadata = {
  title: appTitle,
  description: "Excel upload and transaction annotation foundation for BP group accounting."
}

type RootLayoutProps = Readonly<{
  children: ReactNode
}>

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="ko">
      <body>
        <header className="site-header">
          <nav aria-label="Primary navigation" className="shell-nav">
            <Link aria-label={`${appTitle} home`} className="brand-mark" href="/">
              BP
            </Link>
            <div className="nav-links">
              {navigationItems.map(({ href, label, Icon }) => (
                <Link className="nav-link" href={href} key={href}>
                  <Icon aria-hidden="true" size={18} strokeWidth={1.8} />
                  <span>{label}</span>
                </Link>
              ))}
            </div>
          </nav>
        </header>
        {children}
      </body>
    </html>
  )
}
