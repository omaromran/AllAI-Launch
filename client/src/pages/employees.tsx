import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Pencil, UserPlus } from "lucide-react";
import Header from "@/components/layout/header";
import Sidebar from "@/components/layout/sidebar";
import { useAuth } from "@/hooks/useAuth";
import UserProfileForm from "@/components/forms/user-profile-form";
import type { User } from "@shared/schema";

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

export default function Employees() {
  const { user: currentUser } = useAuth();
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);

  const { data: employees = [], isLoading } = useQuery<Employee[]>({
    queryKey: ["/api/admin/employees"],
    retry: false,
  });

  const handleEdit = (employee: Employee) => {
    // Convert employee to User format for the form
    const userForForm: User = {
      id: employee.id,
      email: employee.email,
      passwordHash: null,
      firstName: employee.firstName,
      lastName: employee.lastName,
      profileImageUrl: employee.profileImageUrl,
      phone: employee.phone,
      bio: null,
      createdAt: employee.createdAt,
      updatedAt: null,
    };
    setEditingEmployee(employee);
    setShowEditDialog(true);
  };

  const getInitials = (firstName: string | null, lastName: string | null, email: string | null) => {
    if (firstName && lastName) {
      return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
    }
    if (firstName) {
      return firstName.charAt(0).toUpperCase();
    }
    if (email) {
      return email.charAt(0).toUpperCase();
    }
    return "U";
  };

  const getFullName = (firstName: string | null, lastName: string | null, email: string | null) => {
    if (firstName && lastName) {
      return `${firstName} ${lastName}`;
    }
    if (firstName) {
      return firstName;
    }
    if (lastName) {
      return lastName;
    }
    return email || "Unknown";
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role.toLowerCase()) {
      case "admin":
        return "default";
      case "manager":
        return "secondary";
      case "accountant":
        return "outline";
      default:
        return "outline";
    }
  };

  return (
    <div className="min-h-screen bg-background flex" data-testid="page-employees">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Header title="Employees" />

        <main className="flex-1 overflow-auto p-6">
          <div className="max-w-7xl mx-auto space-y-6">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-3xl font-bold text-foreground">Employees</h1>
                <p className="text-muted-foreground mt-2">
                  Manage employees across all organizations
                </p>
              </div>
              <Button>
                <UserPlus className="h-4 w-4 mr-2" />
                Add Employee
              </Button>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Employee List</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-muted-foreground">Loading employees...</div>
                  </div>
                ) : employees.length === 0 ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-muted-foreground">No employees found</div>
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Employee</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Phone</TableHead>
                          <TableHead>Organization</TableHead>
                          <TableHead>Role</TableHead>
                          <TableHead>Joined</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {employees.map((employee) => (
                          <TableRow key={employee.id}>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <Avatar>
                                  <AvatarImage src={employee.profileImageUrl || undefined} />
                                  <AvatarFallback>
                                    {getInitials(employee.firstName, employee.lastName, employee.email)}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <div className="font-medium">
                                    {getFullName(employee.firstName, employee.lastName, employee.email)}
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm text-muted-foreground">
                                {employee.email || "—"}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm text-muted-foreground">
                                {employee.phone || "—"}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm font-medium">
                                {employee.orgName}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={getRoleBadgeVariant(employee.role)}>
                                {employee.role}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm text-muted-foreground">
                                {employee.memberCreatedAt
                                  ? new Date(employee.memberCreatedAt).toLocaleDateString()
                                  : "—"}
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(employee)}
                              >
                                <Pencil className="h-4 w-4 mr-2" />
                                Edit
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>

      {/* Edit Employee Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Employee</DialogTitle>
          </DialogHeader>
          {editingEmployee && (
            <UserProfileForm
              user={{
                id: editingEmployee.id,
                email: editingEmployee.email,
                passwordHash: null,
                firstName: editingEmployee.firstName,
                lastName: editingEmployee.lastName,
                profileImageUrl: editingEmployee.profileImageUrl,
                phone: editingEmployee.phone,
                bio: null,
                createdAt: editingEmployee.createdAt,
                updatedAt: null,
              }}
              onSuccess={() => {
                setShowEditDialog(false);
                setEditingEmployee(null);
              }}
              onCancel={() => {
                setShowEditDialog(false);
                setEditingEmployee(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

