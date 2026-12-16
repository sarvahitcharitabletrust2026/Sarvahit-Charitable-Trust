# Sarvahit OAuth scope fix

1. Finish or pause existing uploads. Stop the old media worker before switching the admin portal to the new code.
2. Copy the JavaScript files to the same paths in the existing repository. Keep the existing callback.js and other project files. The worker file belongs in server/, as expected by MediaWorker.Dockerfile.
3. Run the complete supabase-all-in-one.sql in the existing Supabase project SQL Editor. It includes the separate media connections and prior website migrations.
4. Keep the current GOOGLE_REDIRECT_URI and encryption key. Commit and deploy the updated Portal to Production. Rebuild and restart the media worker with its existing environment variables.
5. In Cloud Publishing, use Connect Google Drive, Connect YouTube Channel for uploads and edits, and Connect YouTube Analytics for Dashboard metrics. Approve each consent separately, then click Refresh Status. Existing grants from the earlier single-flow version are not reused. Restage any pending uploads created before the update.
6. Verify the Drive folder, Trust YouTube channel and analytics statuses. If an existing Drive folder returns an access error after consent, drive.file requires that the app be granted access to that specific folder (for example via Google Picker) or that the configured folder was created by the app. Test a private upload after the worker is ready.

Deploy and test against your production Google account and configured Trust channel. No provider access was verified against production from this workspace.

## Beneficiary deletion and volunteer registration

1. Run the Volunteer IDs, passport photos and birthday email scheduling section at the end of supabase-all-in-one.sql in the existing Supabase project. If the institution workspace has not been set up, run the Beneficiary and institution records section as well.
2. Update the active Drive upload Apps Script project with google-drive-upload.gs. Keep SUPABASE_SERVICE_ROLE_KEY in Script Properties. The deployment owner needs write access to the volunteer passport photo folder and permission to trash files in the beneficiary folder. Keep the passport photo folder restricted to authorized Trust staff.
3. From the Trust Google account, run installVolunteerBirthdayTrigger once in Apps Script and authorize Drive, email and trigger permissions. If the manifest lists scopes manually, include https://www.googleapis.com/auth/script.scriptapp in addition to the existing Drive, external request and send mail scopes. The daily trigger runs during the 9 to 10 a.m. India time window and sends the placeholder wish for the following day.
4. Deploy a new version of the existing Apps Script web app, keeping its current URL. Deploy the updated index.html, volunteer.html, admin.html and beneficiary-institutions.html together.
5. Verify with test data. Register a volunteer with and without a photo, check the ID and DOB in Admin, and delete a test institution attachment. Use a test volunteer with tomorrow's month and day to verify the birthday email from the Trust account.

## Volunteer email verification and privacy

1. Run the Volunteer email verification and role-based mobile visibility section at the end of supabase-all-in-one.sql after the Volunteer IDs migration. Deploy the updated admin.html with this migration because the volunteer panel now uses the role-filtered RPC.
2. Update and redeploy google-drive-upload.gs under the same web app URL. Keep public access to the registration and verification endpoints and use the Trust account as the execution owner for sending both emails. Deploy index.html with the Apps Script update.
3. Register test volunteers and verify the first message links to a confirmation page. Select Verify Email, then confirm the second message shows the name and unique Volunteer ID. Check that pending volunteers do not appear in the public count or birthday job.
4. Sign in as Admin and as a trustee. Check that a female volunteer mobile number appears only for Admin, including in Excel. Filter by State and City before downloading Excel and compare the rows with the dashboard. Existing entries with an unknown gender have admin-only mobile numbers until their gender is recorded.

## New volunteer ID sequence and birthday template

Run the Volunteer IDs for new registrations section at the end of supabase-all-in-one.sql. New IDs start at SCT_001. Existing IDs stay valid. Redeploy google-drive-upload.gs to activate the birthday template. The existing daily trigger continues sending the day before each birthday.

## Volunteer approval, login and dashboard

