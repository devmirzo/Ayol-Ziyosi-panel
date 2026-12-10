import { PageHeader } from "@/components/ios"

export default function Soon({ title, emoji = "🌱" }: { title: string; emoji?: string }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="px-4">
        <div className="rounded-2xl bg-card p-8 text-center ring-1 ring-border/60">
          <div className="text-5xl">{emoji}</div>
          <p className="mt-3 text-sm text-muted-foreground">Bu sahifa keyingi qadamlarda quriladi.</p>
        </div>
      </div>
    </>
  )
}