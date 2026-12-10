# Creating repository

## create a new repository

echo "# saucelab-demo-hw" >> README.md  
git init  
git add README.md  
git commit -m "first commit"  
git branch -M main  
git remote add origin "your-url"  
git push -u origin main

## push an existing repository

git remote add origin "your-url"  
git branch -M main  
git push -u origin main

# Playwright

Reference: <https://playwright.dev/docs/intro>

## Install playwright

- npm init playwright@latest

## Run test in playwright

- all: npx playwright test
- options: --headed, --project=chromium
- one file: npx playwright test tests/example.spec.ts
- in ui mode: npx playwright test --ui or npx playwright test tests/example.spec.ts --iu
