import { Avatar } from "@/components/ios"
import { useTgFile } from "@/lib/tg-file"

// Rasm yuklanguncha (yoki rasm bo'lmasa) ismning bosh harflari ko'rinadi
export function TgAvatar({ name, fileId, size = 48 }: { name: string; fileId?: string | null; size?: number }) {
  const { data } = useTgFile(fileId)
  return <Avatar name={name} src={data} size={size} />
}