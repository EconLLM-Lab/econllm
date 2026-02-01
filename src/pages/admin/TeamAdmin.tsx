import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

export default function TeamAdmin() {
  return (
    <AdminLayout
      title="Team Members"
      description="Manage researchers and staff profiles"
    >
      <div className="flex justify-end mb-6">
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Team Member
        </Button>
      </div>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground text-center py-8">
            Team member management will be implemented in the next phase.
          </p>
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
