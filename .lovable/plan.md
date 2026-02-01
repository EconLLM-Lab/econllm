

## Content Management Strategy for EconLLM Lab

### Overview

This plan creates a simple, secure admin panel that allows 2-3 designated lab admins to manage all website content without needing access to Lovable or Supabase directly. The interface will feel familiar to spreadsheet users with clear forms and table views.

---

### Data Pipeline Architecture

```text
+------------------+     +-------------------+     +------------------+
|   Admin Panel    |---->|   Supabase DB     |---->|  Public Website  |
| (authenticated)  |     | (source of truth) |     |   (read-only)    |
+------------------+     +-------------------+     +------------------+
        |                         ^
        v                         |
+------------------+              |
| DOI Verification |--------------|
|  (ArXiv, CrossRef)|  (auto-fill metadata)
+------------------+
```

**Key Principle**: Supabase remains the single source of truth. The admin panel is purely a friendly interface for managing data, while the public website reads from the same database.

---

### Phase 1: Authentication and Access Control

**Database Changes:**

1. Create a `user_roles` table with an `app_role` enum (admin, moderator):
   - `admin` - Full CRUD access to all content
   - `moderator` - Can add/edit but not delete (optional future use)

2. Create a security-definer helper function `has_role()` to check permissions without triggering RLS recursion

3. Add RLS policies to all content tables:
   - `team_members` - Admins can insert/update/delete
   - `research_projects` - Admins can insert/update/delete
   - `workshops` - Admins can insert/update/delete
   - Junction tables inherit parent permissions

**Frontend Changes:**

1. Create `/admin` route with login page
2. Use Supabase Auth (email/password or magic link)
3. Add auth context and protected route wrapper
4. Redirect unauthorized users to login

---

### Phase 2: Admin Dashboard Structure

**New Pages:**

| Route | Purpose |
|-------|---------|
| `/admin` | Dashboard overview with quick stats |
| `/admin/team` | Manage team members |
| `/admin/research` | Manage research papers |
| `/admin/workshops` | Manage workshops |

**Dashboard Features:**
- Quick stats (total team members, papers, workshops)
- Recent additions
- Quick action buttons to add new content
- Status indicators for any issues

---

### Phase 3: Team Members Management

**Interface Design:**
- Table view showing all team members (sortable, searchable)
- "Add New Member" button opens a modal form
- Edit/Delete actions on each row
- Drag-and-drop reordering for display order (optional)

**Form Fields:**
- Name (required)
- Position/Role (required)
- Institution (optional)
- Email (optional)
- Profile Image (file upload to Supabase Storage)
- LinkedIn URL (validated URL)
- Website URL (validated URL)
- Medium/Blog URL (validated URL)

**Validation:**
- URL format validation for all links
- Image size/type restrictions
- Required field enforcement

---

### Phase 4: Research Papers Management

**Smart DOI Lookup Feature:**

When admin enters a DOI, the system will:
1. Query CrossRef API (free, no auth required) for paper metadata
2. Auto-fill: title, authors, publication date, abstract, journal/venue
3. Check ArXiv if applicable for preprint versions
4. Admin can review and edit before saving

**Interface Design:**
- Table view with filters by type (e-print, peer-reviewed, opinion, blog)
- Columns: Title, Authors, Type, Date Added, Actions
- "Add Paper" form with two modes:
  - **Quick Add**: Paste DOI and auto-fetch metadata
  - **Manual Entry**: Fill all fields manually

**Form Fields:**
- DOI (triggers auto-lookup)
- Title (required)
- Description/Abstract (required)
- Type (dropdown: e-print, peer-reviewed, opinion, blog)
- Paper URL (required for external link)
- Authors (multi-select from team members)

---

### Phase 5: Workshops Management

**Interface Design:**
- Table view sorted by date
- Video thumbnail preview for YouTube/Vimeo links
- Columns: Title, Date, Presenters, Video Status, Actions

**Form Fields:**
- Title (required)
- Date (required, date picker)
- Description (required, textarea)
- Video URL (YouTube, Vimeo, or Zoom - validated)
- Presenters (multi-select from team members)

**Video URL Handling:**
- Auto-detect platform (YouTube/Vimeo/Zoom)
- Extract video ID for thumbnail generation
- Validate URL format before saving

---

### Phase 6: Edge Function for DOI Verification

**Create Supabase Edge Function: `verify-doi`**

Purpose: Fetch paper metadata from CrossRef/ArXiv APIs

```text
Request:  POST { doi: "10.1234/example" }
Response: {
  title: "Paper Title",
  authors: ["Name1", "Name2"],
  abstract: "...",
  publication_date: "2024-01-15",
  journal: "Journal Name",
  arxiv_id: "2401.12345" (if applicable),
  url: "https://doi.org/..."
}
```

APIs to integrate:
- **CrossRef** (https://api.crossref.org) - Free, comprehensive metadata
- **ArXiv** (https://export.arxiv.org/api) - For preprints

---

### Technical Details

**New Files to Create:**

```text
src/
  contexts/
    AuthContext.tsx           # Auth state management
  hooks/
    useAuth.ts                # Auth hooks
  pages/
    admin/
      Index.tsx               # Admin dashboard
      Login.tsx               # Login page
      TeamAdmin.tsx           # Team member management
      ResearchAdmin.tsx       # Research paper management
      WorkshopsAdmin.tsx      # Workshop management
  components/
    admin/
      AdminLayout.tsx         # Admin page wrapper with nav
      ProtectedRoute.tsx      # Auth guard component
      DataTable.tsx           # Reusable table component
      TeamMemberForm.tsx      # Add/edit team member form
      ResearchPaperForm.tsx   # Add/edit paper form
      WorkshopForm.tsx        # Add/edit workshop form
      DOILookup.tsx           # DOI verification component
      ImageUpload.tsx         # Profile image upload component

supabase/
  functions/
    verify-doi/
      index.ts                # DOI verification edge function
```

**Database Migrations:**
1. Create `app_role` enum type
2. Create `user_roles` table
3. Create `has_role()` security definer function
4. Add RLS policies for admin access

---

### Security Considerations

1. **Authentication**: Supabase Auth with email/password
2. **Authorization**: Role-based access via `user_roles` table
3. **RLS Policies**: All content tables protected
4. **Input Validation**: Zod schemas for all forms
5. **URL Validation**: Strict validation for external links
6. **Image Upload**: Size limits, type restrictions
7. **CORS**: Edge function properly configured

---

### User Experience for Maintainers

The admin panel will prioritize simplicity:

- **Clean, familiar interface** - Looks like a simple spreadsheet with buttons
- **Inline validation** - Errors shown immediately, not after submission
- **Confirmation dialogs** - "Are you sure?" before deleting anything
- **Undo capability** - Soft delete with 30-day recovery (optional)
- **Help tooltips** - Brief explanations on each field
- **Success feedback** - Clear toast messages after each action

---

### Implementation Order

1. **Week 1**: Database setup (roles, RLS, functions)
2. **Week 1**: Authentication flow and protected routes
3. **Week 2**: Admin dashboard and layout
4. **Week 2**: Team member management CRUD
5. **Week 3**: Research paper management with DOI lookup
6. **Week 3**: Workshop management
7. **Week 4**: Testing, polish, and documentation

---

### Future Enhancements (Optional)

- **Activity log**: Track who changed what and when
- **Scheduled publishing**: Draft mode for content not yet ready
- **Bulk import**: CSV upload for migrating existing data
- **Email notifications**: Alert admins when content needs review
- **Analytics dashboard**: See which content is most viewed

