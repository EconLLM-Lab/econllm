

## Complete Plan: Fix Upload Limit, Admin 404 Error, Image Display & Upload Augusto's Photo

This plan addresses four issues:
1. Increase the image upload size limit from 5MB to 15MB
2. Fix the 404 error when accessing `/admin` on Vercel deployment
3. Ensure profile images display properly without cropping/squashing
4. Upload Augusto's headshot

---

### Issue 1: Increase Upload Size Limit to 15MB

**Current state:** The `ImageUpload` component limits files to 5MB (line 41)

**Changes to `src/components/admin/ImageUpload.tsx`:**

| Line | Current | New |
|------|---------|-----|
| 41 | `5 * 1024 * 1024` | `15 * 1024 * 1024` |
| 44 | `"Please select an image smaller than 5MB"` | `"Please select an image smaller than 15MB"` |
| 160 | `"JPG, PNG, GIF, WebP. Max 5MB."` | `"JPG, PNG, GIF, WebP. Max 15MB."` |

---

### Issue 2: Fix 404 on /admin Route (Vercel)

**Problem:** When accessing `/admin` directly on the deployed Vercel site, the server returns a 404 because Vercel looks for an actual `/admin/index.html` file. Since this is a Single Page Application using React Router, all routes need to be handled by `index.html`.

**Solution:** Create a `vercel.json` file in the project root with rewrite rules.

**New file: `vercel.json`**
```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

This tells Vercel: "For any URL path, serve index.html" - allowing React Router to handle routing on the client side.

---

### Issue 3: Fix Image Display (No Cropping/Squashing)

**Analysis:** Looking at the current implementation:
- The Avatar component on the Team page (line 170) uses `className="object-cover"` on the AvatarImage
- `object-cover` crops the image to fill the container, which can cut off faces in portrait photos
- The Avatar component from Radix has proper styling, but we need to ensure images fit nicely

**Recommended approach:** Keep `object-cover` but ensure it centers on faces properly. The `object-cover` behavior is actually preferred for profile images because:
- It fills the circular frame completely (no empty space)
- It maintains aspect ratio
- Most headshots are already cropped appropriately

However, to address the squashing concern, we should ensure the image container maintains proper aspect ratio. The current Avatar uses `w-32 h-32` which is square - this is correct for circular avatars.

**The real issue** is likely that the uploaded images need to be properly sized/cropped before upload, or we should use `object-position: top` to prioritize showing the top of the image (where faces typically are).

**Changes to `src/pages/Team.tsx`:**
- Line 170: Change `className="object-cover"` to `className="object-cover object-top"` to prioritize showing the top of portrait photos where faces are

**Changes to `src/components/admin/ImageUpload.tsx`:**
- Line 127: Change `className="w-32 h-32 object-cover rounded-full..."` to `className="w-32 h-32 object-cover object-top rounded-full..."` for consistency in the preview

---

### Issue 4: Upload Augusto's Profile Image

**Team member:** Augusto Gonzalez-Bonorino  
**ID:** `29bc464e-dff3-4a87-b55f-af3fb8c5fc26`  
**Current profile_image_url:** null

**Process:**
1. Copy the uploaded image to the project's public folder
2. Upload to the storage bucket `team-profile-images`
3. Update the database record with the new image path

---

### Summary of All Changes

| File | Change |
|------|--------|
| `src/components/admin/ImageUpload.tsx` | Update size limit 5MB to 15MB (lines 41, 44, 160); Add `object-top` class (line 127) |
| `src/pages/Team.tsx` | Add `object-top` class to AvatarImage (line 170) |
| `vercel.json` | Create new file with SPA rewrite rules |
| Database | Update Augusto's `profile_image_url` after uploading the provided image |

---

### Technical Details

```text
File Changes Summary
====================

src/components/admin/ImageUpload.tsx
├── Line 41: Change file size limit from 5MB to 15MB
├── Line 44: Update error message to reference 15MB
├── Line 127: Add object-top class for better face positioning
└── Line 160: Update help text to reference 15MB

src/pages/Team.tsx
└── Line 170: Add object-top class to AvatarImage

vercel.json (NEW FILE)
└── Add rewrite rules for SPA routing

Database Update
└── team_members.profile_image_url WHERE id = '29bc464e-dff3-4a87-b55f-af3fb8c5fc26'
```

After implementation, you will be able to:
- Upload images up to 15MB
- Access `/admin` directly from the deployed Vercel URL
- See profile photos display correctly without awkward cropping
- View Augusto's profile photo on the Team page

