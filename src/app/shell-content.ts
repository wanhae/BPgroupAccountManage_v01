import { TableProperties, Upload } from "lucide-react"
import type { LucideIcon } from "lucide-react"

export const appTitle = "BP 그룹 계정 관리"

export const navigationItems = [
  {
    href: "/uploads",
    label: "Upload Center",
    description: "Excel 파일 업로드와 검증 흐름",
    Icon: Upload
  },
  {
    href: "/transactions",
    label: "Transactions",
    description: "가져온 거래 데이터 조회",
    Icon: TableProperties
  }
] satisfies readonly {
  readonly href: string
  readonly label: string
  readonly description: string
  readonly Icon: LucideIcon
}[]

export const shellLead = "Excel upload foundation"
