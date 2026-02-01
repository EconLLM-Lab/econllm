import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

export default function ResearchAdmin() {
  return (
    <AdminLayout
      title="Research Papers"
      description="Manage publications, preprints, and blog posts"
    >
      <div className="flex justify-end mb-6">
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Research Paper
        </Button>
      </div>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground text-center py-8">
            Research paper management with DOI lookup will be implemented in the next phase.
          </p>
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
