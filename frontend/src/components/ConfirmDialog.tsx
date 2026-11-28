import { useState } from "react";
import { Button } from "./Button";
import { Alert } from "./Alert";

interface ConfirmDialogProps {
  title: string;
  description?: string;
  requireRemark?: boolean;
  remarkLabel?: string;
  confirmLabel?: string;
  confirmVariant?: "primary" | "danger";
  busy?: boolean;
  error?: string | null;
  onConfirm: (remark: string) => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  title, description, requireRemark = true, remarkLabel = "Remark", confirmLabel = "Confirm",
  confirmVariant = "primary", busy = false, error, onConfirm, onCancel,
}: ConfirmDialogProps) {
  const [remark, setRemark] = useState("");
  const disabled = busy || (requireRemark && remark.trim().length === 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
        <h3 className="text-xl font-semibold text-slate-900">{title}</h3>
        {description && <p className="mt-1.5 text-base text-slate-500">{description}</p>}
        <label className="label mt-4">
          {remarkLabel} {requireRemark ? <span className="text-red-500">*</span> : <span className="text-slate-400">(optional)</span>}
        </label>
        <textarea
          autoFocus
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          rows={4}
          className="input"
          placeholder="This is saved in the audit trail."
        />
        {error && <Alert kind="error" className="mt-3">{error}</Alert>}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel} disabled={busy}>Cancel</Button>
          <Button variant={confirmVariant} disabled={disabled} onClick={() => onConfirm(remark.trim())}>
            {busy ? "Working…" : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
