import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Button } from '@/components/ui/button';
import { ImageUpload } from './ImageUpload';
import { Loader2 } from 'lucide-react';

const urlSchema = z.string().url('Please enter a valid URL').or(z.literal(''));

const teamMemberSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
  position: z.string().min(1, 'Position is required').max(100, 'Position must be less than 100 characters'),
  institution: z.string().max(200, 'Institution must be less than 200 characters').optional().or(z.literal('')),
  email: z.string().email('Please enter a valid email').or(z.literal('')).optional(),
  linkedin_url: urlSchema.optional(),
  website_url: urlSchema.optional(),
  medium_url: urlSchema.optional(),
  profile_image_url: z.string().optional().nullable(),
});

export type TeamMemberFormData = z.infer<typeof teamMemberSchema>;

interface TeamMemberFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: TeamMemberFormData) => Promise<void>;
  initialData?: TeamMemberFormData & { id?: string };
  isLoading?: boolean;
}

export function TeamMemberForm({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  isLoading,
}: TeamMemberFormProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(initialData?.profile_image_url || null);
  
  const form = useForm<TeamMemberFormData>({
    resolver: zodResolver(teamMemberSchema),
    defaultValues: {
      name: '',
      position: '',
      institution: '',
      email: '',
      linkedin_url: '',
      website_url: '',
      medium_url: '',
      profile_image_url: null,
    },
  });

  // Reset form when initialData changes
  useEffect(() => {
    if (initialData) {
      form.reset({
        name: initialData.name || '',
        position: initialData.position || '',
        institution: initialData.institution || '',
        email: initialData.email || '',
        linkedin_url: initialData.linkedin_url || '',
        website_url: initialData.website_url || '',
        medium_url: initialData.medium_url || '',
        profile_image_url: initialData.profile_image_url || null,
      });
      setImageUrl(initialData.profile_image_url || null);
    } else {
      form.reset({
        name: '',
        position: '',
        institution: '',
        email: '',
        linkedin_url: '',
        website_url: '',
        medium_url: '',
        profile_image_url: null,
      });
      setImageUrl(null);
    }
  }, [initialData, form]);

  const handleSubmit = async (data: TeamMemberFormData) => {
    await onSubmit({
      ...data,
      profile_image_url: imageUrl,
    });
  };

  const isEdit = !!initialData?.id;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Team Member' : 'Add Team Member'}</DialogTitle>
          <DialogDescription>
            {isEdit 
              ? 'Update the team member information below.' 
              : 'Fill in the details to add a new team member.'}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            {/* Profile Image */}
            <div className="flex justify-center mb-4">
              <ImageUpload
                value={imageUrl || undefined}
                onChange={setImageUrl}
                bucket="team-profile-images"
              />
            </div>

            {/* Name */}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="John Doe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Position */}
            <FormField
              control={form.control}
              name="position"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Position *</FormLabel>
                  <FormControl>
                    <Input placeholder="Research Fellow" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Institution */}
            <FormField
              control={form.control}
              name="institution"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Institution</FormLabel>
                  <FormControl>
                    <Input placeholder="University of Example" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Email */}
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="john@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* LinkedIn URL */}
            <FormField
              control={form.control}
              name="linkedin_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>LinkedIn URL</FormLabel>
                  <FormControl>
                    <Input placeholder="https://linkedin.com/in/johndoe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Website URL */}
            <FormField
              control={form.control}
              name="website_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Website URL</FormLabel>
                  <FormControl>
                    <Input placeholder="https://johndoe.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Medium URL */}
            <FormField
              control={form.control}
              name="medium_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Medium/Blog URL</FormLabel>
                  <FormControl>
                    <Input placeholder="https://medium.com/@johndoe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isEdit ? 'Saving...' : 'Adding...'}
                  </>
                ) : (
                  isEdit ? 'Save Changes' : 'Add Member'
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