1. In Supabase, apply **supabase-all-in-one.sql** for a full setup. If the existing site already has the earlier volunteer registration migration, run only the final **Volunteer portal approval, account access, activity and profile changes** section, from its BEGIN through COMMIT. Also apply the final **Volunteer portal multi-recipient events and event date validation** transaction. If volunteer portal SQL is already installed, apply only that final transaction. Keep the Email auth provider enabled and add the deployed volunteer portal URL to the Supabase Auth redirect allowlist.
2. Update the existing Drive upload Apps Script with **google-drive-upload.gs** and publish a new deployment version using its current URL. Keep the existing SUPABASE_SERVICE_ROLE_KEY in Script Properties. Keep the configured volunteer Drive root private and writable by the script owner. Run initializeVolunteerDataFolder in the Apps Script editor to create or confirm the Volunteer Data folder and print its URL in the execution log. New registration photos go under Volunteer Data / Volunteer Name in the configured Drive root. Certificates go under Volunteer Data / Volunteer Name / Certificate / Year. The Admin, volunteer login and public volunteer registration use the same Apps Script deployment for volunteer actions. Existing files remain accessible through their saved Drive file IDs. The script owner must be authorized to send email.
3. Deploy **index.html**, **admin.html**, **volunteer-portal.html**, **volunteer-portal.js** and **volunteer-id-card.js** together to Vercel after the database and Apps Script updates. If the site uses a different production domain, set VOLUNTEER_PORTAL_URL in Apps Script to the deployed portal URL before publishing.
4. Test with a volunteer mailbox controlled by the Trust. Submit the existing registration form with a photo, approve it in Admin → Volunteer Data, open the password setup email and sign in. Confirm another volunteer cannot see this volunteer's records or Drive files. In Volunteer Portal Management, publish a shared event and notification, record attendance and service hours, issue a PDF, and approve a mobile or photo change.
5. Existing registrations retain their volunteer IDs and need Admin approval to use the new portal. Admin can resend a setup link or disable portal access from the volunteer row.

## Admin delete and linked files

Redeploy the Drive upload Apps Script, then publish the updated admin page and Legal Compliance script. The Delete action removes the database record and moves identified Trust-owned Drive attachments to Trash. Financial document Archive still keeps the record and files for later restoration. Existing Finance audit history remains available. Reviews have no Drive attachments. Beneficiary records continue using their existing database and Drive delete flow. Legacy files that have no reliable record link may need manual review. If the Admin screen reports a Supabase Storage cleanup error, use the indicated object path to review the file.

## Campaign and Fundraising Management

Apply the final Campaign and fundraising management SQL transaction in Supabase, then deploy admin.html and index.html together. The seed creates the three reference campaigns with their titles, descriptions and targets. Raised amounts come from published donations tagged with a campaign. Donations continue through the existing Donation Report approval workflow.

## Volunteer requests, tasks and QR attendance

Apply the final **Volunteer support requests, assigned tasks and QR attendance** SQL transaction after the campaign transaction. Deploy admin.html, index.html, volunteer-portal.html, volunteer-portal.js and the existing volunteer-id-card.js together. Campaign management now includes editing, volunteer support reviews, task assignment and event QR codes. Volunteers use their own sign-in to submit requests, record completion and check in or out. A phone camera can open the QR link. The same event code can also be entered manually.

## QR event windows and automatic close

Apply the final **Scheduled QR attendance windows and exact event-close checkout** transaction. It configures a Supabase Cron job every minute. The database stores the event close timestamp as the checkout time, even if the job runs later. The QR history derives the effective close time and hours immediately when the window ends. Deploy index.html, admin.html, volunteer-portal.html and volunteer-portal.js together. Test camera scanning on HTTPS with permission granted. If camera permission or QR decoding is unavailable, use the manual event code.

## Donor Portal activation and certificate downloads

1. Apply the Donor Portal SQL beginning with `trust_donor_accounts` through the end of `supabase-all-in-one.sql`. This updates the profile and document RPCs and adds the service-role activation RPC.
2. Update the active Drive upload project with `google-drive-upload.gs` and deploy a new version of the existing web app at the same URL. The deployment owner needs read access to the existing 80G certificate files and permission to create the Appreciation Certificates folder in their Drive root.
3. Deploy the updated HTML, CSS, browser JavaScript, and `api/donor-auth.js` to Vercel. Keep the Donor Portal redirect URL allowed in Supabase Auth. The activation email uses that verified return link before password setup.
4. Verify one approved donation through the appreciation email, activation and confirmation email, and repeat 80G PDF download. Verify password recovery on an already active donor account.

### Donor PDF download troubleshooting

The Donor Portal uses the same Drive upload web app URL as Admin. Deploy the current Certificate Creation Folder project code from google-drive-upload.gs or Sarvahit-Combined-Apps-Script-Projects.json to that existing web app URL. The PDF buttons require the donor_portal_document handler in that deployed version. Verify all three PDFs with an authorized donor account after redeploying the Apps Script and website.
