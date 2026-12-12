# Hardy Orchid Society

The Hardy Orchid Society website shares information about the study, conservation, and cultivation of hardy orchids. It brings together growers, field botanists, conservation volunteers, and anyone interested in native orchids.

**Website:** [https://eshemak.github.io/Hardy-Orchid-Society/](https://eshemak.github.io/Hardy-Orchid-Society/)

## What you'll find

- **About the Society:** its mission, committee, constitution, and contact details.
- **Membership:** joining and renewal information, member benefits, the Society journal, and competitions.
- **Events and field trips:** meetings, regional groups, shows, booking information, and event reports.
- **Conservation and research:** projects, field surveys, research, partner organisations, and conservation grants.
- **Growing hardy orchids:** cultivation guidance, seed-bank information, seed-sowing resources, and propagator information.
- **Orchid identification:** a guide to British and Irish orchids, with profiles for many native species.
- **Member resources:** a members area and discussion forum.

## How the site is built

This is a static website built with HTML, CSS, and JavaScript. Shared header and footer components are in `shared/`; page content is organised into folders such as `about/`, `events/`, `conservation/`, `cultivation/`, and `orchids/`. Images and supporting documents are stored in `assets/` and `images/`.

## Publishing

The site is hosted on GitHub Pages. The workflow in `.github/workflows/static.yml` deploys the repository contents when changes are pushed to `main`, and can also be run manually from the Actions tab. No separate build step is required.

## Editing the identification guide

The identification guide, the orchid profiles linked from it, and the checklist support administrator editing through Supabase. Published edits are stored in Supabase, not in this repository; the original HTML is shown if no edit has been saved. If Supabase is unavailable, the page displays a warning and the original HTML. Changes to the repository's original HTML do not automatically replace an already published Supabase version.

### Supabase setup

1. In the project's SQL editor, run `supabase/identification-passwords.sql`, then run `supabase/identification-guide.sql`. The scripts create public-read pages, an administrator allowlist, row-level security policies, and a public `identification-media` storage bucket. Do not run the guide script if a bucket with that name already contains private files: it makes that bucket public.
2. In Authentication, disable public sign-ups. Configure the Auth URL settings to allow `https://eshemak.github.io/Hardy-Orchid-Society/login.html` as a redirect URL (including its `?recovery=1` query), and configure email delivery so administrators can receive password reset messages. Supabase's default email service may only deliver to project team addresses; use custom SMTP for other administrators. Create each administrator in the Authentication dashboard with an email and a unique temporary password, confirm the account, and deliver the credentials securely. Add the Auth user UUID to the allowlist using the SQL editor:

   ```sql
   insert into public.identification_admins (user_id)
   values ('AUTH-USER-UUID');
   ```

   Repeat for each administrator. Administrators must change the temporary password on first sign-in before editing or uploading. The password setup expects Supabase's standard bcrypt password hashes; the SQL fails rather than weakening enforcement if another password format is in use. Remove their row to revoke editing access. A signed-in user is not an administrator unless their UUID is in this table. Never place a service-role or secret key in the site.
3. `shared/identification-config.js` contains the project's URL and public publishable key. If the project changes, update those values; these are intentionally public and rely on the SQL policies for security.
4. Deploy the site, then use **Admin login** in the footer to open the editing guide. Select **Admin login** in the guide, sign in, select the pencil on an editable page, edit the page, and select **Save**. Use **Upload and insert** to add a JPEG, PNG, GIF, WebP or PDF up to 10 MB at the cursor. Enter descriptive alt text for images or a link title for PDFs. Files in the bucket are public as soon as they are uploaded, even before saving the page; cancelling an edit does not remove them.

The editor detects conflicting saves by another administrator. If a conflict occurs, copy your unsaved changes before cancelling and reloading the current version. Manage unused uploads and backups through Supabase. Back up the database and storage separately from GitHub.

Administrators can use **Forgot password?** on the login page to receive a reset link. Existing installations must run `supabase/identification-passwords.sql` before deploying this version; existing administrators will be required to change their current password on their next sign-in. If the password was changed but finishing setup failed, sign in again using the new password.

Passwords must contain at least 12 characters, including uppercase and lowercase letters, a number and a special character, and cannot exceed 72 bytes. In Supabase Authentication password-security settings, set the minimum length to 12 and required characters to digits, lowercase and uppercase letters, and symbols. This project-wide setting also affects any other users of the same Supabase project; it is necessary to enforce the policy on password resets outside the website. After updating the website, rerun `supabase/identification-passwords.sql` to update the first-login check.
