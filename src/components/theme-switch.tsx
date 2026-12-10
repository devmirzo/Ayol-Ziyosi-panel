import { Segmented } from "@/components/ios"
import { useTheme } from "@/lib/theme"

export function ThemeSwitch() {
  const { pref, setPref } = useTheme()
  return (
    <div className="p-3">
      <Segmented
        value={pref}
        onChange={setPref}
        options={[
          { value: "auto", label: "Avto" },
          { value: "light", label: "Yorug'" },
          { value: "dark", label: "Qorong'i" },
        ]}
      />
    </div>
  )
}