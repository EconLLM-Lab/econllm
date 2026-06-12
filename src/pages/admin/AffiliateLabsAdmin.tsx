import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AffiliateLabForm, type AffiliateLab } from '@/components/admin/AffiliateLabForm';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, Pencil, Trash2, ExternalLink, Loader2 } from 'lucide-react';

export default function AffiliateLabsAdmin() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AffiliateLab | null>(null);
  const [deleting, setDeleting] = useState<AffiliateLab | null>(null);

  const { data: labs = [], isLoading } = useQuery({
    queryKey: ['affiliate-labs-admin'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('affiliate_labs')
        .select('id, name, description, url, image_url, sort_order')
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true });
      if (error) throw error;
      return data as AffiliateLab[];
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('affiliate_labs').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['affiliate-labs-admin'] });
      qc.invalidateQueries({ queryKey: ['affiliate-labs'] });
      toast({ title: 'Lab deleted' });
      setDeleting(null);
    },
    onError: () => toast({ title: 'Delete failed', variant: 'destructive' }),
  });

  const onSuccess = () => {
    qc.invalidateQueries({ queryKey: ['affiliate-labs-admin'] });
    qc.invalidateQueries({ queryKey: ['affiliate-labs'] });
    toast({ title: editing ? 'Lab updated' : 'Lab added' });
    setEditing(null);
  };

  return (
    <AdminLayout title="Affiliate Labs" description="Manage the collaborator labs shown on the Team page">
      <div className="flex justify-end mb-6">
        <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" /> Add Lab
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : labs.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">No affiliate labs yet.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="w-[80px]">Order</TableHead>
                  <TableHead className="w-[120px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {labs.map((lab) => (
                  <TableRow key={lab.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{lab.name}</span>
                        {lab.url && (
                          <a href={lab.url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground line-clamp-2 max-w-md">
                      {lab.description || '—'}
                    </TableCell>
                    <TableCell>{lab.sort_order}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => { setEditing(lab); setFormOpen(true); }}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleting(lab)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AffiliateLabForm
        open={formOpen}
        onOpenChange={(o) => { setFormOpen(o); if (!o) setEditing(null); }}
        lab={editing}
        onSuccess={onSuccess}
      />

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Affiliate Lab</AlertDialogTitle>
            <AlertDialogDescription>
              Delete "{deleting?.name}"? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleting && del.mutate(deleting.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
