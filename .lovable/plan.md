

## Research Papers & Admin Implementation

I'll add the two research papers to the database and build a complete Research Admin page so you can manage papers going forward.

---

### Papers to Add

**Paper 1: SSRN E-print**
- **Title**: LLMs Model Non-WEIRD Populations: Experiments with Synthetic Cultural Agents
- **Type**: e-print
- **Authors**: C. Monica Capra, Augusto Gonzalez-Bonorino, Emilio Pantoja
- **Description**: A study introducing a methodology using Large Language Models to create Synthetic Cultural Agents (SCAs) representing non-WEIRD populations. SCAs were tested in dictator and ultimatum games, showing cross-cultural variability matching real human subjects.
- **URL**: https://papers.ssrn.com/sol3/papers.cfm?abstract_id=5082714

**Paper 2: Medium Blog**
- **Title**: GPT4o is WEIRD!
- **Type**: blog
- **Author**: Augusto Gonzalez-Bonorino
- **Description**: Using World Values Survey data as a proxy of cultural traits, this analysis demonstrates that GPT4o-mini generates responses very similar to Western Educated Industrialized Rich and Democratic (WEIRD) countries.
- **URL**: https://medium.com/econllm-lab/gpt4o-is-weird-2f5c31aa0629

---

### Author Linking Note

The paper authors (C. Monica Capra, Augusto Gonzalez-Bonorino, Emilio Pantoja) are not currently in your team database. Once you add them via the Team Admin page, I can link them to these papers.

---

### Research Admin Page Features

Building a full-featured admin page modeled after the Team Admin page:

**Core Features**
- List all research papers with title, type, authors, and URL
- Search/filter papers by title or type
- Add new papers via a form dialog
- Edit existing papers
- Delete papers with confirmation dialog
- Multi-select author assignment from existing team members

**Form Fields**
- Title (required)
- Type dropdown: e-print, peer-reviewed, opinion, blog (required)
- Description (required)
- Paper URL (optional)
- Authors multi-select (from team members)

---

### Files to Create

1. **`src/components/admin/ResearchPaperForm.tsx`**
   - Dialog form component for adding/editing papers
   - Form validation with zod
   - Multi-select for authors using existing team members
   - Type dropdown selection

### Files to Modify

2. **`src/pages/admin/ResearchAdmin.tsx`**
   - Complete rewrite with full CRUD functionality
   - Table displaying all papers with actions
   - Search functionality
   - Delete confirmation dialog

---

### Technical Details

```text
+------------------+     +-------------------------+     +------------------+
|                  |     |                         |     |                  |
| research_projects|---->| research_project_authors|<----| team_members     |
|                  |     |                         |     |                  |
| - id             |     | - research_project_id   |     | - id             |
| - title          |     | - team_member_id        |     | - name           |
| - type           |     |                         |     |                  |
| - description    |     +-------------------------+     +------------------+
| - paper_url      |
+------------------+
```

The form will:
1. Insert into `research_projects` table first
2. Then insert author links into `research_project_authors` junction table
3. For updates: delete existing author links, then re-insert new selections

