import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Building, Users, Wrench, UserPlus, Shield } from "lucide-react";
import { Link } from "wouter";

export default function LoginRoleSelect() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-5xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Welcome to AllAI Property</h1>
          <p className="text-muted-foreground">Select your role to continue</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Landlord Card */}
          <Card className="hover:shadow-lg transition-shadow flex flex-col justify-between">
            <CardHeader>
              <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                <Building className="h-6 w-6 text-primary-foreground" />
              </div>
              <CardTitle>Landlord</CardTitle>
              <CardDescription>
                Property owners and managers. Create an account or sign in to manage your properties.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button asChild className="w-full">
                <Link href="/login/landlord">Sign In / Register</Link>
              </Button>
              <div className="text-xs text-muted-foreground text-center">
                <UserPlus className="h-4 w-4 inline mr-1" />
                Self-registration available
              </div>
            </CardContent>
          </Card>

          {/* Contractor Card */}
          <Card className="hover:shadow-lg transition-shadow flex flex-col justify-between">
            <CardHeader>
              <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center mb-4">
                <Wrench className="h-6 w-6 text-white" />
              </div>
              <CardTitle>Contractor</CardTitle>
              <CardDescription>
                Repair professionals and service providers. Sign in with your invite credentials.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button asChild variant="outline" className="w-full">
                <Link href="/login/contractor">Sign In</Link>
              </Button>
              <div className="text-xs text-muted-foreground text-center">
                Invite only
              </div>
            </CardContent>
          </Card>

          {/* Tenant Card */}
          <Card className="hover:shadow-lg transition-shadow flex flex-col justify-between">
            <CardHeader>
              <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center mb-4">
                <Users className="h-6 w-6 text-white" />
              </div>
              <CardTitle>Tenant</CardTitle>
              <CardDescription>
                Residents and renters. Sign in with your invite credentials to access your dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button asChild variant="outline" className="w-full">
                <Link href="/login/tenant">Sign In</Link>
              </Button>
              <div className="text-xs text-muted-foreground text-center">
                Invite only
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="text-center mt-8">
          <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
            ← Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}

