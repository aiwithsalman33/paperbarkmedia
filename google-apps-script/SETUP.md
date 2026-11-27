# Connect the forms to Google Sheets

Takes about 10 minutes. Use the Google account that should own the Sheet.

1. **Create the Sheet.** Open <https://sheets.new> and name it, for example, *Paper Bark Media forms*. You do not need to add tabs or headings: the script creates *Contact Leads*, *Artist Submissions* and *Newsletter* when the first entry arrives.

   What reaches the Sheet: every contact message, track submission and newsletter sign-up, with every field, plus a **Status** and **Notes** column. When someone marks an entry Read or Replied, or adds notes in **Admin > Inbox**, the same row updates. Deleting an entry on the website keeps its row in the Sheet, marked *Deleted from website*.
2. **Open the script editor.** In the Sheet choose **Extensions > Apps Script**.
3. **Paste the code.** Delete what is there, paste everything from `Code.gs`, and press **Save**.
4. **Get the secret.** Copy the `GOOGLE_SHEET_SECRET` value from your settings file (`.env.production`). It was made for you. No file? Run `openssl rand -hex 32` and use the result in both places.
5. **Store the secret in Google.** In Apps Script open **Project Settings** (the gear), scroll to **Script properties**, choose **Add script property**, and enter:
   - Property: `SHEET_SECRET`
   - Value: the secret from step 4
6. **Deploy.** Choose **Deploy > New deployment**, press the gear, choose **Web app**, then set:
   - Execute as: **Me**
   - Who has access: **Anyone**
   
   Press **Deploy** and allow access. If Google warns that the app is not verified, choose **Advanced**, then continue: it is your own script.
7. **Copy the Web app URL.** It ends in `/exec`. Open it in a browser: you should see `"ok":true`.
8. **Give the site the two values.** With Dokploy: your service > **Environment**, set `GOOGLE_SHEET_WEBHOOK_URL` to the Web app URL and `GOOGLE_SHEET_SECRET` to the secret from step 4, then **Save** and **Deploy**. Without Dokploy: put the same two lines in `.env` on the server.
9. **Restart the site:** Dokploy does this when you press Deploy. Otherwise run `docker compose up -d`
10. **Test.** Send a message from the Contact page. It should appear in the Sheet within a few seconds, and in **Admin > Inbox** marked *In Google Sheet*.

"Anyone" means anyone can reach the link, but the script ignores every request that does not carry your secret.

## If entries do not arrive

Entries are always saved in the website's own database first, so nothing is lost. The site retries every 10 minutes. You can also open **Admin > Inbox** and press **Re-sync to Google Sheet**. Opening an entry shows the exact problem:

| Message | What to do |
|---|---|
| `Wrong secret.` | The two secrets differ. Check for extra spaces, then restart the site. |
| `SHEET_SECRET is not set` | Repeat step 5. |
| `a page instead of data` | Access is not **Anyone**, or the URL is not the one ending in `/exec`. |
| `GOOGLE_SHEET_WEBHOOK_URL is not set` | Repeat steps 8 and 9. |

## Changing the code later

After editing, use **Deploy > Manage deployments > Edit > Version: New version**. This keeps the same URL. A *New deployment* would create a different one.
