import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  Users,
  UserPlus,
  Copy,
  Check,
  Shield,
  ShieldCheck,
  UserCog,
  Mail,
  Clock,
  XCircle,
  Crown,
} from "lucide-react";

const ROLE_CONFIG = {
  super_admin: {
    label: "Super Admin",
    description: "Full access including all financial data",
    icon: Crown,
    color: "bg-purple-100 text-purple-800 border-purple-300",
  },
  admin: {
    label: "Admin",
    description: "Most features, financial data PIN-protected",
    icon: ShieldCheck,
    color: "bg-blue-100 text-blue-800 border-blue-300",
  },
  staff: {
    label: "Staff",
    description: "Parents, students, attendance, reminders — no financials",
    icon: UserCog,
    color: "bg-green-100 text-green-800 border-green-300",
  },
  user: {
    label: "User",
    description: "Basic access only",
    icon: Users,
    color: "bg-gray-100 text-gray-700 border-gray-300",
  },
};

function RoleBadge({ role }: { role: string }) {
  const cfg = ROLE_CONFIG[role as keyof typeof ROLE_CONFIG] ?? ROLE_CONFIG.user;
  const Icon = cfg.icon;
  return (
    <Badge variant="outline" className={`gap-1 ${cfg.color}`}>
      <Icon className="h-3 w-3" />
      {cfg.label}
    </Badge>
  );
}

