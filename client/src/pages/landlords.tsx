import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building, Users, DollarSign } from "lucide-react";
import Header from "@/components/layout/header";
import Sidebar from "@/components/layout/sidebar";
import { formatCurrency } from "@/lib/formatters";

interface Landlord {
  id: string;
  name: string;
  ownerId: string;
  owner: {
    id: string;
    email: string | null;
    firstName: string | null;
    lastName: string | null;
  } | null;
  propertyCount: number;
  tenantCount: number;
  earnings: number;
  createdAt: Date | null;
}

export default function Landlords() {
  const { data: landlords = [], isLoading } = useQuery<Landlord[]>({
    queryKey: ["/api/admin/landlords"],
    retry: false,
  });

  return (
    <div className="min-h-screen bg-background flex" data-testid="page-landlords">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Header title="Landlords" />

        <main className="flex-1 overflow-auto p-6">
          <div className="max-w-7xl mx-auto space-y-6">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-3xl font-bold text-foreground">Landlords</h1>
                <p className="text-muted-foreground mt-2">
                  View and manage all landlords
                </p>
              </div>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Landlord List</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-muted-foreground">Loading landlords...</div>
                  </div>
                ) : landlords.length === 0 ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-muted-foreground">No landlords found</div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {landlords.map((landlord) => (
                      <Card key={landlord.id} className="hover:bg-accent/50 transition-colors">
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-4">
                                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                                  <Building className="h-6 w-6 text-primary" />
                                </div>
                                <div>
                                  <h3 className="text-lg font-semibold text-foreground">
                                    {landlord.name}
                                  </h3>
                                  {landlord.owner && (
                                    <p className="text-sm text-muted-foreground">
                                      {landlord.owner.firstName} {landlord.owner.lastName}
                                      {landlord.owner.email && ` • ${landlord.owner.email}`}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
                                    <Building className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                                  </div>
                                  <div>
                                    <p className="text-sm text-muted-foreground">Properties</p>
                                    <p className="text-xl font-semibold text-foreground">
                                      {landlord.propertyCount}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center">
                                    <Users className="h-5 w-5 text-green-600 dark:text-green-400" />
                                  </div>
                                  <div>
                                    <p className="text-sm text-muted-foreground">Tenants</p>
                                    <p className="text-xl font-semibold text-foreground">
                                      {landlord.tenantCount}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/20 rounded-lg flex items-center justify-center">
                                    <DollarSign className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                                  </div>
                                  <div>
                                    <p className="text-sm text-muted-foreground">Total Earnings</p>
                                    <p className="text-xl font-semibold text-foreground">
                                      {formatCurrency(landlord.earnings)}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}

