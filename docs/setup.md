# Installation guide

## Local demo
Use Node.js 22 and npm. From the repository root run npm ci, then npm run dev. Open http://localhost:3000 in Chrome and select Explore demo. No keys are required for the demo. Sample records and new demo attempts stay on the current device. Use a fresh browser profile to start over.

## Cloud configuration
1. Create a Supabase project and enable email/password auth. Set the site URL to the app origin and allow the local development origin for testing.
2. Apply the four SQL files in supabase/migrations in numerical order using the SQL editor. Use a fresh database. The migrations create student-owned histories, private duel rooms and an atomic race function and desktop summary storage.
3. Copy .env.example to .env.local. Supply NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY from the project connection settings. Use a publishable or anon client key. Keep service-role credentials out of the application.
4. Supply GROQ_API_KEY on the server. Optionally specify GROQ_MODEL for a compatible JSON chat model. Restart the app after changes.
5. Sign up, confirm email if enabled, run a challenge, finish and reload. Confirm the attempt is present for that account only. Test a duel using a second browser profile.

## Vercel
Import the GitHub repository with the Next.js preset, root directory and Node 22. Add the same environment variables for the intended environments. Redeploy after any public variable changes. Update the Supabase auth URL to match the deployment. Test the terminal by opening the deployment directly, outside an embedded preview.

## Runtime dependencies
Monaco assets, Pyodide and the TypeScript transpiler require network access. For C, C++ and Java, the default Judge0 CE endpoint is best effort. A compatible endpoint can be configured via NEXT_PUBLIC_JUDGE0_URL. Source is sent after confirmation. The project terminal runs a WebContainer browser shell, not a host operating-system shell. From a framework starter, open Terminal and run npm install followed by npm run dev. Use a supported desktop browser with cross-origin isolation.

## Verification
Run npm test, npm run check and npm run build. Run npm start after building. Docker users can build with docker build -t synapse . and run docker run --rm -p 3000:3000 synapse for the demo. Provide public build arguments for cloud features and inject the private Groq key only at runtime.

## GitHub Actions builds

Open [Verify](https://github.com/Reniyas717/SYNAPSE/actions/workflows/verify.yml) and select a successful run. Pushes and pull requests start builds automatically. Use **Run workflow** to build a branch manually. Sign in to GitHub to download the artifacts within 14 days.

- Extract the entire **synapse-studio-windows-x64** archive and open **Synapse Studio.exe** inside the versioned folder. The portable preview is unsigned.
- Extract **synapse-lab-linux-x64** and run `docker load -i synapse-lab.tar`. Copy the image name and tag printed by Docker into `docker run --rm -p 3000:3000 synapse-lab:<commit-sha>`, replacing the example image reference. Open [localhost:3000](http://localhost:3000). The default image runs the account-free demo without cloud credentials.
- The **lab-screens** and **studio-screens** artifacts contain test screenshots for seven days.
