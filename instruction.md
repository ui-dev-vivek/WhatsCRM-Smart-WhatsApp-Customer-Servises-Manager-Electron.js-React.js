# WhatsApp CRM Desktop App – Project Instructions

## Overview
Build a **desktop application** using **Electron + React + Vite** (client side) and **FastAPI** (server side).

- **Client Side (Electron + React + Vite)**
  - User login & registration (Email & Password via FastAPI).
  - WhatsApp authentication via QR code.
  - Dashboard with:
    - Customer management
    - Message templates
    - Bulk messaging
    - Group management
    - Settings & Analytics
  - Store all user data in **SQLite** and sync with server at intervals.
  - **Anti-Ban Mechanism**:
    - Configurable delays for sending messages.
    - Default delay: **4–8 seconds**.
    - Users can customize delay in settings or while sending bulk messages.

- **Server Side (FastAPI)**
  - Provides **REST APIs** for authentication, customer management, and template management.
  - Syncs user data with the client.
  - Message sending is **done on the client side only**.
  - Message statuses are stored in SQLite and synced to the server.

---

## 1. Client Side (Electron + React + Vite)

### Tech Stack
- Electron (desktop app framework)
- React + Vite (UI)
- Bootstrap + custom CSS (styling)
- Font Awesome (icons)
- whatsapp-web.js (WhatsApp integration)
- SQLite (local storage)

---

### Functional Requirements

#### Authentication
- Login & Register page (Email/Password).
- Forgot password functionality.
- On successful login → Navigate to Dashboard.
- Dashboard shows WhatsApp connection status:
  - **Not Connected** → Show QR code modal.
  - **Connected** → Show status in sidebar.
- Save WhatsApp session locally for persistent login.
- Role-based access (Admin/User).

#### Dashboard
- Show analytical cards (stats, usage summary, quick links).
- Sidebar: Connection status, navigation to features.
- Top navbar: User profile, WhatsApp status, quick settings.
- Offline mode supported → store actions locally, sync when online.

#### 1. Customer Management
- Add, edit, delete customers.
- Import/export customers (CSV, Excel).
- Search by **name, phone, label, or group**.
- Create and manage **labels** and **groups**.
- Quick chat option:
  - Open modal → view last messages, reply, send templates.
- Attach notes for each customer.
- Track last contact date and message history.

#### 2. Message Template Management
- Create, edit, delete message templates.
- Categorize templates (Promotional, Transactional, Informational).
- Support placeholders (e.g., `{{name}}`, `{{order_id}}`).
- Preview template before sending.

#### 3. Bulk Messaging
- Select multiple customers by **label** or **group**.
- Send messages (custom or template).
- Option to **attach images, documents, or media**.
- Apply **delay per message** (default 4–8 seconds, user configurable).
- Typing simulation before sending (anti-ban).
- Show real-time sending progress & status for each customer.
- Pause/resume/cancel bulk sending.

#### 4. Group Management
- Extract group members.
- Export members to CSV.
- Save members as customers (with label/group assignment).
- Send messages to group members.
- Assign extracted members into new labels automatically.

#### 5. Settings
- Theme toggle (default: green minimal theme).
- Notification preferences (desktop alerts, sound, silent mode).
- Profile & subscription management.
- Set custom **message delay** for bulk messaging.
- Sync with server:
  - Auto sync at intervals.
  - **Sync Now** button for manual sync.
- Anti-ban settings and safe messaging practices.
- Logging & error reports.

---

### UI/UX
- Theme: Minimal green (like Web WhatsApp).
- Design: Flat UI, no gradients, subtle shadows.
- Layout:
  - Sidebar navigation (left).
  - Fixed top navbar (height: 50px).
  - Dashboard with cards, charts, and lists.
- Components:
  - Loader/spinner for sending messages.
  - Minimal animations for QR scan & dashboard transitions.
  - Consistent design across all pages.

---

### Electron Integration
- **Main Process**:
  - Manage app lifecycle.
  - Handle WhatsApp session.
  - IPC communication with renderer process.
- **Renderer Process**:
  - React + Vite UI.
- **IPC Tasks**:
  - Send/receive WhatsApp messages.
  - Authentication events.
  - Bulk message requests.
  - Local sync tasks.

---

### WhatsApp Integration
- Use `whatsapp-web.js` for:
  - QR code generation.
  - Session management.
  - Sending messages.
  - Extracting group members.
- Handle events:
  - Connection status updates.
  - Message delivery/read receipts.
  - Errors & retries.

---


### Folder Structure
```
/electron-app
  /src
    /main      --> Electron main process
    /renderer  --> React + Vite
      /components
      /pages
      /services
      /styles
  /public
  package.json
/server (FastAPI)

```

### Extra Notes
- Store user session securely.
- Error handling for WhatsApp connectivity.
- Loader/spinner for sending messages.
- Minimal animation for QR scan and dashboard transitions.

# 2. Server Side (FastAPI)

## Tech Stack
- FastAPI
- Pydantic (Validation)
- SQLAlchemy + SQLite (Database)
- Uvicorn (Server)
- Alembic (Migrations)
- package manager UV

### Responsibilities
- User authentication (login, register, forgot password).
- Manage customer data.
- Manage templates.
- Provide APIs for syncing client SQLite data.
- Handle subscription/plan management.
- Admin dashboard for monitoring users.

### Additional Recommendations
- Add **logging & analytics** (per message, per customer).
- Implement **retry mechanism** for failed messages.
- Data encryption for sensitive information.
- User can loged in one diviec at a time.
- Notifications when subscription is about to expire.
<!-- - Build distributables for **Windows, macOS, Linux**. -->

## API Endpoints

### 🔐 Authentication
POST /auth/register -> Register a new user
POST /auth/login -> Login (returns JWT token)
POST /auth/forgot-password -> Request password reset
POST /auth/reset-password -> Reset password
GET /auth/me -> Get current user details
---
Work with current  Logedin user
### 👥 Customer Management (Authenticated User)
POST /sync/customers/upload
GET /sync/customers/
---

### 📝 Message Templates
POST /sync/templates/upload
GET /sync/templates/

---

### 📦 Bulk Messaging
POST /sync/messages-status/upload
GET /sync/messages-status/

