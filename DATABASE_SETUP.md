# MySQL database setup

The PHP API stores accounts, community posts, reactions, and password-reset
tokens in MySQL. Keep MySQL Server running while using the site. The old
`database.txt` is left untouched as a backup after migration.

## Requirements

- PHP 8.1 or later with `pdo_mysql` enabled
- MySQL Server 8.0 or later
- MySQL Workbench for the one-time schema and account setup
- HTTPS for deployment with real users

## Local setup

1. Connect to your local MySQL Server in Workbench. The server must be running.
   The project uses the `klpc` database and a separate `klpc_app` account; do
   not put the MySQL root password in the website configuration.
2. In Workbench, open `mysql-setup.sql` from the project and execute the whole
   script. It creates the `klpc` database and its tables.
3. In Workbench, open **Users and Privileges**, add a user named `klpc_app` for
   host `localhost`, and set a new password. Under **Schema Privileges**, add
   the `klpc` schema and grant only **SELECT**, **INSERT**, **UPDATE**, and
   **DELETE**. Apply the changes.
4. In a VS Code terminal opened at the project folder, copy the private config:

   ```powershell
   New-Item -ItemType Directory -Force "$env:LOCALAPPDATA\KLPC" | Out-Null
   Copy-Item ".\api\db-config.php.example" "$env:LOCALAPPDATA\KLPC\db-config.php"
   ```

   Open `%LOCALAPPDATA%\KLPC\db-config.php` in VS Code. Set its password to the
   password you chose for `klpc_app`. Keep this private file outside the
   project, and never share or commit it.
5. Stop the PHP server. Press **Ctrl+Shift+P**, choose **Tasks: Run Task**, then
   run **Migrate text database to MySQL**. The migration imports the existing
   users (including password hashes), posts, reactions, and reset-token records
   into empty MySQL tables. It does not delete or change `database.txt`.
   The migration task stops safely if the MySQL tables already contain data.
6. Run **Start PHP server** from **Tasks: Run Task** and open
   `http://127.0.0.1:8000/`. Do not use `file://` or Live Server.

The PHP tasks enable `pdo_mysql` and `fileinfo` for the local server. If you
start PHP manually, use the installed PHP executable with
`-d extension=pdo_mysql -d extension=fileinfo`.

## Password reset email

Password reset email uses Composer/PHPMailer and authenticated SMTP. If not
already done, run `composer install` in the project folder. Copy
`api/config.local.php.example` to `%LOCALAPPDATA%\KLPC\mail-config.php`, then
fill in your Gmail address and Google App Password. Set `from_email` to the
same Gmail address and `app_url` to `http://127.0.0.1:8000`. Never commit or
share this private file. Restart the PHP server after changing configuration.

Reset links are one-use and expire after one hour. Requests are limited to one
per account per minute. A successful reset updates the password hash and
invalidates existing sign-in sessions for that account.

## Data and deployment

The one-time migration requires the old file at
`%LOCALAPPDATA%\KLPC\database.txt` (or at the `KLPC_DATA_FILE` path). It imports
the data into an empty MySQL database and leaves the original file unchanged.
Back up both MySQL and uploaded files regularly.

For deployment, use a dedicated MySQL account with only the permissions the
application needs, store its credentials outside the web root, and serve the
site over HTTPS. Do not use the MySQL `root` account in the web application.
