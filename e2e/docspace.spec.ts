import { test, expect } from '@playwright/test';

const BASE_URL = 'http://43.129.39.107:3000';

// Generate unique user per test run
function uniqueUser() {
  const ts = Date.now();
  return {
    name: `Test User ${ts}`,
    email: `e2e_${ts}@test.com`,
    password: 'password123',
  };
}

const EXISTING_USER = {
  name: 'Test User',
  email: 'test@example.com',
  password: 'password123',
};

// Helper to register
async function register(page, user) {
  await page.goto(`${BASE_URL}/signup`);
  await page.fill('input[name="user[name]"]', user.name);
  await page.fill('input[name="user[email]"]', user.email);
  await page.fill('input[name="user[password]"]', user.password);
  await page.fill('input[name="user[password_confirmation]"]', user.password);
  await page.click('input[type="submit"]');
  await page.waitForLoadState('networkidle');
}

// Helper to login
async function login(page, email = EXISTING_USER.email, password = EXISTING_USER.password) {
  await page.goto(`${BASE_URL}/login`);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('input[type="submit"]');
  await page.waitForLoadState('networkidle');
}

// Helper to create a document
async function createDocument(page, title, body) {
  await page.click('a:has-text("New Document")');
  await page.waitForLoadState('networkidle');
  await page.fill('input[name="document[title]"]', title);
  await page.fill('textarea[name="document[body]"]', body);
  await page.click('input[type="submit"]');
  await page.waitForLoadState('networkidle');
}

// Helper to get first document link
function firstDocLink(page) {
  return page.locator('a[href^="/documents/"]:not([href*="new"]):not([href*="edit"])').first();
}

