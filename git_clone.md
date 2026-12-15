Run from the frontend folder:
cd /Users/user-1/Projects/Magnatech/magnatech-frontend

# 1. Protect your local change (or use `git checkout -- package-lock.json` to discard)
git stash push -m "local package-lock" package-lock.json

# 2. Register the other repo as a second remote (any name, e.g. 'upstream')
git remote add upstream <OTHER_REPO_URL>

# 3. Fetch its master
git fetch upstream

# 4. Make sure you're on your master and merge their updated code in
git checkout master
git merge upstream/master        # add --allow-unrelated-histories if git complains about unrelated histories

# 5. Resolve conflicts if any, then commit (merge auto-commits otherwise)

# 6. Push the updated code to YOUR repo
git push origin master

# 7. Re-apply your stashed change if you want to keep it
git stash pop
If you'd rather use pull directly, steps 3–4 become git pull upstream master.
Two things to confirm:
1. What is the other remote's URL? (replace <OTHER_REPO_URL>)
2. Do you want to merge their master with yours, or overwrite your master completely with theirs? (Overwrite would be git fetch upstream && git reset --hard upstream/master && git push origin master --force.)

Frontend
cd /Users/user-1/Projects/Magnatech/magnatech-frontend
git fetch upstream
git checkout master
git merge upstream/master        # or: git pull upstream master
git push origin master
Backend
cd /Users/user-1/Projects/Magnatech/magnatech-backend
git fetch upstream
git checkout master
git merge upstream/master        # or: git pull upstream master
git push origin master
Notes:
- git pull upstream master = fetch + merge in one step, so you can shorten to just that + git push origin master.
- Commit/stash local changes before pulling; resolve any conflicts, then push.
- Only if you ever want to fully overwrite with upstream: git fetch upstream && git reset --hard upstream/master && git push origin master --force.