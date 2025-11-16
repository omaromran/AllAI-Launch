import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/layout/header";
import Sidebar from "@/components/layout/sidebar";
import { LiveNotification } from "@/components/ui/live-notification";
import { Building, Building2, Users, DollarSign, TrendingUp, UserCog } from "lucide-react";
import { useLocation } from "wouter";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Legend, ResponsiveContainer } from "recharts";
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

interface ChartData {
  months: string[];
  data: Array<{
    month: string;
    landlords: number;
    properties: number;
  }>;
}

interface Employee {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  profileImageUrl: string | null;
  createdAt: Date | null;
  orgId: string;
  orgName: string;
  role: string;
  memberCreatedAt: Date | null;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data: landlords = [], isLoading: landlordsLoading } = useQuery<Landlord[]>({
    queryKey: ["/api/admin/landlords"],
    retry: false,
  });

  const { data: employees = [], isLoading: employeesLoading } = useQuery<Employee[]>({
    queryKey: ["/api/admin/employees"],
    retry: false,
  });

  const { data: chartData, isLoading: chartLoading } = useQuery<ChartData>({
    queryKey: ["/api/admin/stats/chart"],
    retry: false,
  });

  // Calculate totals
  const totalLandlords = landlords.length;
  const totalProperties = landlords.reduce((sum, landlord) => sum + landlord.propertyCount, 0);
  const totalTenants = landlords.reduce((sum, landlord) => sum + landlord.tenantCount, 0);
  const totalEmployees = employees.length;

  const chartConfig = {
    landlords: {
      label: "Landlords",
      color: "hsl(var(--chart-1))",
    },
    properties: {
      label: "Properties",
      color: "hsl(var(--chart-2))",
    },
  };

  return (
    <div className="min-h-screen bg-background flex" data-testid="page-admin-dashboard">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Header title="" />

        <main className="flex-1 overflow-auto p-6">
          <div className="max-w-7xl mx-auto space-y-6">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-3xl font-bold text-foreground" data-testid="text-admin-dashboard-title">
                  Admin Dashboard
                </h1>
                <p className="text-muted-foreground mt-2">
                  System overview and landlord management
                </p>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <Card 
                className="cursor-pointer hover:bg-accent transition-colors active:scale-[0.98]"
                onClick={() => setLocation('/landlords')}
              >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Landlords</CardTitle>
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-total-landlords">
                    {landlordsLoading ? "—" : totalLandlords}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Total landlords
                  </p>
                </CardContent>
              </Card>

              <Card 
                className="cursor-pointer hover:bg-accent transition-colors active:scale-[0.98]"
                onClick={() => setLocation('/properties')}
              >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Properties</CardTitle>
                  <Building className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600" data-testid="text-total-properties">
                    {landlordsLoading ? "—" : totalProperties}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Total properties
                  </p>
                </CardContent>
              </Card>

              <Card 
                className="cursor-pointer hover:bg-accent transition-colors active:scale-[0.98]"
                onClick={() => setLocation('/tenants')}
              >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Tenants</CardTitle>
                  <Users className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600" data-testid="text-total-tenants">
                    {landlordsLoading ? "—" : totalTenants}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Total tenants
                  </p>
                </CardContent>
              </Card>

              <Card 
                className="cursor-pointer hover:bg-accent transition-colors active:scale-[0.98]"
                onClick={() => setLocation('/employees')}
              >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Employees</CardTitle>
                  <UserCog className="h-4 w-4 text-purple-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-purple-600" data-testid="text-total-employees">
                    {employeesLoading ? "—" : totalEmployees}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Total employees
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Chart Section */}
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>Growth Overview - Last 12 Months</CardTitle>
              </CardHeader>
              <CardContent>
                {chartLoading ? (
                  <div className="h-[400px] flex items-center justify-center">
                    <div className="text-muted-foreground">Loading chart data...</div>
                  </div>
                ) : chartData && chartData.data.length > 0 ? (
                  <ChartContainer config={chartConfig} className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData.data}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="month" 
                          tick={{ fontSize: 12 }}
                          angle={-45}
                          textAnchor="end"
                          height={80}
                        />
                        <YAxis tick={{ fontSize: 12 }} />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Legend />
                        <Bar 
                          dataKey="landlords" 
                          fill={chartConfig.landlords.color}
                          name="Landlords Added"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar 
                          dataKey="properties" 
                          fill={chartConfig.properties.color}
                          name="Properties Added"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                ) : (
                  <div className="h-[400px] flex items-center justify-center">
                    <div className="text-muted-foreground">No data available</div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>

      {user && (
        <LiveNotification
          userRole="admin"
          userId={user.id}
        />
      )}
    </div>
  );
}