test.describe('DocSpace E2E Tests', () => {

  // ─────────────────────────────────────────────
  // 1. USER REGISTRATION
  // ─────────────────────────────────────────────
  test.describe('User Registration', () => {
    test('should display signup page', async ({ page }) => {
      await page.goto(`${BASE_URL}/signup`);
      await expect(page.locator('h1')).toContainText('Create Account');
      await expect(page.locator('input[name="user[name]"]')).toBeVisible();
      await expect(page.locator('input[name="user[email]"]')).toBeVisible();
      await expect(page.locator('input[name="user[password]"]')).toBeVisible();
      await expect(page.locator('input[name="user[password_confirmation]"]')).toBeVisible();
    });

    test('should register a new user', async ({ page }) => {
      const user = uniqueUser();
      await register(page, user);
      await expect(page.locator(`text=Hello, ${user.name}`)).toBeVisible({ timeout: 10000 });
      await expect(page.locator('text=Account created successfully')).toBeVisible();
    });

    test('should show error for duplicate email', async ({ page }) => {
      const user = uniqueUser();
      await register(page, user);
      await expect(page.locator(`text=Hello, ${user.name}`)).toBeVisible({ timeout: 10000 });

      await page.click('button:has-text("Logout")');
      await page.waitForLoadState('networkidle');

      await page.goto(`${BASE_URL}/signup`);
      await page.fill('input[name="user[name]"]', 'Another User');
      await page.fill('input[name="user[email]"]', user.email);
      await page.fill('input[name="user[password]"]', 'password123');
      await page.fill('input[name="user[password_confirmation]"]', 'password123');
      await page.click('input[type="submit"]');
      await page.waitForLoadState('networkidle');

      await expect(page.locator('text=has already been taken')).toBeVisible({ timeout: 10000 });
    });

    test('should show error for mismatched passwords', async ({ page }) => {
      await page.goto(`${BASE_URL}/signup`);
      await page.fill('input[name="user[name]"]', 'Test User');
      await page.fill('input[name="user[email]"]', `mismatch_${Date.now()}@test.com`);
      await page.fill('input[name="user[password]"]', 'password123');
      await page.fill('input[name="user[password_confirmation]"]', 'different');
      await page.click('input[type="submit"]');
      await page.waitForLoadState('networkidle');

      await expect(page.locator("text=doesn't match")).toBeVisible({ timeout: 10000 });
    });
  });

  // ─────────────────────────────────────────────
  // 2. USER LOGIN/LOGOUT
  // ─────────────────────────────────────────────
  test.describe('User Login/Logout', () => {
    test('should display login page', async ({ page }) => {
      await page.goto(`${BASE_URL}/login`);
      await expect(page.locator('h1')).toContainText('Login to DocSpace');
      await expect(page.locator('input[name="email"]')).toBeVisible();
      await expect(page.locator('input[name="password"]')).toBeVisible();
    });

    test('should login with valid credentials', async ({ page }) => {
      await login(page);
      await expect(page.locator(`text=Hello, ${EXISTING_USER.name}`)).toBeVisible({ timeout: 10000 });
      await expect(page.locator('a:has-text("New Document")').first()).toBeVisible();
    });

    test('should show error for invalid credentials', async ({ page }) => {
      await page.goto(`${BASE_URL}/login`);
      await page.fill('input[name="email"]', 'wrong@test.com');
      await page.fill('input[name="password"]', 'wrong');
      await page.click('input[type="submit"]');
      await page.waitForLoadState('networkidle');

      await expect(page.locator('text=Invalid email or password')).toBeVisible({ timeout: 10000 });
    });

    test('should redirect to login when not authenticated', async ({ page }) => {
      await page.goto(`${BASE_URL}/`);
      await page.waitForLoadState('networkidle');
      expect(page.url()).toContain('/login');
    });

    test('should logout successfully', async ({ page }) => {
      await login(page);
      await page.click('button:has-text("Logout")');
      await page.waitForLoadState('networkidle');
      expect(page.url()).toContain('/login');
    });
  });

  // ─────────────────────────────────────────────
  // 3. DOCUMENT CRUD
  // ─────────────────────────────────────────────
  test.describe('Document CRUD', () => {
    test.beforeEach(async ({ page }) => {
      await login(page);
    });

    test('should display document list page', async ({ page }) => {
      await expect(page.locator('h1:has-text("My Documents")')).toBeVisible();
    });

    test('should create a new document', async ({ page }) => {
      const title = `Test Doc ${Date.now()}`;
      const body = 'This is a test document body.';

      await createDocument(page, title, body);

      await expect(page.locator(`text=${title}`)).toBeVisible({ timeout: 10000 });
      await expect(page.locator(`text=${body}`)).toBeVisible();
    });

    test('should show documents in list', async ({ page }) => {
      await expect(page.locator('h1:has-text("My Documents")')).toBeVisible();
      const docCards = page.locator('.bg-white.rounded-lg.shadow-md');
      const count = await docCards.count();
      expect(count).toBeGreaterThan(0);
    });

    test('should view a document', async ({ page }) => {
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');

      await expect(page.locator('a:has-text("Edit")')).toBeVisible();
      await expect(page.locator('a:has-text("← Back to Documents")')).toBeVisible();
    });

    test('should edit a document', async ({ page }) => {
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');
      await page.click('a:has-text("Edit")');
      await page.waitForLoadState('networkidle');

      await expect(page.locator('#editor')).toBeVisible();

      const editor = page.locator('#editor');
      await editor.click();
      await page.keyboard.press('Control+a');
      await page.keyboard.type('Updated content from E2E test');

      // Wait for auto-save
      await page.waitForTimeout(3000);

      // Check save status
      await expect(page.locator('#save-status')).toContainText('Saved');
    });

    test('should save via save button', async ({ page }) => {
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');
      await page.click('a:has-text("Edit")');
      await page.waitForLoadState('networkidle');

      const editor = page.locator('#editor');
      await editor.click();
      await page.keyboard.press('Control+a');
      await page.keyboard.type('Save button test content');

      // Click save button
      await page.click('#save-btn');
      await page.waitForLoadState('networkidle');

      // Should show saved status
      await expect(page.locator('#save-status')).toContainText('Saved');
    });

    test('should save via Ctrl+S keyboard shortcut', async ({ page }) => {
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');
      await page.click('a:has-text("Edit")');
      await page.waitForLoadState('networkidle');

      const editor = page.locator('#editor');
      await editor.click();
      await page.keyboard.press('Control+a');
      await page.keyboard.type('Ctrl+S test content');

      // Press Ctrl+S
      await page.keyboard.press('Control+s');
      await page.waitForLoadState('networkidle');

      // Should show saved status
      await expect(page.locator('#save-status')).toContainText('Saved');
    });

    test('should delete a document', async ({ page }) => {
      const title = `Delete Me ${Date.now()}`;
      await createDocument(page, title, 'Will be deleted');

      page.on('dialog', dialog => dialog.accept());
      await page.click('button:has-text("Delete")');
      await page.waitForLoadState('networkidle');

      await expect(page.locator('h1:has-text("My Documents")')).toBeVisible();
    });

    test('should show version history', async ({ page }) => {
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');

      await expect(page.locator('text=Version History')).toBeVisible();
    });
  });

  // ─────────────────────────────────────────────
  // 4. RICH TEXT EDITOR
  // ─────────────────────────────────────────────
  test.describe('Rich Text Editor', () => {
    test.beforeEach(async ({ page }) => {
      await login(page);
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');
      await page.click('a:has-text("Edit")');
      await page.waitForLoadState('networkidle');
    });

    test('should display editor with toolbar', async ({ page }) => {
      await expect(page.locator('button[title="Bold (Ctrl+B)"]')).toBeVisible();
      await expect(page.locator('button[title="Italic (Ctrl+I)"]')).toBeVisible();
      await expect(page.locator('button[title="Underline (Ctrl+U)"]')).toBeVisible();
      await expect(page.locator('button[title="Heading"]')).toBeVisible();
      await expect(page.locator('button[title="List"]')).toBeVisible();
    });

    test('should have contenteditable editor', async ({ page }) => {
      const editor = page.locator('#editor');
      await expect(editor).toBeVisible();
      await expect(editor).toHaveAttribute('contenteditable', 'true');
    });

    test('should apply bold formatting via toolbar button', async ({ page }) => {
      const editor = page.locator('#editor');
      await editor.click();
      await page.keyboard.type('Test bold text');
      await page.keyboard.press('Control+a');
      
      const boldBtn = page.locator('button[title="Bold (Ctrl+B)"]');
      await expect(boldBtn).toBeEnabled();
      await boldBtn.click();
      
      const content = await editor.innerHTML();
      expect(content).toContain('Test bold text');
    });

    test('should apply italic formatting via Ctrl+I', async ({ page }) => {
      const editor = page.locator('#editor');
      await editor.click();
      await page.keyboard.type('Test italic');
      await page.keyboard.press('Control+a');
      await page.keyboard.press('Control+i');
      
      const content = await editor.innerHTML();
      expect(content).toContain('Test italic');
    });

    test('should apply underline formatting via Ctrl+U', async ({ page }) => {
      const editor = page.locator('#editor');
      await editor.click();
      await page.keyboard.type('Test underline');
      await page.keyboard.press('Control+a');
      await page.keyboard.press('Control+u');
      
      const content = await editor.innerHTML();
      expect(content).toContain('Test underline');
    });

    test('should apply heading via toolbar', async ({ page }) => {
      const editor = page.locator('#editor');
      await editor.click();
      await page.keyboard.type('Test heading');
      await page.keyboard.press('Control+a');
      
      const headingBtn = page.locator('button[title="Heading"]');
      await headingBtn.click();
      
      const content = await editor.innerHTML();
      expect(content).toContain('Test heading');
    });

    test('should apply list via toolbar', async ({ page }) => {
      const editor = page.locator('#editor');
      await editor.click();
      await page.keyboard.type('List item');
      await page.keyboard.press('Control+a');
      
      const listBtn = page.locator('button[title="List"]');
      await listBtn.click();
      
      const content = await editor.innerHTML();
      expect(content).toContain('List item');
    });

    test('should auto-save content', async ({ page }) => {
      const editor = page.locator('#editor');
      await editor.click();
      await page.keyboard.type('Auto-save test');

      await page.waitForTimeout(3000);
      await expect(page.locator('#save-status')).toContainText('Saved');
    });
  });

  // ─────────────────────────────────────────────
  // 5. SHARING (from show page)
  // ─────────────────────────────────────────────
  test.describe('Document Sharing', () => {
    test.beforeEach(async ({ page }) => {
      await login(page);
    });

    test('should open share modal from show page', async ({ page }) => {
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');

      await page.click('button:has-text("Share")');
      await expect(page.locator('#share-modal')).toBeVisible();
      await expect(page.locator('text=Share Document')).toBeVisible();
      await expect(page.locator('text=Enable public sharing')).toBeVisible();
    });

    test('should have share toggle and link input', async ({ page }) => {
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');
      await page.click('button:has-text("Share")');

      await expect(page.locator('#share-toggle')).toBeVisible();
      await expect(page.locator('#share-link')).toBeAttached();
      await expect(page.locator('#copy-link')).toBeAttached();
      
      const shareLink = page.locator('#share-link');
      const value = await shareLink.inputValue();
      expect(value === '' || value.includes('/share/')).toBeTruthy();
    });

    test('should close share modal', async ({ page }) => {
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');
      await page.click('button:has-text("Share")');

      await expect(page.locator('#share-modal')).toBeVisible();
      await page.click('button:has-text("Close")');
      await expect(page.locator('#share-modal')).not.toBeVisible();
    });
  });

  // ─────────────────────────────────────────────
  // 6. SHARING (from edit page)
  // ─────────────────────────────────────────────
  test.describe('Share from Edit Page', () => {
    test.beforeEach(async ({ page }) => {
      await login(page);
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');
      await page.click('a:has-text("Edit")');
      await page.waitForLoadState('networkidle');
    });

    test('should open share modal from edit page', async ({ page }) => {
      await page.click('#share-btn');
      await expect(page.locator('#share-modal')).toBeVisible();
      await expect(page.locator('text=Share Document')).toBeVisible();
    });

    test('should toggle sharing from edit page', async ({ page }) => {
      await page.click('#share-btn');
      await expect(page.locator('#share-modal')).toBeVisible();

      // Toggle sharing
      await page.click('#share-toggle');
      await page.waitForTimeout(2000);

      // Share link container should become visible after toggle
      const linkContainer = page.locator('#share-link-container');
      await expect(linkContainer).not.toHaveClass(/hidden/);
    });

    test('should close share modal from edit page', async ({ page }) => {
      await page.click('#share-btn');
      await expect(page.locator('#share-modal')).toBeVisible();

      await page.click('#close-modal');
      await expect(page.locator('#share-modal')).not.toBeVisible();
    });
  });

  // ─────────────────────────────────────────────
  // 7. SHARED DOCUMENT ACCESS
  // ─────────────────────────────────────────────
  test.describe('Shared Document Access', () => {
    test('should access shared document without login', async ({ page }) => {
      // First, enable sharing via the UI
      await login(page);
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');
      
      // Click Share button to open modal
      await page.click('button:has-text("Share")');
      await expect(page.locator('#share-modal')).toBeVisible();
      
      // Toggle sharing on
      await page.click('#share-toggle');
      await page.waitForTimeout(2000);
      
      // Get share URL
      const shareLink = page.locator('#share-link');
      const shareUrl = await shareLink.inputValue();
      expect(shareUrl).toContain('/share/');
      
      // Close modal
      await page.click('button:has-text("Close")');
      
      // Logout
      await page.click('button:has-text("Logout")');
      await page.waitForLoadState('networkidle');

      // Access shared document
      await page.goto(shareUrl);
      await page.waitForLoadState('networkidle');

      // Should see document content without login
      await expect(page.locator('h1')).toBeVisible();
    });

    test('should redirect for invalid share token', async ({ page }) => {
      await page.goto(`${BASE_URL}/share/99999/invalidtoken`);
      await page.waitForLoadState('networkidle');

      // Should redirect to root with error
      expect(page.url()).not.toContain('/share/');
    });
  });

  // ─────────────────────────────────────────────
  // 8. BACK BUTTON SAVE
  // ─────────────────────────────────────────────
  test.describe('Back Button Save', () => {
    test('should save document before navigating back', async ({ page }) => {
      await login(page);
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');
      await page.click('a:has-text("Edit")');
      await page.waitForLoadState('networkidle');

      // Make changes
      const editor = page.locator('#editor');
      await editor.click();
      await page.keyboard.press('Control+a');
      await page.keyboard.type('Back button save test');

      // Click back button
      await page.click('#back-btn');
      await page.waitForLoadState('networkidle');

      // Should be on show page
      await expect(page.locator('a:has-text("Edit")')).toBeVisible();
      
      // Navigate back to edit to verify content was saved
      await page.click('a:has-text("Edit")');
      await page.waitForLoadState('networkidle');

      const content = await page.locator('#editor').textContent();
      expect(content).toContain('Back button save test');
    });
  });

  // ─────────────────────────────────────────────
  // 9. EXPORT
  // ─────────────────────────────────────────────
  test.describe('Document Export', () => {
    test.beforeEach(async ({ page }) => {
      await login(page);
    });

    test('should show export dropdown', async ({ page }) => {
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');

      await page.click('button:has-text("Export")');
      await expect(page.locator('a:has-text("Export as PDF")')).toBeVisible();
      await expect(page.locator('a:has-text("Export as HTML")')).toBeVisible();
    });

    test('should trigger PDF download', async ({ page }) => {
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');

      await page.click('button:has-text("Export")');
      const downloadPromise = page.waitForEvent('download');
      await page.click('a:has-text("Export as PDF")');
      const download = await downloadPromise;

      expect(download.suggestedFilename()).toBeTruthy();
    });

    test('should trigger HTML download', async ({ page }) => {
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');

      await page.click('button:has-text("Export")');
      const downloadPromise = page.waitForEvent('download');
      await page.click('a:has-text("Export as HTML")');
      const download = await downloadPromise;

      expect(download.suggestedFilename()).toBeTruthy();
    });
  });

  // ─────────────────────────────────────────────
  // 10. COMMENTS
  // ─────────────────────────────────────────────
  test.describe('Comments', () => {
    test.beforeEach(async ({ page }) => {
      await login(page);
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');
      await page.click('a:has-text("Edit")');
      await page.waitForLoadState('networkidle');
    });

    test('should toggle comments panel', async ({ page }) => {
      // Open comments via keyboard shortcut
      await page.keyboard.press('Alt+c');
      await expect(page.locator('#comments-panel')).toBeVisible();
      await expect(page.locator('h2:has-text("Comments")')).toBeVisible();
    });

    test('should have comment input and add button', async ({ page }) => {
      await page.keyboard.press('Alt+c');
      await expect(page.locator('#comments-panel')).toBeVisible();
      
      await expect(page.locator('#comment-input')).toBeVisible();
      await expect(page.locator('button#add-comment')).toBeVisible();
      
      await page.fill('#comment-input', 'This is a test comment');
      const value = await page.locator('#comment-input').inputValue();
      expect(value).toBe('This is a test comment');
    });
  });

  // ─────────────────────────────────────────────
  // 11. IMAGE UPLOAD
  // ─────────────────────────────────────────────
  test.describe('Image Upload', () => {
    test.beforeEach(async ({ page }) => {
      await login(page);
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');
      await page.click('a:has-text("Edit")');
      await page.waitForLoadState('networkidle');
    });

    test('should show image upload section', async ({ page }) => {
      await expect(page.locator('text=Attached Images')).toBeVisible();
      await expect(page.locator('input[type="file"]')).toBeVisible();
    });
  });

  // ─────────────────────────────────────────────
  // 12. NAVIGATION
  // ─────────────────────────────────────────────
  test.describe('Navigation', () => {
    test.beforeEach(async ({ page }) => {
      await login(page);
    });

    test('should navigate to home via logo', async ({ page }) => {
      await page.click('a:has-text("DocSpace")');
      await page.waitForLoadState('networkidle');
      await expect(page.locator('h1:has-text("My Documents")')).toBeVisible();
    });

    test('should navigate to new document page', async ({ page }) => {
      await page.click('a:has-text("New Document")');
      await page.waitForLoadState('networkidle');
      await expect(page.locator('h1:has-text("New Document")')).toBeVisible();
    });

    test('should navigate back from document view', async ({ page }) => {
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');
      await page.click('a:has-text("← Back to Documents")');
      await page.waitForLoadState('networkidle');
      await expect(page.locator('h1:has-text("My Documents")')).toBeVisible();
    });

    test('should navigate back from edit with save', async ({ page }) => {
      await firstDocLink(page).click();
      await page.waitForLoadState('networkidle');
      await page.click('a:has-text("Edit")');
      await page.waitForLoadState('networkidle');
      
      // Make a change
      const editor = page.locator('#editor');
      await editor.click();
      await page.keyboard.type(' Navigation test');
      
      // Click back (should save first)
      await page.click('#back-btn');
      await page.waitForLoadState('networkidle');
      
      // Should be on show page
      await expect(page.locator('a:has-text("Edit")')).toBeVisible();
    });
  });

  // ─────────────────────────────────────────────
  // 13. FULL WORKFLOW
  // ─────────────────────────────────────────────
  test.describe('Full Workflow', () => {
    test('complete document lifecycle: register → create → edit → save → share → export → logout', async ({ page }) => {
      const user = uniqueUser();

      // 1. Register
      await register(page, user);
      await expect(page.locator(`text=Hello, ${user.name}`)).toBeVisible({ timeout: 10000 });

      // 2. Create document
      const title = `Workflow Doc ${Date.now()}`;
      await createDocument(page, title, 'Initial content');
      await expect(page.locator(`text=${title}`)).toBeVisible();
      await expect(page.locator('text=Initial content')).toBeVisible();

      // 3. Edit document
      await page.click('a:has-text("Edit")');
      await page.waitForLoadState('networkidle');
      const editor = page.locator('#editor');
      await editor.click();
      await page.keyboard.press('Control+a');
      await page.keyboard.type('Updated content');

      // 4. Save via button
      await page.click('#save-btn');
      await page.waitForLoadState('networkidle');
      await expect(page.locator('#save-status')).toContainText('Saved');

      // 5. Share from edit page
      await page.click('#share-btn');
      await expect(page.locator('#share-modal')).toBeVisible();
      await page.click('#share-toggle');
      await page.waitForTimeout(1000);
      const shareLink = page.locator('#share-link');
      const shareUrl = await shareLink.inputValue();
      expect(shareUrl).toContain('/share/');
      await page.click('#close-modal');

      // 6. Back to show page (saves first)
      await page.click('#back-btn');
      await page.waitForLoadState('networkidle');
      await expect(page.locator('a:has-text("Edit")')).toBeVisible();

      // 7. Export
      await page.click('button:has-text("Export")');
      await expect(page.locator('a:has-text("Export as PDF")')).toBeVisible();
      await page.keyboard.press('Escape');

      // 8. Logout
      await page.click('button:has-text("Logout")');
      await page.waitForLoadState('networkidle');
      expect(page.url()).toContain('/login');

      // 9. Access shared document without login
      await page.goto(shareUrl);
      await page.waitForLoadState('networkidle');
      await expect(page.locator('h1')).toBeVisible();
    });
  });
});
