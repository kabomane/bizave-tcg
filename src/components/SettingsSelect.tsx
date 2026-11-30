import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

type Option<T> = { value: T; label: string }

export function SettingsSelect<T extends string>({ id, label, options, value, onChange }: {
  id: string; label: string; options: readonly Option<T>[]; value: T; onChange: (value: T) => void
}) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const entries = useRef<(HTMLButtonElement | null)[]>([])
  const selected = Math.max(0, options.findIndex(option => option.value === value))

  useEffect(() => {
    if (!open) return
    entries.current[selected]?.focus({ preventScroll: true })
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [open, selected])

  function close() { setOpen(false); trigger.current?.focus({ preventScroll: true }) }
  function choose(index: number) { onChange(options[index].value); close() }

  return <div className="settings-custom-select" ref={root}>
    <button ref={trigger} id={id} type="button" role="combobox" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? menuId : undefined} onClick={() => setOpen(current => !current)} onKeyDown={event => {
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) { event.preventDefault(); setOpen(true) }
    }}><span>{options[selected].label}</span><ChevronDown size={15} aria-hidden="true" /></button>
    {open && <div id={menuId} className="settings-select-menu" role="listbox" aria-label={label} onKeyDown={event => {
      const current = entries.current.indexOf(document.activeElement as HTMLButtonElement)
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close() }
      else if (event.key === 'Tab') close()
      else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault()
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : (current + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length
        entries.current[next]?.focus()
      }
    }}>
      {options.map((option, index) => <button ref={element => { entries.current[index] = element }} key={option.value} type="button" role="option" aria-selected={value === option.value} tabIndex={-1} onClick={() => choose(index)}><span>{option.label}</span>{value === option.value && <Check size={14} aria-hidden="true" />}</button>)}
    </div>}
  </div>
}
