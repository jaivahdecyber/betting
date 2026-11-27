import { KeyRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Field, Panel, PrimaryButton } from "./shared";

export function AdminProfile() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (password.length < 6) return toast.error("Use at least 6 characters");
    if (password !== confirm) return toast.error("The passwords do not match");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) toast.error(error.message); else { setPassword(""); setConfirm(""); toast.success("Admin password updated"); }
  };
  return <Panel title="Admin profile" description="Keep your operator account secure. Your password change takes effect immediately."><div className="max-w-md space-y-3"><div className="flex items-center gap-3 rounded-xl border border-bet/30 bg-bet/10 p-3 text-sm"><KeyRound className="size-5 text-bet" /><span>Use a unique password that you do not share with other operators.</span></div><Field label="New password"><input type="password" className="auth-input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></Field><Field label="Confirm new password"><input type="password" className="auth-input" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" /></Field><PrimaryButton disabled={busy} onClick={() => void save()}>{busy ? "Updating…" : "Change password"}</PrimaryButton></div></Panel>;
}
