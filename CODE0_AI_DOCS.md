# FarmEase – Code0 AI Development Documentation

This document records the phased development workflow, architectural decisions, security practices, and verification steps followed while building **FarmEase** with AI assistance.

---

## 1. Phased Development Approach

Instead of generating the entire application in one step, FarmEase was developed incrementally in seven reviewable phases:

1. **Phase 1 – Project Initialization & Baseline Setup**
   - Created `FarmEase/client` (React + Vite) and `FarmEase/server` (Node.js + Express).
   - Added `.gitignore` and `.env.example` templates without hardcoding secrets.
   - Built a minimal landing page and verified `GET /api/health`.

2. **Phase 2 – Database Connection, User Model & Authentication**
   - Added MongoDB connection helper (`server/config/db.js`).
   - Built `User` model (`server/models/User.js`) with `farmer` / `owner` roles and `bcryptjs` password hashing.
   - Implemented `protect` and `authorizeRoles` middleware, input validation, centralized error handling, and `/api/auth` routes.

3. **Phase 3 – Equipment Model, CRUD & Search/Filtering**
   - Created `Equipment` schema (`server/models/Equipment.js`).
   - Added equipment creation/update validation (`validateMiddleware.js`).
   - Implemented public search/filter queries (`search`, `category`, `location`, `minPrice`, `maxPrice`, `available`) and owner-only CRUD with listing ownership checks.

4. **Phase 4 – Rental Booking & Status Management**
   - Created `Booking` schema (`server/models/Booking.js`).
   - Implemented UTC calendar-day rental duration and total price calculation (`calculateBookingSummary`).
   - Added overlapping booking conflict detection (`409 Conflict`) and a role-based transition table (`TRANSITION_RULES`) for `approved`, `rejected`, `cancelled`, and `completed`.

5. **Phase 5 – Frontend Routing, Auth Flow & Equipment Marketplace**
   - Configured `react-router-dom`, REST service modules (`src/services/*`), and `AuthContext`.
   - Built `Navbar`, `EquipmentCard`, `HomePage`, `LoginPage`, `RegisterPage`, `EquipmentListPage` (with search/filters), and `EquipmentDetailPage` (with rental request form and live cost calculation).

6. **Phase 6 – Farmer Bookings & Owner Dashboard**
   - Built `FarmerBookingsView` (status filtering and booking cancellation).
   - Built `OwnerDashboardView` (approve/reject/complete incoming requests, plus add/edit/toggle/delete equipment listings).
   - Wired `/my-bookings` to render the appropriate view based on the signed-in user's role.

7. **Phase 7 – Documentation & Final Verification**
   - Added `README.md` and `CODE0_AI_DOCS.md`.
   - Ran backend test suite and frontend production build verification.

---

## 2. Key Architectural Decisions

- **Express App vs. Server Startup Split (`app.js` / `server.js`):**
  Separating Express route configuration from `connectDB()` and `app.listen()` keeps the application easy to import in automated tests without opening network ports.
- **Explicit Validation & Error Middleware:**
  Validation functions in `server/middleware/validateMiddleware.js` and error formatting in `server/middleware/errorMiddleware.js` keep controllers focused on business logic while returning consistent `{ success: false, message }` JSON errors.
- **UTC Calendar-Day Normalization:**
  Normalizing booking start and end dates to UTC midnight prevents off-by-one day bugs across different server or browser timezones.
- **Role-Aware Transition Lookup Table:**
  Using a declarative `TRANSITION_RULES` map in `bookingController.js` makes state transition rules easy to read, audit, and test.
- **Simple React Context & Fetch Wrapper:**
  Using React Context (`AuthContext`) and a thin `fetch` helper (`services/api.js`) avoids unnecessary state-management boilerplate and keeps the frontend easy for a junior developer to maintain.

---

## 3. Security & Configuration Practices

- **No Hardcoded Secrets:** `MONGO_URI` and `JWT_SECRET` are loaded strictly from environment variables; only placeholder `.env.example` files are committed.
- **Password Protection:** Passwords are excluded from queries by default (`select: false`) and hashed with a salted `bcryptjs` hash before saving.
- **Authorization Checks:** Both route-level role checks (`authorizeRoles`) and resource-level ownership checks (`equipment.owner` / `booking.owner` / `booking.farmer`) are enforced on the server.
- **Regex Escaping:** Search and location query strings are escaped via `escapeRegex` before constructing MongoDB `RegExp` filters.

