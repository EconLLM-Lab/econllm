

## Remove Sample Team Members & Add Real Lab Members

Remove the remaining sample team member and add all 10 real lab members to the database.

---

### Data to DELETE

**Team Members (1 remaining sample)**
- Joshua C. Yang (Principal Investigator) - ID: `35feecd4-a94c-4067-80eb-46fbbc104b9b`

Note: Dr. Cynthia Wen appears to have already been removed from the database.

---

### Data to ADD (10 members)

| Name | Position | Institution |
|------|----------|-------------|
| Monica Capra | PI & co-founder | Claremont Graduate University |
| Augusto Gonzalez-Bonorino | Lead Graduate Researcher & Co-founder | Arizona State University |
| Nathan Fraser | Lead Graduate Researcher | Claremont Graduate University |
| Sujing Luo | Graduate Researcher | Claremont Graduate University |
| Alexis Parker | Graduate Researcher | Claremont Graduate University |
| Joey Lim | Undergraduate Researcher | Pomona College |
| Vaidehi Srinivasan | Undergraduate Researcher | Pomona College |
| Josephine Panner | Undergraduate Researcher | Pitzer College |
| Ian Palmer | Undergraduate Researcher | Pomona College |
| William Walz | Undergraduate Researcher | Pomona College |

---

### Implementation Steps

1. Delete Joshua C. Yang from `team_members` table
2. Insert all 10 new team members with their profile information
3. Profile images left as null (you can add them later via Team Admin)

