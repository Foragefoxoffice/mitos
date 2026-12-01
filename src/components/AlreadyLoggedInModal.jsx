import { MdDevices, MdLogout } from "react-icons/md";
import { Modal, Button } from "./ui";

// Shown when OTP verify returns 409 ALREADY_LOGGED_IN (single-device login,
// same as the mobile app's AlreadyLoggedInModal). The caller retries the
// SAME OTP with force:true on confirm — the backend keeps the OTP valid on a
// conflict. The device label is deliberately not shown (the app hides it too:
// raw labels aren't recognisable to students); the date is enough.
export default function AlreadyLoggedInModal({ open, since, onConfirm, onCancel, busy = false }) {
  const sinceDate = since ? new Date(since) : null;
  const sinceText =
    sinceDate && !Number.isNaN(sinceDate.getTime()) ? ` since ${sinceDate.toLocaleDateString()}` : "";

  return (
    <Modal open={open} onClose={busy ? undefined : onCancel} dismissible={!busy} showClose={false} size="sm">
      <div className="text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary-soft flex items-center justify-center">
          <MdDevices className="text-primary text-3xl" />
        </div>
        <h2 className="text-xl font-bold text-ink mb-2">Already Logged In</h2>
        <p className="text-ink-muted text-sm mb-1">
          Your account is already logged in on another device{sinceText}.
        </p>
        <p className="text-ink text-sm font-semibold mb-6">Log out that device to continue here?</p>
        <Button fullWidth size="lg" onClick={onConfirm} loading={busy}>
          {!busy && <MdLogout className="text-lg" />}
          {busy ? "Logging in…" : "Log out that device"}
        </Button>
        <Button fullWidth variant="ghost" className="mt-2" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </Modal>
  );
}
