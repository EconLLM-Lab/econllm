import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow, format } from 'date-fns';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Mail, Reply, Archive, Trash2, Inbox as InboxIcon } from 'lucide-react';

type Status = 'new' | 'read' | 'replied' | 'archived';

interface Submission {
  id: string;
  name: string;
  email: string;
  message: string;
  status: Status;
  created_at: string;
}

const statusStyles: Record<Status, string> = {
  new: 'bg-primary/10 text-primary border-primary/20',
  read: 'bg-muted text-muted-foreground border-border',
  replied: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  archived: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function SubmissionsAdmin() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<Status | 'all'>('all');

  const { data: submissions = [], isLoading } = useQuery({
    queryKey: ['contact-submissions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('contact_submissions')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Submission[];
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Status }) => {
      const { error } = await supabase
        .from('contact_submissions')
        .update({ status })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contact-submissions'] }),
    onError: () => toast({ title: 'Update failed', variant: 'destructive' }),
  });

  const deleteSubmission = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('contact_submissions').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['contact-submissions'] });
      toast({ title: 'Message deleted' });
    },
    onError: () => toast({ title: 'Delete failed', variant: 'destructive' }),
  });

  const filtered = filter === 'all' ? submissions : submissions.filter(s => s.status === filter);
  const counts: Record<Status | 'all', number> = {
    all: submissions.length,
    new: submissions.filter(s => s.status === 'new').length,
    read: submissions.filter(s => s.status === 'read').length,
    replied: submissions.filter(s => s.status === 'replied').length,
    archived: submissions.filter(s => s.status === 'archived').length,
  };

  return (
    <AdminLayout title="Inbox" description="Messages from the public contact form">
      <Tabs value={filter} onValueChange={(v) => setFilter(v as Status | 'all')} className="mb-6">
        <TabsList>
          <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
          <TabsTrigger value="new">New ({counts.new})</TabsTrigger>
          <TabsTrigger value="read">Read ({counts.read})</TabsTrigger>
          <TabsTrigger value="replied">Replied ({counts.replied})</TabsTrigger>
          <TabsTrigger value="archived">Archived ({counts.archived})</TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <InboxIcon className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
            <p className="text-muted-foreground">
              {filter === 'all' ? 'No messages yet.' : `No ${filter} messages.`}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => (
            <Card key={s.id} className={s.status === 'new' ? 'border-primary/40' : ''}>
              <CardContent className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-semibold text-foreground">{s.name}</span>
                      <Badge variant="outline" className={`text-xs ${statusStyles[s.status]}`}>
                        {s.status}
                      </Badge>
                    </div>
                    <a
                      href={`mailto:${s.email}`}
                      className="text-sm text-muted-foreground hover:text-primary inline-flex items-center gap-1.5"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      {s.email}
                    </a>
                  </div>
                  <div
                    className="text-xs text-muted-foreground shrink-0"
                    title={format(new Date(s.created_at), 'PPpp')}
                  >
                    {formatDistanceToNow(new Date(s.created_at), { addSuffix: true })}
                  </div>
                </div>

                <p className="text-sm text-foreground/80 whitespace-pre-wrap leading-relaxed mb-4 bg-muted/30 rounded-md p-3">
                  {s.message}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    asChild
                    onClick={() => {
                      if (s.status === 'new') updateStatus.mutate({ id: s.id, status: 'replied' });
                    }}
                  >
                    <a
                      href={`mailto:${s.email}?subject=${encodeURIComponent(`Re: your message to EconLLM Lab`)}`}
                    >
                      <Reply className="w-3.5 h-3.5 mr-1.5" /> Reply
                    </a>
                  </Button>
                  {s.status === 'new' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => updateStatus.mutate({ id: s.id, status: 'read' })}
                    >
                      Mark as read
                    </Button>
                  )}
                  {s.status !== 'archived' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => updateStatus.mutate({ id: s.id, status: 'archived' })}
                    >
                      <Archive className="w-3.5 h-3.5 mr-1.5" /> Archive
                    </Button>
                  )}
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive">
                        <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this message?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete the message from {s.name}. This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteSubmission.mutate(s.id)}
                          className="bg-destructive text-destructive-foreground"
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
