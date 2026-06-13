# DocSpace - Collaborative Document Editor

A real-time collaborative document editor built with Ruby on Rails, featuring rich text editing, document sharing, version history, and more.

![Ruby](https://img.shields.io/badge/Ruby-3.2-CC342D?style=flat-square&logo=ruby&logoColor=white)
![Rails](https://img.shields.io/badge/Rails-8.1-CC0000?style=flat-square&logo=rubyonrails&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-3-003B57?style=flat-square&logo=sqlite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)

## ✨ Features

### 📝 Rich Text Editor
- ContentEditable-based WYSIWYG editor
- Formatting toolbar: Bold, Italic, Underline, Heading, List
- Keyboard shortcuts: `Ctrl+B` (bold), `Ctrl+I` (italic), `Ctrl+U` (underline)
- Auto-save with 2-second debounce
- Manual save via button or `Ctrl+S`

### 🔗 Document Sharing
- Public link sharing with unique tokens
- Toggle sharing on/off per document
- Shareable URLs: `/share/:id/:token`
- Access shared documents without login

### 📜 Version History
- Automatic version tracking on every save
- Version history display with user attribution
- Timestamp-based version ordering

### 💾 Export
- Export as HTML (downloadable file)
- Export as PDF-ready HTML

### 💬 Comments
- Inline comment system
- Text selection-based commenting
- Comment panel toggle (`Alt+C`)

### 🖼️ Image Upload
- Multiple image upload support
- ActiveStorage-based file management
- Image preview in editor

### 🔐 Authentication
- User registration with validation
- Secure password hashing (bcrypt)
- Session-based authentication
- Login/logout functionality

## 🚀 Quick Start

### Prerequisites

- Ruby 3.2+
- SQLite3
- Node.js (for Playwright tests)

### Installation

```bash
# Clone the repository
git clone https://github.com/syawqy/docspace.git
cd docspace

# Install dependencies
bundle install

# Setup database
bin/rails db:create
bin/rails db:migrate
bin/rails db:seed

# Start the server
bin/rails server -b 0.0.0.0 -p 3000
```

Visit `http://localhost:3000` in your browser.

### Default Test Account

- **Email:** test@example.com
- **Password:** password123

## 🧪 Testing

### E2E Tests (Playwright)

```bash
# Install Playwright
npm install
npx playwright install chromium

# Run all tests
npx playwright test

# Run tests with UI
npx playwright test --ui

# Run specific test file
npx playwright test e2e/docspace.spec.ts
```

### Test Coverage

The E2E test suite covers **46 tests** across 13 categories:

| Category | Tests | Description |
|----------|-------|-------------|
| User Registration | 4 | Signup, duplicate email, password mismatch |
| User Login/Logout | 5 | Login, invalid credentials, redirect, logout |
| Document CRUD | 8 | Create, read, update, delete, version history |
| Rich Text Editor | 8 | Toolbar, formatting, keyboard shortcuts, auto-save |
| Document Sharing | 3 | Share modal, toggle, close |
| Share from Edit Page | 3 | Open modal, toggle sharing, close |
| Shared Document Access | 2 | Public access, invalid token |
| Back Button Save | 1 | Save before navigate |
| Document Export | 3 | Export dropdown, PDF, HTML |
| Comments | 2 | Toggle panel, input |
| Image Upload | 1 | Upload section |
| Navigation | 4 | Logo, new doc, back buttons |
| Full Workflow | 1 | Complete lifecycle test |

## 📁 Project Structure

```
docspace/
├── app/
│   ├── controllers/
│   │   ├── documents_controller.rb  # Document CRUD + sharing
│   │   ├── sessions_controller.rb   # Authentication
│   │   └── users_controller.rb      # User registration
│   ├── models/
│   │   ├── document.rb              # Document model + callbacks
│   │   ├── document_version.rb      # Version tracking
│   │   └── user.rb                  # User model
│   ├── views/
│   │   ├── documents/
│   │   │   ├── edit.html.erb        # Rich text editor
│   │   │   ├── index.html.erb       # Document list
│   │   │   ├── new.html.erb         # New document form
│   │   │   └── show.html.erb        # Document view + sharing
│   │   └── layouts/
│   │       └── application.html.erb # Main layout
│   └── javascript/
│       └── controllers/
│           └── editor_controller.js # Stimulus controller
├── config/
│   ├── routes.rb                    # Route definitions
│   └── importmap.rb                 # JavaScript imports
├── db/
│   ├── migrate/                     # Database migrations
│   └── schema.rb                    # Database schema
├── e2e/
│   └── docspace.spec.ts             # Playwright E2E tests
└── test/
    └── fixtures/                    # Test data
```

## 🛠️ Key Implementation Details

### Save Mechanism

The editor uses a dual-save approach:

1. **Auto-save**: Debounced 2-second timer after content changes
2. **Manual save**: Save button click or `Ctrl+S` keyboard shortcut

Both methods send a `PATCH` request to `/documents/:id` with JSON body:

```javascript
fetch(`/documents/${documentId}`, {
  method: "PATCH",
  headers: {
    "Content-Type": "application/json",
    "Accept": "application/json",
    "X-CSRF-Token": csrfToken
  },
  body: JSON.stringify({
    document: {
      title: documentTitle.value,
      body: editor.innerHTML
    }
  })
})
```

### Share Toggle

The share toggle uses AJAX to call `POST /documents/:id/toggle_share`:

```javascript
fetch(`/documents/${documentId}/toggle_share`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Accept": "application/json",
    "X-CSRF-Token": csrfToken
  }
})
.then(response => response.json())
.then(data => {
  if (data.share_enabled) {
    shareLinkContainer.classList.remove("hidden");
    shareLink.value = data.share_url;
  }
});
```

### Back Button Save

The back button saves before navigating:

```javascript
backBtn.addEventListener("click", async function(e) {
  e.preventDefault();
  if (isDirty) {
    await saveDocument();
  }
  window.location.href = backUrl;
});
```

## 📊 Database Schema

### Documents
| Column | Type | Description |
|--------|------|-------------|
| id | integer | Primary key |
| title | string | Document title |
| body | text | Document content (HTML) |
| user_id | integer | Owner reference |
| share_token | string | Unique share token |
| share_enabled | boolean | Sharing status |
| last_edited_by | string | Last editor name |
| created_at | datetime | Creation timestamp |
| updated_at | datetime | Last update timestamp |

### Document Versions
| Column | Type | Description |
|--------|------|-------------|
| id | integer | Primary key |
| document_id | integer | Document reference |
| user_id | integer | Editor reference |
| body | text | Version content |
| created_at | datetime | Version timestamp |

### Users
| Column | Type | Description |
|--------|------|-------------|
| id | integer | Primary key |
| name | string | Display name |
| email | string | Login email (unique) |
| password_digest | string | Bcrypt hash |
| created_at | datetime | Registration timestamp |

## 🔒 Security Features

- CSRF protection on all forms
- Password hashing with bcrypt
- Session-based authentication
- SQL injection prevention (ActiveRecord)
- XSS prevention (HTML escaping)

## 🚧 Known Limitations

- No real-time collaboration (WebSocket/ActionCable not fully implemented)
- No file versioning for images
- No granular permissions (view/edit/share)
- No email notifications
- No search functionality

## 📝 License

MIT License

## 👤 Author

**Syauqi Fuadi**
- GitHub: [@syawqy](https://github.com/syawqy)

## 🙏 Acknowledgments

- [Ruby on Rails](https://rubyonrails.org/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Playwright](https://playwright.dev/)
- [Hotwire/Stimulus](https://hotwired.dev/)
