import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";
import { Shield, ShieldCheck, Crown, UserCog, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

const ROLE_LABELS: Record<string, { label: string; icon: any; color: string }> = {
  super_admin: { label: "Super Admin", icon: Crown, color: "text-purple-600" },
  admin: { label: "Admin", icon: ShieldCheck, color: "text-blue-600" },
  staff: { label: "Staff", icon: UserCog, color: "text-green-600" },
};

export default function JoinTeam() {
  const [, navigate] = useLocation();
  const { user, isAuthenticated, loading } = useAuth();
  const [token, setToken] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get("token"));
  }, []);

  const { data: invite, isLoading: inviteLoading, error: inviteError } = trpc.team.getInviteByToken.useQuery(
    { token: token! },
    { enabled: !!token && isAuthenticated }
  );

  const acceptMutation = trpc.team.acceptInvite.useMutation({
    onSuccess: (data) => {
      setAccepted(true);
      toast.success(`Welcome! You now have ${data.role} access.`);
    },
    onError: (err) => toast.error(err.message),
  });

  if (loading || inviteLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <Shield className="h-12 w-12 text-primary mx-auto mb-2" />
            <CardTitle>Team Invitation</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-muted-foreground">You need to sign in before accepting this invitation.</p>
            <Button onClick={() => window.location.href = `/?redirect=${encodeURIComponent(window.location.href)}`}>
              Sign In to Continue
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (accepted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-8 text-center space-y-4">
            <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto" />
            <h2 className="text-xl font-bold">You're In!</h2>
            <p className="text-muted-foreground">Your account has been updated. You now have access to Universal One International Academy Billing.</p>
            <Button onClick={() => navigate("/dashboard")}>Go to Dashboard</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!token || inviteError || !invite) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-8 text-center space-y-4">
            <XCircle className="h-16 w-16 text-red-500 mx-auto" />
            <h2 className="text-xl font-bold">Invalid Invite</h2>
            <p className="text-muted-foreground">This invite link is invalid, expired, or has already been used.</p>
            <Button variant="outline" onClick={() => navigate("/")}>Go Home</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const inviteData = invite as any;
  const roleInfo = ROLE_LABELS[inviteData.role] ?? ROLE_LABELS.staff;
  const RoleIcon = roleInfo.icon;
  const isExpired = new Date(inviteData.expiresAt) < new Date();
  const isRevoked = inviteData.status === "revoked";
  const isAlreadyAccepted = inviteData.status === "accepted";

  if (isExpired || isRevoked || isAlreadyAccepted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-8 text-center space-y-4">
            <XCircle className="h-16 w-16 text-red-500 mx-auto" />
            <h2 className="text-xl font-bold">
              {isExpired ? "Invite Expired" : isRevoked ? "Invite Revoked" : "Already Accepted"}
            </h2>
            <p className="text-muted-foreground">
              {isExpired ? "This invite link has expired. Please ask an admin to send a new one." :
               isRevoked ? "This invite has been revoked by an admin." :
               "This invite has already been accepted."}
            </p>
            <Button variant="outline" onClick={() => navigate("/")}>Go Home</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <img
            src="https://s3.us-east-1.amazonaws.com/static.manus.im/webdev/Logo-uni-one-3fa9b2e4.png"
            alt="Universal One International Academy"
            className="h-20 w-20 mx-auto mb-3 object-contain"
          />
          <CardTitle>You're Invited!</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="text-center">
            <p className="text-muted-foreground text-sm">
              <strong>{inviteData.inviterName ?? "An admin"}</strong> has invited you to join
            </p>
            <p className="font-bold text-lg mt-1">Universal One International Academy</p>
            <p className="text-sm text-muted-foreground">Billing & Management Platform</p>
          </div>

          <div className="rounded-lg border p-4 text-center bg-muted/30">
            <RoleIcon className={`h-8 w-8 mx-auto mb-2 ${roleInfo.color}`} />
            <p className="font-semibold">{roleInfo.label}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {inviteData.role === "staff" ? "Access to parents, students, attendance, and reminders" :
               inviteData.role === "admin" ? "Full access with PIN-protected financial data" :
               "Full unrestricted access to all platform features"}
            </p>
          </div>

          <div className="text-sm text-muted-foreground text-center">
            Signing in as: <strong>{user?.email ?? user?.name}</strong>
            <br />
            Invite expires: <strong>{new Date(inviteData.expiresAt).toLocaleDateString()}</strong>
          </div>

          <Button
            className="w-full"
            onClick={() => acceptMutation.mutate({ token: token! })}
            disabled={acceptMutation.isPending}
          >
            {acceptMutation.isPending ? (
              <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Accepting...</>
            ) : (
              "Accept Invitation & Join Team"
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
