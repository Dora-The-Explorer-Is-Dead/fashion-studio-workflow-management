import { useState } from "react"

import { CommandButton } from "@/components/shared/ActionButton"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type ConfirmButtonProps = {
  label: string
  title: string
  description: string
  /** Ask for a reason with this placeholder, and pass it to onConfirm. */
  reason?: string
  /** "row" is a small button for use inside a table. */
  size?: "header" | "row"
  disabled?: boolean
  onConfirm: (reason: string) => void
}

/** For anything that cannot be undone. */
export function ConfirmButton({ label, title, description, reason, size = "header", disabled, onConfirm }: ConfirmButtonProps) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState("")

  const show = () => {
    setText("")
    setOpen(true)
  }

  return (
    <>
      {size === "row" ? (
        <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={show}>
          {label}
        </Button>
      ) : (
        <CommandButton variant="outline" disabled={disabled} onClick={show}>
          {label}
        </CommandButton>
      )}
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          {reason && (
            <Input aria-label={reason} placeholder={reason} value={text} onChange={(event) => setText(event.target.value)} />
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Go back</AlertDialogCancel>
            <AlertDialogAction
              disabled={Boolean(reason) && text.trim() === ""}
              onClick={() => {
                setOpen(false)
                onConfirm(text.trim())
              }}
            >
              {label}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
