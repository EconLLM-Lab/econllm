# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary: academics.** Faculty, graduate students and undergraduates in economics and neighbouring fields. They arrive from a conference conversation, a paper, a workshop recording, or a search. Their job: work out within a minute who this group is, what it studies, whether the work is careful, and who to write to.
- **Secondary: industry research teams** (applied research and data science groups) checking whether the lab's methods hold up outside the seminar room.
- **Tertiary: prospective student contributors**, so far mostly Pomona College undergraduates. They want to know what joining involves and what they get out of it.

## Product Purpose

The public home of the EconLLM Lab. It shows what the lab works on and what it stands for, presents every member as someone worth contacting, puts partners up front, and says honestly what collaborating with the lab involves. It should be more than a landing page. Success: a visitor can name the lab's research stance, find a paper, and reach a specific person without hunting.

## Positioning

An economics research group that uses LLMs and other pre-trained AI models in behavioural and experimental research, with three commitments a neighbouring "AI × econ" lab could not honestly claim as a package:
1. **Solutions that survive the messiness of reality, not only theory.**
2. **Measurement first:** careful about what a model output actually measures (see "Construct-Identified Inference").
3. **Complexity-science methods**, such as agent-based models, alongside LLMs.

Signature research thread: WEIRD vs. non-WEIRD populations, i.e. synthetic cultural agents and who gets studied.

## Operating Context

- Members are spread across institutions (Arizona State, Claremont Graduate University, Pomona College) and work remotely.
- Content today is maintained by hand through a Supabase-backed admin, built with Lovable and deployed on Vercel at econllm-lab.com.
- Planned later, not in scope for the redesign: identifier-based syncing of member outputs (ORCID, OpenAlex, DOIs, GitHub org) through a human-approved review queue.

## Capabilities and Constraints

- Existing stack: Vite + React + TypeScript + Tailwind; Supabase tables `team_members`, `research_projects`, `research_project_authors`, `workshops`, `affiliate_labs`, `contact_submissions`; admin pages; Vercel deploys from `main`.
- **The lab is not a registered entity** (no LLC, no 501(c)(3)) and pays no one today.
- **What the lab can offer contributors today:** semi-mentored, organised research projects that count on a CV; access to the lab's network; active help finding opportunities beyond the lab; a commitment to pay contributors if grants come in.
- **Not offered and must not be implied:** salaries, stipends, visa/OPT sponsorship, institutional appointments. A nonprofit registration is an intention, not a fact.
- Fence: the local redesign must not write to the production Supabase or deploy anything until the owner approves.

## Brand Commitments

- Name: **EconLLM Lab**. Domain: econllm-lab.com.
- **All members are presented equally.** No hierarchy in layout or prominence. Every card shows the name and how to reach the person; whether to show titles/roles is an open decision.
- **Partners appear early, not buried in the footer:** Talking to Machines (talkingtomachines.org, based at Oxford).
- The owner wants a new look. The current Lovable look is explicitly rejected: navy-to-purple gradient hero, gradient text, glass cards, icon-badged headings, everything centred.

## Evidence on Hand

Snapshot at `.sketches/data/*.json`, read-only from production, 2026-11-14.
- **Members (9):** Monica Capra (Director & Co-founder, CGU); Augusto Gonzalez-Bonorino (Lead Graduate Researcher & Co-founder, ASU); Nathan Fraser (Lead Graduate Researcher, CGU); Sujing Luo (Graduate Researcher, CGU); Kseniia Biriukova (Graduate Researcher, ASU W. P. Carey); Joey Lim, William Walz, Vaidehi Srinivasan, Ian Palmer (Undergraduate Researchers, Pomona). Eight have photos; Joey Lim has none.
- **Research (3):** "LLMs Can Model Non-WEIRD Populations: Experiments with Synthetic Cultural Agents" (e-print); "GPT4o is WEIRD!" (blog); "Construct-Identified Inference" (blog).
- **Workshops (2):** Introduction to Prompt Engineering in Python (2024-03-07); Introduction to Agent-Based Modeling with NetLogo (2024-12-09).
- **Press (1):** a Podbean podcast episode (`src/data/mediaMentions.ts`).
- **Partner (1):** Talking to Machines.
- **Absent, never to be fabricated:** testimonials, funding, grant amounts, member counts beyond the nine above, publication venues not in the data, institutional endorsements. Expertise tags for members are not in the data; mockups that show them must label them as placeholders for members to confirm.

## Product Principles

1. **Show the work, not the vibe.** Papers, methods and people beat slogans.
2. **Everyone equal, everyone reachable.**
3. **Honest offer.** Say exactly what collaborating gives you today, and what it does not.
4. **Partners as credibility, stated precisely.** Name the relationship accurately; never imply an affiliation that does not exist.
5. **Phone and desktop are one design**, not two drifting versions.

## Open decisions (owner)

- Whether to show titles/roles on member cards.
- How to phrase the relationship with Talking to Machines / Oxford (partner lab? affiliated? collaborators?).
- How candid the public "collaborate" copy is about being unregistered and unpaid.
