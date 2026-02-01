import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { Users, FileText, Video, Plus, Loader2 } from 'lucide-react';

interface DashboardStats {
  teamMembers: number;
  researchPapers: number;
  workshops: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    teamMembers: 0,
    researchPapers: 0,
    workshops: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const [teamResult, researchResult, workshopsResult] = await Promise.all([
          supabase.from('team_members').select('id', { count: 'exact', head: true }),
          supabase.from('research_projects').select('id', { count: 'exact', head: true }),
          supabase.from('workshops').select('id', { count: 'exact', head: true }),
        ]);

        setStats({
          teamMembers: teamResult.count ?? 0,
          researchPapers: researchResult.count ?? 0,
          workshops: workshopsResult.count ?? 0,
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchStats();
  }, []);

  const quickActions = [
    { 
      label: 'Add Team Member', 
      href: '/admin/team', 
      icon: Users,
      description: 'Add a new researcher or staff member'
    },
    { 
      label: 'Add Research Paper', 
      href: '/admin/research', 
      icon: FileText,
      description: 'Add a publication with DOI lookup'
    },
    { 
      label: 'Add Workshop', 
      href: '/admin/workshops', 
      icon: Video,
      description: 'Add a workshop session or recording'
    },
  ];

  return (
    <AdminLayout 
      title="Dashboard" 
      description="Overview of your website content"
    >
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Team Members</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <div className="text-2xl font-bold">{stats.teamMembers}</div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Researchers and staff
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Research Papers</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <div className="text-2xl font-bold">{stats.researchPapers}</div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Publications and preprints
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Workshops</CardTitle>
            <Video className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <div className="text-2xl font-bold">{stats.workshops}</div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Sessions and recordings
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link key={action.href} to={action.href}>
                  <Card className="hover:border-primary/50 hover:shadow-md transition-all cursor-pointer h-full">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-primary/10 rounded-md">
                          <Icon className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-medium text-sm flex items-center gap-1">
                            {action.label}
                            <Plus className="h-3 w-3" />
                          </h3>
                          <p className="text-xs text-muted-foreground mt-1">
                            {action.description}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Help Section */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="text-lg">Need Help?</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground space-y-2">
            <p>
              <strong>Adding Content:</strong> Use the sidebar to navigate to the section you want to manage, 
              then click "Add New" to create new entries.
            </p>
            <p>
              <strong>Editing:</strong> Click on any row in the tables to edit or delete entries.
            </p>
            <p>
              <strong>Research Papers:</strong> You can paste a DOI and the system will automatically 
              fetch paper details from CrossRef/ArXiv.
            </p>
          </div>
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
