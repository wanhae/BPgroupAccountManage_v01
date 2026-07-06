import { ArrowUpRight } from "lucide-react"
import { appTitle, navigationItems, shellLead } from "./shell-content"

export default function HomePage() {
  return (
    <main className="shell-main">
      <section aria-labelledby="app-title" className="hero-shell">
        <div className="eyebrow">
          <span aria-hidden="true" className="eyebrow-dot" />
          <span>{shellLead}</span>
        </div>
        <div className="hero-grid">
          <div className="hero-copy">
            <h1 id="app-title">{appTitle}</h1>
            <p>
              세금계산서와 은행 거래 Excel 데이터를 가져오고 이후 거래 테이블과 태그 주석
              흐름으로 확장할 수 있는 첫 화면입니다.
            </p>
          </div>
          <div aria-label="Initial app areas" className="navigation-orbit">
            {navigationItems.map(({ href, label, description, Icon }) => (
              <a className="orbit-card" href={href} key={href}>
                <span className="orbit-icon">
                  <Icon aria-hidden="true" size={24} strokeWidth={1.8} />
                </span>
                <span>
                  <strong>{label}</strong>
                  <span>{description}</span>
                </span>
                <ArrowUpRight aria-hidden="true" className="orbit-arrow" size={20} />
              </a>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