---


-## 4. Verification Summary

- **Automated Backend Tests (`npm test` in `FarmEase/server`):**
  27 tests executed using Node.js built-in test runner (`node --test`).
  - Passed: 27
  - Failed: 0
  - Skipped: 0

- **Frontend Production Build (`npm run build` in `FarmEase/client`):**
  Successfully built using Vite 6.4.6.
  - Modules transformed: 61
  - Build output: `client/dist/`
  - Build status: Successful
  - Build time: 2.12 seconds

- **Manual Testing:**
  The application was manually tested to check its main frontend and backend workflows.

- **Live Integration Testing:**
  MongoDB Atlas integration requires valid environment variables in `server/.env`, including `MONGO_URI` and `JWT_SECRET`.
  ## 5. Code0 AI Development Activities

### Activity 1 – Project Architecture Understanding
- **Task:** Understand the FarmEase project architecture and the interaction between React, Express, and MongoDB.
- **Files Reviewed:** README, package manifests, frontend routes, context, services, backend routes, controllers, models, middleware, and tests.
- **Code0 Contribution:** Analyzed the application structure and explained the frontend-to-backend request flow.
- **My Verification:** Reviewed the architecture and identified how frontend API requests connect to backend controllers and database models.
- **Outcome:** Improved understanding of the project architecture. No files were modified during this activity.

### Activity 2 – Backend API Validation and Error Handling
- **Task:** Review and improve API validation, error handling, ID validation, and booking conflict responses.
- **Files Reviewed/Modified:** Equipment and booking routes, controllers, validation middleware, error middleware, models, and tests.
- **Code0 Contribution:** Improved equipment query validation, MongoDB ID validation, booking date validation, conflict responses (409), and centralized error handling.
- **My Verification:** Reviewed validation behavior and tested the backend using automated tests.
- **Outcome:** Backend APIs return clearer and more consistent errors. Concurrent booking race conditions remain a known limitation.

### Activity 3 – Frontend and Backend Integration Review
- **Task:** Review API configuration, frontend data flow, authentication handling, and loading/error states.
- **Files Reviewed/Modified:** Frontend API services, authentication context, pages, components, Vite configuration, backend startup, routes, and controllers.
- **Code0 Contribution:** Improved environment variable loading, HTTP error status handling, session retry behavior, and independent loading/error handling for owner dashboard sections.
- **My Verification:** Manually tested the application workflows and reviewed the frontend/backend integration.
- **Outcome:** Improved integration and error handling. Full live end-to-end testing against MongoDB Atlas was not completed as part of this activity.

### Activity 4 – Code Quality and Refactoring
- **Task:** Improve code organization and maintainability without changing the application's UI or intended behavior.
- **Files Modified:** Added `OwnerEquipmentForm.jsx`, `utils/formatDate.js`, `constants/equipmentCategories.js`, and `server/utils/httpError.js`. Updated related pages, components, and controllers.
- **Code0 Contribution:** Extracted reusable components and utilities, simplified price-filter conditions, and standardized controller error handling.
- **My Verification:** Checked the production frontend build and reviewed the affected application workflows.
- **Outcome:** Improved code organization and reduced duplicated logic while keeping the existing application design.

### Activity 5 – Automated Testing Improvements
- **Task:** Add meaningful backend tests for authentication, equipment, and booking workflows.
- **Files Modified:** `server/tests/auth.test.js`, `server/tests/equipment.test.js`, and `server/tests/booking.test.js`.
- **Code0 Contribution:** Added tests for input validation, equipment creation and retrieval, booking calculations, overlapping booking queries, unavailable equipment, conflicts, and error responses.
- **My Verification:** Ran the backend tests and checked the final results.
- **Outcome:** 27 backend tests passed: 10 authentication tests, 8 booking tests, and 9 equipment tests.

### AI Development Reflection

Code0 was used as a development assistant for architecture analysis, backend validation, integration review, code refactoring, and automated testing.

The generated changes were reviewed and the application was tested independently. AI assistance was used to improve development efficiency while maintaining an understanding of the application's functionality and implementation.