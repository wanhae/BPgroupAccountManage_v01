import { UploadCenter } from "@/features/uploads/ui/upload-center"
import { listOrganizations } from "@/lib/db/organizations"

export const dynamic = "force-dynamic"

export default async function UploadsPage() {
  const organizations = await listOrganizations()
  return (
    <main className="shell-main">
      <UploadCenter organizations={organizations.map((organization) => ({ id: organization.id, name: organization.name }))} />
    </main>
  )
}
