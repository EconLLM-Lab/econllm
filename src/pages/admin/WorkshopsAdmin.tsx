import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

export default function WorkshopsAdmin() {
  return (
    <AdminLayout
      title="Workshops"
      description="Manage workshop sessions and video recordings"
    >
      <div className="flex justify-end mb-6">
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Workshop
        </Button>
      </div>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground text-center py-8">
            Workshop management will be implemented in the next phase.
          </p>
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
