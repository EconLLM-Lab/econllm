import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Sparkles, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';

const currentYear = new Date().getFullYear();

const formSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(500, 'Title must be less than 500 characters'),
  type: z.enum(['e-print', 'peer-reviewed', 'opinion', 'blog'], {
    required_error: 'Type is required',
  }),
  description: z.string().trim().min(1, 'Description is required').max(2000, 'Description must be less than 2000 characters'),
  paper_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  published_year: z
    .union([z.coerce.number().int().min(1900).max(currentYear + 1), z.nan()])
    .optional()
    .transform((v) => (typeof v === 'number' && !Number.isNaN(v) ? v : undefined)),
  doi: z.string().trim().max(200).optional().or(z.literal('')),
  arxiv_id: z.string().trim().max(50).optional().or(z.literal('')),
  venue: z.string().trim().max(200).optional().or(z.literal('')),
  journal_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  author_ids: z.array(z.string()).optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface ResearchProject {
  id: string;
  title: string;
  type: string;
  description: string;
  paper_url: string | null;
  published_year?: number | null;
  doi?: string | null;
  arxiv_id?: string | null;
  venue?: string | null;
  journal_url?: string | null;
}

interface ResearchPaperFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  paper?: ResearchProject | null;
  existingAuthorIds?: string[];
  onSuccess: () => void;
}

const PAPER_TYPES = [
  { value: 'e-print', label: 'E-print / Preprint' },
  { value: 'peer-reviewed', label: 'Peer-Reviewed' },
  { value: 'opinion', label: 'Opinion' },
  { value: 'blog', label: 'Blog' },
];

export function ResearchPaperForm({
  open,
  onOpenChange,
  paper,
  existingAuthorIds = [],
  onSuccess,
}: ResearchPaperFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const isEditing = !!paper;
  const { toast } = useToast();

  const { data: teamMembers = [] } = useQuery({
    queryKey: ['team-members'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('team_members')
        .select('id, name')
        .order('name');
      if (error) throw error;
      return data;
    },
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      type: undefined,
      description: '',
      paper_url: '',
      published_year: undefined,
      doi: '',
      arxiv_id: '',
      venue: '',
      journal_url: '',
      author_ids: [],
    },
  });

  useEffect(() => {
    if (paper) {
      form.reset({
        title: paper.title,
        type: paper.type as FormValues['type'],
        description: paper.description,
        paper_url: paper.paper_url || '',
        published_year: paper.published_year ?? undefined,
        doi: paper.doi || '',
        arxiv_id: paper.arxiv_id || '',
        venue: paper.venue || '',
        journal_url: paper.journal_url || '',
        author_ids: existingAuthorIds,
      });
    } else {
      form.reset({
        title: '',
        type: undefined,
        description: '',
        paper_url: '',
        published_year: undefined,
        doi: '',
        arxiv_id: '',
        venue: '',
        journal_url: '',
        author_ids: [],
      });
    }
  }, [paper, existingAuthorIds, form]);

  const generateSummary = async () => {
    const title = form.getValues('title');
    if (!title?.trim()) {
      toast({ title: 'Title required', description: 'Enter a paper title first to generate a summary.', variant: 'destructive' });
      return;
    }
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('summarize-paper', {
        body: { title, currentDescription: form.getValues('description') },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data?.summary) {
        form.setValue('description', data.summary, { shouldValidate: true });
        toast({ title: 'Summary generated', description: 'AI-generated summary has been added to the description field.' });
      }
    } catch (err: any) {
      console.error('Generate summary error:', err);
      toast({ title: 'Generation failed', description: err.message || 'Could not generate summary.', variant: 'destructive' });
    } finally {
      setIsGenerating(false);
    }
  };

  const onSubmit = async (values: FormValues) => {
    setIsSubmitting(true);
    try {
      const paperData = {
        title: values.title,
        type: values.type,
        description: values.description,
        paper_url: values.paper_url || null,
        published_year: values.published_year ?? null,
        doi: values.doi || null,
        arxiv_id: values.arxiv_id || null,
        venue: values.venue || null,
        journal_url: values.journal_url || null,
      };

      let paperId: string;

      if (isEditing && paper) {
        const { error } = await supabase
          .from('research_projects')
          .update(paperData)
          .eq('id', paper.id);
        if (error) throw error;
        paperId = paper.id;

        // Delete existing author links
        await supabase
          .from('research_project_authors')
          .delete()
          .eq('research_project_id', paper.id);
      } else {
        const { data, error } = await supabase
          .from('research_projects')
          .insert(paperData)
          .select('id')
          .single();
        if (error) throw error;
        paperId = data.id;
      }

      // Insert author links
      if (values.author_ids && values.author_ids.length > 0) {
        const authorLinks = values.author_ids.map((authorId) => ({
          research_project_id: paperId,
          team_member_id: authorId,
        }));
        const { error } = await supabase
          .from('research_project_authors')
          .insert(authorLinks);
        if (error) throw error;
      }

      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error('Error saving paper:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Edit Research Paper' : 'Add Research Paper'}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title *</FormLabel>
                  <FormControl>
                    <Input placeholder="Paper title" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select paper type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {PAPER_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Description *</FormLabel>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={generateSummary}
                      disabled={isGenerating}
                      className="h-7 text-xs gap-1"
                    >
                      {isGenerating ? (
                        <><Loader2 className="h-3 w-3 animate-spin" /> Generating...</>
                      ) : (
                        <><Sparkles className="h-3 w-3" /> AI Summary</>
                      )}
                    </Button>
                  </div>
                  <FormControl>
                    <Textarea
                      placeholder="Brief description of the paper"
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="paper_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Paper URL</FormLabel>
                  <FormControl>
                    <Input
                      type="url"
                      placeholder="https://..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="published_year"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Year</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1900}
                        max={currentYear + 1}
                        placeholder={String(currentYear)}
                        value={field.value ?? ''}
                        onChange={(e) =>
                          field.onChange(e.target.value === '' ? undefined : Number(e.target.value))
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="venue"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Venue / Journal</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. AEA, NeurIPS, SSRN" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="journal_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Journal URL</FormLabel>
                  <FormControl>
                    <Input
                      type="url"
                      placeholder="https://www.cambridge.org/core/journals/..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="doi"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>DOI</FormLabel>
                    <FormControl>
                      <Input placeholder="10.xxxx/xxxxx" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="arxiv_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>arXiv ID</FormLabel>
                    <FormControl>
                      <Input placeholder="2403.12345" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="author_ids"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Authors (from team members)</FormLabel>
                  <ScrollArea className="h-32 rounded-md border p-2">
                    <div className="space-y-2">
                      {teamMembers.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          No team members found. Add team members first.
                        </p>
                      ) : (
                        teamMembers.map((member) => (
                          <div
                            key={member.id}
                            className="flex items-center space-x-2"
                          >
                            <Checkbox
                              id={member.id}
                              checked={field.value?.includes(member.id)}
                              onCheckedChange={(checked) => {
                                const current = field.value || [];
                                if (checked) {
                                  field.onChange([...current, member.id]);
                                } else {
                                  field.onChange(
                                    current.filter((id) => id !== member.id)
                                  );
                                }
                              }}
                            />
                            <label
                              htmlFor={member.id}
                              className="text-sm cursor-pointer"
                            >
                              {member.name}
                            </label>
                          </div>
                        ))
                      )}
                    </div>
                  </ScrollArea>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? 'Saving...'
                  : isEditing
                  ? 'Update Paper'
                  : 'Add Paper'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
