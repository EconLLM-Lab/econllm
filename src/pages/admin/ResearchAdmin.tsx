import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { ResearchPaperForm } from '@/components/admin/ResearchPaperForm';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { Plus, Search, Pencil, Trash2, ExternalLink } from 'lucide-react';

interface ResearchProject {
  id: string;
  title: string;
  type: string;
  description: string;
  paper_url: string | null;
  journal_url: string | null;
  venue: string | null;
  created_at: string;
}

interface ResearchProjectAuthor {
  team_member_id: string;
  team_members: {
    id: string;
    name: string;
  };
}

const TYPE_LABELS: Record<string, string> = {
  'e-print': 'E-print',
  'peer-reviewed': 'Peer-Reviewed',
  opinion: 'Opinion',
  blog: 'Blog',
};

const TYPE_COLORS: Record<string, string> = {
  'e-print': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  'peer-reviewed': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  opinion: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  blog: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
};

export default function ResearchAdmin() {
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPaper, setEditingPaper] = useState<ResearchProject | null>(null);
  const [deletingPaper, setDeletingPaper] = useState<ResearchProject | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: papers = [], isLoading } = useQuery({
    queryKey: ['research-papers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('research_projects')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as ResearchProject[];
    },
  });

  const { data: authorsByPaper = {} } = useQuery({
    queryKey: ['research-paper-authors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('research_project_authors')
        .select('research_project_id, team_member_id, team_members(id, name)');
      if (error) throw error;

      const grouped: Record<string, { id: string; name: string }[]> = {};
      (data as unknown as (ResearchProjectAuthor & { research_project_id: string })[]).forEach((row) => {
        if (!grouped[row.research_project_id]) {
          grouped[row.research_project_id] = [];
        }
        grouped[row.research_project_id].push(row.team_members);
      });
      return grouped;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      // Delete author links first
      await supabase
        .from('research_project_authors')
        .delete()
        .eq('research_project_id', id);

      const { error } = await supabase
        .from('research_projects')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['research-papers'] });
      queryClient.invalidateQueries({ queryKey: ['research-paper-authors'] });
      toast({
        title: 'Paper deleted',
        description: 'The research paper has been removed.',
      });
      setDeletingPaper(null);
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to delete the paper. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const filteredPapers = papers.filter(
    (paper) =>
      paper.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      paper.type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleEdit = (paper: ResearchProject) => {
    setEditingPaper(paper);
    setIsFormOpen(true);
  };

  const handleFormClose = (open: boolean) => {
    setIsFormOpen(open);
    if (!open) {
      setEditingPaper(null);
    }
  };

  const handleFormSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['research-papers'] });
    queryClient.invalidateQueries({ queryKey: ['research-paper-authors'] });
    toast({
      title: editingPaper ? 'Paper updated' : 'Paper added',
      description: editingPaper
        ? 'The research paper has been updated.'
        : 'The research paper has been added.',
    });
  };

  return (
    <AdminLayout
      title="Research Papers"
      description="Manage publications, preprints, and blog posts"
    >
      <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search papers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button onClick={() => setIsFormOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Paper
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 text-center text-muted-foreground">
              Loading papers...
            </div>
          ) : filteredPapers.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              {searchQuery
                ? 'No papers match your search.'
                : 'No research papers yet. Add your first paper!'}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Authors</TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPapers.map((paper) => (
                  <TableRow key={paper.id}>
                    <TableCell>
                      <div className="flex items-start gap-2">
                        <div>
                          <p className="font-medium">{paper.title}</p>
                          <p className="text-sm text-muted-foreground line-clamp-1">
                            {paper.description}
                          </p>
                        </div>
                        {paper.paper_url && (
                          <a
                            href={paper.paper_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 text-muted-foreground hover:text-foreground"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={TYPE_COLORS[paper.type] || ''}
                      >
                        {TYPE_LABELS[paper.type] || paper.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {authorsByPaper[paper.id]?.map((a) => a.name).join(', ') || (
                          <span className="text-muted-foreground">No authors</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(paper)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeletingPaper(paper)}
                        >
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

      <ResearchPaperForm
        open={isFormOpen}
        onOpenChange={handleFormClose}
        paper={editingPaper}
        existingAuthorIds={
          editingPaper
            ? authorsByPaper[editingPaper.id]?.map((a) => a.id) || []
            : []
        }
        onSuccess={handleFormSuccess}
      />

      <AlertDialog
        open={!!deletingPaper}
        onOpenChange={(open) => !open && setDeletingPaper(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Research Paper</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingPaper?.title}"? This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingPaper && deleteMutation.mutate(deletingPaper.id)}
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
