

## Delete Old Sample Data from Database

Remove placeholder/sample data that was added during initial setup while keeping your real content.

---

### Data to DELETE

**Team Members (2 sample entries)**
- Alex Thompson (Research Fellow) - placeholder
- Sarah Chen (PhD Candidate) - placeholder

**Workshops (3 sample entries with fake URLs)**
- "Introduction to LLMs for Economic Research" - fake YouTube URL
- "Game Theory and AI Agents" - fake YouTube URL
- "Python Notebooks for LLM Experiments" - placeholder content

**Research Papers (3 sample entries)**
- "Playing Repeated Games with Large Language Models" - fake arXiv link
- "LLMs as Economic Agents: A Framework for Behavioral Analysis" - fake arXiv link
- "The Promise and Pitfalls of AI in Economic Research" - placeholder

---

### Data to KEEP (your real content)

**Team Members**
- Joshua C. Yang (Principal Investigator)
- Dr. Cynthia Wen (Co-Principal Investigator)

**Workshops**
- "Introduction to Prompt Engineering in Python" - real YouTube link
- "Introduction to Agent-Based Modeling (ABM) with NetLogo" - real YouTube link

**Research Papers**
- "LLMs Model Non-WEIRD Populations" - real SSRN paper
- "GPT4o is WEIRD!" - real Medium blog

---

### Implementation Steps

1. Delete sample workshop presenters from `workshop_presenters` junction table (linked to sample workshops)
2. Delete sample workshops from `workshops` table
3. Delete sample research project authors from `research_project_authors` junction table
4. Delete sample research papers from `research_projects` table  
5. Delete sample team members from `team_members` table

All deletions will use the database insert tool with DELETE statements targeting specific record IDs.