function InviteDialog({ onSuccess }: { onSuccess: () => void }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "staff">("staff");
  const [inviteUrl, setInviteUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const isSuperAdmin = (user?.role as string) === "super_admin";

  const createMutation = trpc.team.createInvite.useMutation({
    onSuccess: (data) => {
      setInviteUrl(data.inviteUrl);
      toast.success("Invite link created successfully");
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleCopy = () => {
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = () => {
    setOpen(false);
    setEmail("");
    setRole("staff");
    setInviteUrl("");
    setCopied(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); else setOpen(true); }}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <UserPlus className="h-4 w-4" />
          Invite Team Member
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Invite Team Member</DialogTitle>
        </DialogHeader>

        {!inviteUrl ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Email Address</Label>
              <Input
                type="email"
                placeholder="staff@universaloneacademy.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={role} onValueChange={(v) => setRole(v as any)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {isSuperAdmin && (
                    <SelectItem value="super_admin">
                      <div className="flex items-center gap-2">
                        <Crown className="h-3.5 w-3.5 text-purple-600" />
                        Super Admin — Full access
                      </div>
                    </SelectItem>
                  )}
                  {isSuperAdmin && (
                    <SelectItem value="admin">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                        Admin — Most features, PIN for financials
                      </div>
                    </SelectItem>
                  )}
                  <SelectItem value="staff">
                    <div className="flex items-center gap-2">
                      <UserCog className="h-3.5 w-3.5 text-green-600" />
                      Staff — No financial access
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                {ROLE_CONFIG[role as keyof typeof ROLE_CONFIG]?.description}
              </p>
            </div>

            {/* Role permissions summary */}
            <div className="rounded-lg border p-3 bg-muted/30 text-xs space-y-1.5">
              <p className="font-semibold text-sm mb-2">Access Summary</p>
              {role === "staff" && (
                <>
                  <p className="text-green-700">✓ Add/edit parents and students</p>
                  <p className="text-green-700">✓ Attendance tracking</p>
                  <p className="text-green-700">✓ Reminders and templates</p>
                  <p className="text-green-700">✓ Scholarship violations</p>
                  <p className="text-red-600">✗ Cannot see tuition amounts or payments</p>
                  <p className="text-red-600">✗ No access to Reports or Invoices</p>
                </>
              )}
              {(role === "admin") && (
                <>
                  <p className="text-green-700">✓ Full access to all modules</p>
                  <p className="text-green-700">✓ Invoices, payments, reports</p>
                  <p className="text-amber-600">⚠ Financial amounts require PIN to reveal</p>
                  <p className="text-red-600">✗ Cannot invite Admin/Super Admin</p>
                </>
              )}
              {(role as string) === "super_admin" && (
                <>
                  <p className="text-green-700">✓ Full unrestricted access</p>
                  <p className="text-green-700">✓ All financial data visible</p>
                  <p className="text-green-700">✓ Can invite and manage all roles</p>
                </>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={handleClose}>Cancel</Button>
              <Button
                onClick={() => createMutation.mutate({ email, role, origin: window.location.origin })}
                disabled={!email || createMutation.isPending}
              >
                {createMutation.isPending ? "Creating..." : "Create Invite Link"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-800">
              Invite link created! Share this link with the team member. It expires in 7 days.
            </div>
            <div className="space-y-1.5">
              <Label>Invite Link</Label>
              <div className="flex gap-2">
                <Input value={inviteUrl} readOnly className="text-xs" />
                <Button variant="outline" size="icon" onClick={handleCopy}>
                  {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Send this link to <strong>{email}</strong>. They must be logged in to accept.
              </p>
            </div>
            <div className="flex justify-end">
              <Button onClick={handleClose}>Done</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function Team() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.team.listMembers.useQuery();

  const changeRoleMutation = trpc.team.changeRole.useMutation({
    onSuccess: () => {
      toast.success("Role updated");
      utils.team.listMembers.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const revokeInviteMutation = trpc.team.revokeInvite.useMutation({
    onSuccess: () => {
      toast.success("Invite revoked");
      utils.team.listMembers.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const isSuperAdmin = !!(user && (user.role as string) === "super_admin");
  const members = (data?.members ?? []) as any[];
  const invites = (data?.invites ?? []) as any[];
  const pendingInvites = invites.filter((i: any) => i.status === "pending");

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-muted rounded animate-pulse w-48" />
        <div className="h-32 bg-muted rounded animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            Team Management
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {members.length} team members · {pendingInvites.length} pending invites
          </p>
        </div>
        <InviteDialog onSuccess={() => utils.team.listMembers.invalidate()} />
      </div>

      {/* Role Legend */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Role Permissions Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(["super_admin", "admin", "staff"] as const).map((r) => {
              const cfg = ROLE_CONFIG[r];
              const Icon = cfg.icon;
              return (
                <div key={r} className={`rounded-lg border p-3 ${cfg.color}`}>
                  <div className="flex items-center gap-1.5 font-semibold text-sm mb-1">
                    <Icon className="h-4 w-4" />
                    {cfg.label}
                  </div>
                  <p className="text-xs opacity-80">{cfg.description}</p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Team Members */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Users className="h-4 w-4" />
            Active Members ({members.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {members.map((member: any) => (
              <div key={member.id} className="flex items-center justify-between px-6 py-3 hover:bg-muted/30">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                    {(member.name ?? member.email ?? "?")[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{member.name ?? "—"}</p>
                    <p className="text-xs text-muted-foreground">{member.email ?? "No email"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <RoleBadge role={member.role} />
                  {/* Role change — only super_admin can change roles */}
                  {isSuperAdmin && member.id !== user?.id && (
                    <Select
                      value={member.role}
                      onValueChange={(v) => changeRoleMutation.mutate({ userId: member.id, role: v as any })}
                    >
                      <SelectTrigger className="h-7 w-[110px] text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="super_admin">Super Admin</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="staff">Staff</SelectItem>
                        <SelectItem value="user">User</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                  {member.id === user?.id && (
                    <span className="text-xs text-muted-foreground italic">You</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Pending Invites */}
      {invites.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Invites ({invites.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {invites.map((invite: any) => (
                <div key={invite.id} className="flex items-center justify-between px-6 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{invite.email}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Expires {new Date(invite.expiresAt).toLocaleDateString()}
                        {invite.inviterName && ` · Invited by ${invite.inviterName}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <RoleBadge role={invite.role} />
                    <Badge
                      variant="outline"
                      className={
                        invite.status === "pending" ? "border-amber-300 text-amber-700 bg-amber-50" :
                        invite.status === "accepted" ? "border-green-300 text-green-700 bg-green-50" :
                        "border-gray-300 text-gray-500"
                      }
                    >
                      {invite.status}
                    </Badge>
                    {invite.status === "pending" && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:text-red-700">
                            <XCircle className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Revoke Invite?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will invalidate the invite link sent to <strong>{invite.email}</strong>. They will not be able to join using this link.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              className="bg-red-600 hover:bg-red-700"
                              onClick={() => revokeInviteMutation.mutate({ inviteId: invite.id })}
                            >
                              Revoke
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
