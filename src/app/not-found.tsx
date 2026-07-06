import { ArrowLeft } from "lucide-react"
import Link from "next/link"

export default function NotFound() {
  return (
    <main className="shell-main shell-main--compact">
      <section aria-labelledby="not-found-title" className="not-found-panel">
        <div className="eyebrow">
          <span aria-hidden="true" className="eyebrow-dot" />
          <span>Route status</span>
        </div>
        <h1 id="not-found-title">페이지를 찾을 수 없습니다</h1>
        <p>요청한 화면은 아직 준비되지 않았습니다. 초기 홈에서 제공하는 경로로 돌아가세요.</p>
        <Link className="primary-pill" href="/">
          <ArrowLeft aria-hidden="true" size={18} strokeWidth={1.8} />
          <span>홈으로 돌아가기</span>
        </Link>
      </section>
    </main>
  )
}
